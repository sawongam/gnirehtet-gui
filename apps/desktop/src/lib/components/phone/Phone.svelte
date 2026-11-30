<script lang="ts">
  import { fade } from "svelte/transition";
  import type { Scene } from "../PhoneStage.svelte";
  import ScreenOnline from "./ScreenOnline.svelte";
  import ScreenPrompt from "./ScreenPrompt.svelte";

  let { scene, clock }: { scene: Scene; clock: string } = $props();

  const present = $derived(scene !== "absent");
  const vpn = $derived(scene === "connected" || scene === "waiting" || scene === "interrupted" || scene === "failed");
</script>

<div class="phone {scene}" class:present>
  <div class="outline"></div>
  <div class="body">
    <div class="screen">
      <div class="statusbar">
        <span class="numeric">{clock}</span>
        <span class="vpn" class:on={vpn}>VPN</span>
      </div>

      {#key scene}
        <div class="content" in:fade={{ duration: 260, delay: 120 }} out:fade={{ duration: 120 }}>
          {#if scene === "unauthorized"}
            <ScreenPrompt title="Allow USB debugging?" text="Always allow from this computer" confirm="Allow" />
          {:else if scene === "waiting"}
            <ScreenPrompt title="Connection request" text="Gnirehtet wants to set up a VPN connection." confirm="OK" />
          {:else if scene === "starting"}
            <div class="loader"><span></span></div>
          {:else if scene === "connected"}
            <ScreenOnline />
          {:else if scene === "failed"}
            <p class="note danger">No internet</p>
          {:else if scene === "unusable"}
            <p class="note">Not available</p>
          {/if}
        </div>
      {/key}
    </div>
  </div>
</div>

<style>
  .phone {
    position: relative;
    z-index: 1;
    width: var(--phone-w);
    height: var(--phone-h);
  }

  .outline,
  .body {
    position: absolute;
    inset: 0;
    border-radius: calc(var(--phone-w) * 0.2);
    transition:
      opacity 420ms var(--ease),
      translate 620ms var(--spring),
      scale 620ms var(--spring);
  }

  .outline {
    border: 2px dashed var(--fg-faint);
    opacity: 1;
  }
  .present .outline {
    opacity: 0;
    scale: 1.04;
  }

  .body {
    padding: 5px;
    background: var(--phone-frame);
    box-shadow:
      inset 0 0 0 1px var(--phone-edge),
      0 18px 40px -12px rgb(0 0 6 / 0.35),
      0 4px 10px -4px rgb(0 0 6 / 0.2);
    opacity: 0;
    translate: 0 14px;
    scale: 0.96;
  }
  .present .body {
    opacity: 1;
    translate: 0 0;
    scale: 1;
  }

  /* Power button. */
  .body::after {
    content: "";
    position: absolute;
    top: 26%;
    right: -3px;
    width: 3px;
    height: 12%;
    border-radius: 0 2px 2px 0;
    background: var(--phone-frame);
  }

  .screen {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--phone-w) * 0.2 - 5px);
    background: var(--screen);
    transition: background-color 500ms var(--ease);
  }
  /* Wallpaper, faded out when the screen is busy with something else. */
  .screen::after {
    content: "";
    position: absolute;
    inset: 0;
    background: var(--wallpaper);
    opacity: 0;
    transition: opacity 600ms var(--ease);
  }
  .ready .screen::after {
    opacity: 1;
  }
  .statusbar,
  .content {
    z-index: 1;
  }
  .statusbar {
    position: relative;
  }
  .connected .screen {
    background: var(--screen-online);
  }
  .interrupted .screen,
  .stopping .screen {
    background: var(--screen-dim);
  }

  /* Camera. */
  .screen::before {
    content: "";
    position: absolute;
    top: 8px;
    left: 50%;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    translate: -50% 0;
    z-index: 2;
    background: var(--phone-frame);
  }

  .statusbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px 0;
    height: 22px;
    font-size: 9px;
    font-weight: 700;
    color: var(--screen-fg);
  }

  .vpn {
    padding: 0 4px;
    border-radius: 3px;
    font-size: 7.5px;
    letter-spacing: 0.04em;
    background: var(--screen-fg);
    color: var(--screen);
    opacity: 0;
    scale: 0.6;
    transition:
      opacity 300ms var(--ease),
      scale 400ms var(--spring);
  }
  .vpn.on {
    opacity: 1;
    scale: 1;
  }
  .connected .vpn {
    color: var(--screen-online);
  }

  .content {
    position: absolute;
    inset: 22px 0 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 8px;
    color: var(--screen-fg);
  }

  .loader {
    width: 46%;
    height: 3px;
    border-radius: 3px;
    overflow: hidden;
    background: color-mix(in srgb, var(--screen-fg) 15%, transparent);
  }
  .loader span {
    display: block;
    width: 40%;
    height: 100%;
    border-radius: 3px;
    background: var(--screen-fg);
    animation: sweep 1.2s var(--ease) infinite;
  }
  @keyframes sweep {
    from {
      translate: -100% 0;
    }
    to {
      translate: 260% 0;
    }
  }

  .note {
    font-size: 9px;
    font-weight: 700;
    opacity: 0.6;
  }
  .note.danger {
    color: var(--danger);
    opacity: 1;
  }
</style>
