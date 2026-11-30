import { api, isTauri, subscribe, toCommandError } from "./api";
import { settings } from "./settings.svelte";
import { pickSelection, sessionDeviceChange, isSessionPhase, type Phase } from "./session-logic";
import type {
  AdbInfo,
  ClientEvent,
  CommandError,
  DeviceInfo,
  DownloadProgress,
  LogEntry,
  RelayStatus,
} from "./types";

const DEVICE_POLL_MS = 2000;
/** While adb is missing, re-check it every Nth poll only. */
const ADB_RETRY_EVERY = 5;
const LOG_LIMIT = 2000;

const STOPPED: RelayStatus = { state: "stopped", port: null, pid: null, message: null };

/** A phone the client was started on. */
export type PhoneSession = {
  phase: Phase;
  /** Start of the current phase, for elapsed-time display. */
  since: number;
  /** Last known details, kept while the phone is unplugged. */
  device: DeviceInfo | null;
};

class AppState {
  adb = $state<AdbInfo | null>(null);
  adbError = $state<CommandError | null>(null);
  /** Whether the app can download adb itself on this platform. */
  adbInstallable = $state(false);
  /** Download progress while the app installs adb, null otherwise. */
  adbInstall = $state<DownloadProgress | null>(null);
  devices = $state<DeviceInfo[]>([]);
  selectedSerial = $state<string | null>(null);
  relay = $state<RelayStatus>(STOPPED);

  /** Every phone with a session, by serial. They share one relay. */
  sessions = $state<Record<string, PhoneSession>>({});

  error = $state<CommandError | null>(null);
  notice = $state<string | null>(null);
  task = $state<"install" | "repair" | null>(null);
  loaded = $state(false);
  logs = $state<LogEntry[]>([]);

  #pollTimer: ReturnType<typeof setInterval> | null = null;
  #polls = 0;
  #polling = false;
  #unsubscribe: (() => void) | null = null;

  get selectedDevice(): DeviceInfo | null {
    return this.devices.find((d) => d.serial === this.selectedSerial) ?? null;
  }

  /** The selected phone's session; the view always shows the selected phone. */
  get session(): PhoneSession | null {
    return (this.selectedSerial && this.sessions[this.selectedSerial]) || null;
  }

  get phase(): Phase {
    return this.session?.phase ?? "idle";
  }

  get phaseSince(): number {
    return this.session?.since ?? Date.now();
  }

  /** The selected phone's serial while it has a session. */
  get sessionSerial(): string | null {
    return this.session ? this.selectedSerial : null;
  }

  get sessionDevice(): DeviceInfo | null {
    return this.session?.device ?? null;
  }

  get sessionActive(): boolean {
    return isSessionPhase(this.phase);
  }

  /** Whether any phone has a session. */
  get anyActive(): boolean {
    return Object.keys(this.sessions).length > 0;
  }

  /** Phones to pick from: plugged-in devices, then unplugged session phones. */
  get phones(): DeviceInfo[] {
    const listed = new Set(this.devices.map((d) => d.serial));
    const unplugged = Object.entries(this.sessions)
      .filter(([serial]) => !listed.has(serial))
      .map(([serial, s]) => s.device ?? { serial, state: "offline", model: null, product: null });
    return [...this.devices, ...unplugged];
  }

  phaseOf(serial: string): Phase {
    return this.sessions[serial]?.phase ?? "idle";
  }

  /** An action is running. Connects and disconnects of all phones count:
   * the backend runs them one at a time. */
  get busy(): boolean {
    return (
      this.task !== null || Object.values(this.sessions).some((s) => s.phase === "starting" || s.phase === "stopping")
    );
  }

  async start() {
    if (!isTauri()) {
      this.adbError = {
        code: "INTERNAL",
        message: "The interface is running outside the desktop app; start it with `pnpm tauri dev`.",
      };
      this.loaded = true;
      return;
    }
    this.#unsubscribe = await subscribe({
      onLog: (entry) => this.#onLog(entry),
      onRelayStatus: (status) => this.#onRelayStatus(status),
      onRelayClient: (event) => this.#onRelayClient(event),
      onAdbInstallProgress: (progress) => {
        if (this.adbInstall) this.adbInstall = progress;
      },
    });
    this.adbInstallable = await api.canInstallAdb().catch(() => false);
    await this.#restoreSession();
    await this.checkAdb();
    await this.refreshDevices();
    this.loaded = true;
    this.#pollTimer = setInterval(() => void this.#poll(), DEVICE_POLL_MS);
  }

  stop() {
    if (this.#pollTimer) clearInterval(this.#pollTimer);
    this.#pollTimer = null;
    this.#unsubscribe?.();
    this.#unsubscribe = null;
  }

  async checkAdb() {
    try {
      this.adb = await api.checkAdb();
      this.adbError = null;
    } catch (e) {
      this.adb = null;
      this.adbError = toCommandError(e);
    }
  }

  /** Download Google's platform-tools and switch to its adb. */
  async installAdb() {
    if (this.adbInstall) return;
    this.adbInstall = { received: 0, total: null };
    try {
      this.adb = await api.installAdb();
      this.adbError = null;
      await this.refreshDevices();
    } catch (e) {
      this.adbError = toCommandError(e);
    } finally {
      this.adbInstall = null;
    }
  }

  async refreshDevices() {
    if (!this.adb) return;
    try {
      this.#applyDevices(await api.listDevices());
    } catch (e) {
      const error = toCommandError(e);
      if (error.code === "ADB_MISSING" || error.code === "ADB_PATH_INVALID") {
        this.adb = null;
        this.adbError = error;
        this.#applyDevices([]);
      }
    }
  }

  select(serial: string) {
    if (this.selectedSerial === serial) return;
    this.selectedSerial = serial;
    this.error = null;
    this.notice = null;
  }

  /** Connect the selected phone. Phones already connected stay connected. */
  async connect() {
    const serial = this.selectedSerial;
    if (!serial || this.busy) return;
    this.error = null;
    this.notice = null;
    this.#setPhase(serial, "starting", this.selectedDevice);
    try {
      this.relay = await api.connect(serial, settings.connectOptions());
      // The VPN may already have connected while the command was finishing.
      if (this.phaseOf(serial) === "starting") this.#setPhase(serial, "waiting");
    } catch (e) {
      this.error = toCommandError(e);
      await this.#restoreSession();
    }
  }

  /** Disconnect the selected phone. */
  async disconnect() {
    const serial = this.sessionSerial;
    if (!serial || this.phase === "stopping") return;
    this.#setPhase(serial, "stopping");
    this.error = null;
    try {
      const status = await api.disconnect(serial);
      this.relay = status;
      this.notice = status.message;
    } catch (e) {
      this.error = toCommandError(e);
    }
    delete this.sessions[serial];
  }

  /** Disconnect every phone and stop the relay (before quitting). */
  async disconnectAll() {
    for (const serial of Object.keys(this.sessions)) this.#setPhase(serial, "stopping");
    this.error = null;
    try {
      const status = await api.disconnect(null);
      this.relay = status;
      this.notice = status.message;
    } catch (e) {
      this.error = toCommandError(e);
    }
    this.sessions = {};
  }

  async installClient() {
    const serial = this.selectedSerial;
    if (!serial || this.busy) return;
    this.task = "install";
    this.error = null;
    this.notice = null;
    try {
      await api.installClient(serial);
      this.notice = "The gnirehtet client was installed on the phone.";
    } catch (e) {
      this.error = toCommandError(e);
    } finally {
      this.task = null;
    }
  }

  async repairTunnel() {
    const serial = this.sessionSerial ?? this.selectedSerial;
    if (!serial || this.task) return;
    this.task = "repair";
    try {
      await this.#restoreTunnel(serial);
    } finally {
      this.task = null;
    }
  }

  clearLogs() {
    this.logs = [];
  }

  dismissMessages() {
    this.error = null;
    this.notice = null;
  }

  /** Set a phone's phase, creating its session if needed. */
  #setPhase(serial: string, phase: Phase, device?: DeviceInfo | null) {
    const current = this.sessions[serial];
    if (current?.phase === phase && device === undefined) return;
    this.sessions[serial] = {
      phase,
      since: current?.phase === phase ? current.since : Date.now(),
      device: device ?? current?.device ?? this.devices.find((d) => d.serial === serial) ?? null,
    };
  }

  /** Recreate a phone's tunnel; it is lost whenever the cable is replugged. */
  async #restoreTunnel(serial: string) {
    try {
      await api.repairTunnel(serial);
      if (this.phaseOf(serial) === "interrupted") this.#setPhase(serial, "waiting");
    } catch (e) {
      if (serial === this.selectedSerial) this.error = toCommandError(e);
    }
  }

  /** Rebuild the sessions from the backend (after a failure or a UI reload). */
  async #restoreSession() {
    try {
      const snapshot = await api.getSession();
      this.relay = snapshot.relay;
      const running = snapshot.relay.state === "running";
      const sessions: Record<string, PhoneSession> = {};
      for (const { serial, connected } of snapshot.sessions) {
        const previous = this.sessions[serial];
        const phase: Phase = !running
          ? "failed"
          : connected
            ? "connected"
            : previous?.phase === "interrupted"
              ? "interrupted"
              : "waiting";
        sessions[serial] = {
          phase,
          since: previous?.phase === phase ? previous.since : Date.now(),
          device: previous?.device ?? this.devices.find((d) => d.serial === serial) ?? null,
        };
      }
      this.sessions = sessions;
      if (!this.selectedSerial && snapshot.sessions[0]) this.selectedSerial = snapshot.sessions[0].serial;
    } catch {
      this.sessions = {};
    }
  }

  async #poll() {
    if (this.#polling || document.hidden) return;
    this.#polling = true;
    try {
      if (!this.adb) {
        if (this.#polls++ % ADB_RETRY_EVERY !== 0) return;
        await this.checkAdb();
      }
      await this.refreshDevices();
    } finally {
      this.#polling = false;
    }
  }

  #applyDevices(devices: DeviceInfo[]) {
    this.devices = devices;
    this.selectedSerial = pickSelection(devices, this.selectedSerial, Object.keys(this.sessions));

    for (const [serial, session] of Object.entries(this.sessions)) {
      const current = devices.find((d) => d.serial === serial);
      if (current && current !== session.device) session.device = current;

      const change = sessionDeviceChange(session.phase, serial, devices);
      if (change === "lost") {
        this.#setPhase(serial, "interrupted");
      } else if (change === "returned") {
        // Replugging drops the adb reverse tunnel; restoring it lets the
        // client on the phone reconnect by itself.
        void this.#restoreTunnel(serial);
      }
    }
  }

  #onLog(entry: LogEntry) {
    const logs = this.logs.length >= LOG_LIMIT ? this.logs.slice(-LOG_LIMIT + 1) : this.logs;
    this.logs = [...logs, entry];
  }

  #onRelayStatus(status: RelayStatus) {
    this.relay = status;
    if (status.state !== "crashed") return;
    let affected = false;
    for (const [serial, session] of Object.entries(this.sessions)) {
      if (session.phase === "stopping") continue;
      this.#setPhase(serial, "failed");
      affected = true;
    }
    if (affected) this.error = { code: "RELAY_CRASHED", message: status.message ?? "The relay exited." };
  }

  #onRelayClient(event: ClientEvent) {
    const serial = event.serial;
    const phase = serial ? this.sessions[serial]?.phase : undefined;
    if (!serial || !phase || phase === "stopping") return;
    if (event.connected) {
      this.#setPhase(serial, "connected");
      // A restarted relay reconnects the other phones by itself: keep the
      // crash message until none of them is left failed.
      if (!Object.values(this.sessions).some((s) => s.phase === "failed")) this.error = null;
    } else if (phase === "connected") {
      // The phone's VPN went away (turned off on the phone, or cable pulled);
      // the client reconnects by itself if it can.
      this.#setPhase(serial, "waiting");
    }
  }
}

export const app = new AppState();
