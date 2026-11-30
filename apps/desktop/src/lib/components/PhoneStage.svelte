<script lang="ts" module>
  /**
   * What the illustration shows. The phone's screen mirrors what the user
   * should be looking at on the real phone (the prompt to accept, the VPN
   * indicator), so the picture doubles as the instructions.
   */
  export type Scene =
    | "absent"
    | "unauthorized"
    | "unusable"
    | "ready"
    | "starting"
    | "waiting"
    | "connected"
    | "interrupted"
    | "failed"
    | "stopping";
</script>

<script lang="ts">
  import Cable from "./phone/Cable.svelte";
  import Halo from "./phone/Halo.svelte";
  import Phone from "./phone/Phone.svelte";

  let { scene, clock }: { scene: Scene; clock: string } = $props();

  const halo = $derived(
    ({ connected: "success", waiting: "warning", unauthorized: "warning", failed: "danger", interrupted: "warning" } as const)[
      scene as string
    ] ?? "",
  );
</script>

<div class="stage" aria-hidden="true">
  <Halo tone={halo} />
  <Phone {scene} {clock} />
  <Cable {scene} />
</div>

<style>
  .stage {
    /* Sized from the space <main> leaves after the text and buttons (~380px). */
    --phone-w: clamp(92px, calc((100cqh - 380px) / 2.04), 142px);
    --phone-h: calc(var(--phone-w) * 2.04);
    --spring: cubic-bezier(0.34, 1.4, 0.64, 1);

    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    padding-top: 12px;
  }
</style>
