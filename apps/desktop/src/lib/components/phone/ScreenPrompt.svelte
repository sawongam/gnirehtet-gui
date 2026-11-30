<script lang="ts">
  /** An Android-style dialog on the phone's screen, its main button pulsing. */
  let { title, text, confirm }: { title: string; text: string; confirm: string } = $props();
</script>

<div class="prompt">
  <p class="prompt-title">{title}</p>
  <p class="prompt-text">{text}</p>
  <div class="prompt-buttons"><span>Cancel</span><span class="go">{confirm}</span></div>
</div>

<style>
  /* Android-style dialog, sitting low on the screen like the real one. */
  .prompt {
    align-self: stretch;
    margin-top: auto;
    margin-bottom: 14%;
    padding: 9px 9px 7px;
    border-radius: 10px;
    background: var(--screen-card);
    text-align: left;
    box-shadow: 0 6px 16px -6px rgb(0 0 6 / 0.35);
    animation: rise 520ms var(--spring) both;
  }
  .prompt-title {
    font-size: 9px;
    font-weight: 800;
    line-height: 1.25;
  }
  .prompt-text {
    margin-top: 4px;
    font-size: 7.5px;
    line-height: 1.35;
    opacity: 0.7;
  }
  .prompt-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
    margin-top: 8px;
    font-size: 8px;
    font-weight: 700;
  }
  .prompt-buttons span {
    padding: 2px 6px;
    border-radius: 999px;
    opacity: 0.6;
  }
  .prompt-buttons .go {
    opacity: 1;
    color: #fff;
    background: var(--accent-bg);
    animation: tap 2.2s var(--ease) infinite 600ms;
  }
  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 18px;
    }
  }
  @keyframes tap {
    0%,
    60%,
    100% {
      box-shadow: 0 0 0 0 var(--accent-ring);
    }
    30% {
      box-shadow: 0 0 0 5px transparent;
    }
  }
</style>
