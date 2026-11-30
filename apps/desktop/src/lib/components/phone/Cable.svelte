<script lang="ts">
  import type { Scene } from "../PhoneStage.svelte";

  let { scene }: { scene: Scene } = $props();

  const plugged = $derived(scene !== "absent" && scene !== "interrupted");
  const flowing = $derived(scene === "connected" || scene === "starting");
</script>

<!-- Keeps a lowered plug from running into the text below. -->
<div class="cable-slot {scene}">
  <div class="cable" class:plugged class:flowing>
    <div class="plug"></div>
    <div class="wire">
      <span class="packet"></span>
      <span class="packet p2"></span>
      <span class="packet p3"></span>
    </div>
  </div>
</div>

<style>
  .cable-slot {
    height: 92px;
    overflow: hidden;
  }

  .cable {
    display: flex;
    flex-direction: column;
    align-items: center;
    height: 92px;
    translate: 0 30px;
    transition: translate 700ms var(--spring);
  }
  .cable.plugged {
    translate: 0 0;
  }
  /* Unplugged, the plug hangs and sways a little: "plug me in". */
  .absent .cable {
    animation: dangle 3.2s ease-in-out infinite 700ms;
  }
  @keyframes dangle {
    50% {
      translate: 0 22px;
    }
  }

  .plug {
    flex-shrink: 0;
    width: 22px;
    height: 26px;
    margin-top: 2px;
    border-radius: 4px 4px 6px 6px;
    background: var(--cable);
    box-shadow: inset 0 3px 0 -1px color-mix(in srgb, var(--cable) 60%, var(--window));
  }

  .wire {
    position: relative;
    flex: 1;
    width: 5px;
    border-radius: 0 0 3px 3px;
    background: linear-gradient(var(--cable), var(--cable) 30%, transparent);
    overflow: hidden;
  }

  /* Data travelling up into the phone. */
  .packet {
    position: absolute;
    left: 0;
    bottom: -12px;
    width: 5px;
    height: 12px;
    border-radius: 3px;
    background: var(--success-dot);
    opacity: 0;
  }
  .flowing .packet {
    animation: climb 1.5s cubic-bezier(0.45, 0, 0.55, 1) infinite;
  }
  .flowing .p2 {
    animation-delay: 0.5s;
  }
  .flowing .p3 {
    animation-delay: 1s;
  }
  .starting .packet {
    background: var(--accent-bg);
  }
  @keyframes climb {
    0% {
      opacity: 0;
      translate: 0 0;
    }
    20% {
      opacity: 1;
    }
    100% {
      opacity: 1;
      translate: 0 -110px;
    }
  }
</style>
