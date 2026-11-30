<script lang="ts">
  /** Colored glow behind the phone; none when `tone` is empty. */
  let { tone }: { tone: "success" | "warning" | "danger" | "" } = $props();
</script>

<div class="halo {tone}"></div>

<style>
  /* A soft radial wash, not a blurred disc: no filter, so it composites
     cheaply, and the tint lives in the gradient stops so it fades out
     smoothly instead of ending in a visible rim. */
  @property --halo {
    syntax: "<color>";
    inherits: false;
    initial-value: transparent;
  }
  .halo {
    --halo: transparent;
    --strength: 28%;
    position: absolute;
    top: calc(12px + var(--phone-h) / 2);
    left: 50%;
    width: calc(var(--phone-w) * 3.6);
    aspect-ratio: 1;
    translate: -50% -50%;
    opacity: 0;
    scale: 0.85;
    pointer-events: none;
    /* Bell-shaped falloff: many stops so no ring shows where two meet. */
    background: radial-gradient(
      closest-side,
      color-mix(in oklab, var(--halo) var(--strength), transparent) 0%,
      color-mix(in oklab, var(--halo) calc(var(--strength) * 0.93), transparent) 15%,
      color-mix(in oklab, var(--halo) calc(var(--strength) * 0.76), transparent) 30%,
      color-mix(in oklab, var(--halo) calc(var(--strength) * 0.54), transparent) 45%,
      color-mix(in oklab, var(--halo) calc(var(--strength) * 0.34), transparent) 60%,
      color-mix(in oklab, var(--halo) calc(var(--strength) * 0.17), transparent) 75%,
      color-mix(in oklab, var(--halo) calc(var(--strength) * 0.06), transparent) 88%,
      transparent 100%
    );
    will-change: opacity, scale;
    transition:
      --halo 700ms var(--ease),
      opacity 700ms var(--ease),
      scale 900ms var(--ease);
  }
  .halo.success,
  .halo.warning,
  .halo.danger {
    opacity: 1;
  }
  .halo.success {
    --halo: var(--success-dot);
    scale: 1;
    animation: breathe 5s ease-in-out infinite;
  }
  .halo.warning {
    --halo: var(--warning-dot);
    scale: 0.94;
  }
  .halo.danger {
    --halo: var(--danger-dot);
    --strength: 20%;
    scale: 0.92;
  }
  @keyframes breathe {
    50% {
      scale: 1.06;
    }
  }
</style>
