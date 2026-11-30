/** IPC payloads, mirrored from `src-tauri/src/types.rs`. */

export type AdbInfo = {
  path: string;
  version: string;
};

export type DeviceInfo = {
  serial: string;
  /** Raw adb state: "device", "unauthorized", "offline", "no permissions", ... */
  state: string;
  model: string | null;
  product: string | null;
};

export type RelayState = "stopped" | "running" | "crashed";

export type RelayStatus = {
  state: RelayState;
  port: number | null;
  pid: number | null;
  message: string | null;
};

export type SessionSnapshot = {
  relay: RelayStatus;
  /** Devices the client was started on. */
  sessions: DeviceSession[];
};

export type DeviceSession = {
  serial: string;
  /** Whether its VPN is connected to the relay. */
  connected: boolean;
};

export type ClientEvent = {
  connected: boolean;
  clientId: number;
  /** The device the connection belongs to, when the backend could tell. */
  serial: string | null;
};

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogEntry = {
  timestampMs: number;
  level: LogLevel;
  source: "app" | "relay";
  message: string;
};

export type ConnectOptions = {
  port: number;
  dnsServers: string | null;
  routes: string | null;
};

export type Environment = {
  appVersion: string;
  adbPath: string;
  relayPath: string;
  relayFound: boolean;
  apkPath: string;
  apkFound: boolean;
};

/** Payload of the `adb-install-progress` event. */
export type DownloadProgress = {
  received: number;
  total: number | null;
};

/** Rejection value of every command. */
export type CommandError = {
  code: string;
  message: string;
};
