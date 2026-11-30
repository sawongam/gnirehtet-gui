<script lang="ts">
  // One period of a traffic curve, repeated twice so it can scroll seamlessly.
  const WAVE = "C4 22 8 20 14 18 S22 4 28 10 S36 24 44 20 S52 16 58 18 S66 2 74 8 S84 26 92 20 S96 22 100 22";
  const TRAFFIC = `M0 22 ${WAVE} ${WAVE.replace(/(\d+) (\d+)/g, (_, x, y) => `${+x + 100} ${y}`)}`;
</script>

<div class="online">
  <div class="badge">
    <svg viewBox="0 0 24 24"><path d="M6.5 12.5l3.7 3.6 7.3-8" /></svg>
  </div>
  <p class="online-title">Connected</p>
  <p class="online-sub">Internet via USB</p>
</div>
<!-- Like Android's ongoing VPN notification, with live traffic. -->
<div class="traffic">
  <div class="traffic-head"><span>Gnirehtet</span><span class="live">Live</span></div>
  <svg class="graph" viewBox="0 0 100 32" preserveAspectRatio="none">
    <defs>
      <linearGradient id="traffic-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="currentColor" stop-opacity="0.35" />
        <stop offset="1" stop-color="currentColor" stop-opacity="0" />
      </linearGradient>
    </defs>
    <g class="graph-scroll">
      <path class="area" d="{TRAFFIC} L200 32 L0 32 Z" fill="url(#traffic-fill)" />
      <path class="line" d={TRAFFIC} />
    </g>
  </svg>
</div>

<style>
  .online {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: auto;
  }
  .badge {
    position: relative;
    display: grid;
    place-items: center;
    width: calc(var(--phone-w) * 0.28);
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--success-dot);
    box-shadow: 0 4px 14px color-mix(in srgb, var(--success-dot) 45%, transparent);
    animation: pop 600ms var(--spring) both 150ms;
  }
  /* A single soft pulse every few seconds, rather than constant ripples. */
  .badge::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1.5px solid var(--success-dot);
    opacity: 0;
    animation: pulse 3.2s var(--ease) infinite 1.2s;
  }
  .badge svg {
    width: 55%;
    height: 55%;
    fill: none;
    stroke: #fff;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 20;
    stroke-dashoffset: 20;
    animation: draw 420ms var(--ease) forwards 520ms;
  }
  .online-title {
    margin-top: 9px;
    font-size: 11px;
    font-weight: 800;
    color: var(--screen-fg);
    animation: rise 480ms var(--ease) both 380ms;
  }
  .online-sub {
    margin-top: 1px;
    font-size: 8px;
    font-weight: 600;
    color: var(--success);
    animation: rise 480ms var(--ease) both 460ms;
  }
  @keyframes pop {
    from {
      opacity: 0;
      scale: 0.4;
    }
  }
  @keyframes draw {
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes pulse {
    0% {
      opacity: 0.7;
      scale: 1;
    }
    55%,
    100% {
      opacity: 0;
      scale: 1.9;
    }
  }

  .traffic {
    align-self: stretch;
    margin-top: auto;
    margin-bottom: 4px;
    padding: 7px 8px 6px;
    border-radius: 9px;
    background: var(--screen-card);
    box-shadow: 0 1px 3px rgb(0 0 6 / 0.08);
    animation: rise 520ms var(--spring) both 600ms;
  }
  .traffic-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7.5px;
    font-weight: 800;
    color: var(--screen-fg);
  }
  .live {
    display: flex;
    align-items: center;
    gap: 3px;
    font-weight: 700;
    color: var(--success);
  }
  .live::before {
    content: "";
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--success-dot);
    animation: blink 1.6s ease-in-out infinite;
  }
  @keyframes blink {
    50% {
      opacity: 0.25;
    }
  }
  .graph {
    display: block;
    width: 100%;
    height: 24px;
    margin-top: 5px;
    overflow: hidden;
    color: var(--success-dot);
  }
  .graph-scroll {
    animation: scroll 5s linear infinite;
  }
  .graph .line {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }
  /* On a short window the phone shrinks: keep only the essentials. */
  @container (max-height: 640px) {
    .online-sub,
    .traffic-head span:first-child {
      display: none;
    }
    .online-title {
      margin-top: 6px;
    }
    .traffic {
      padding: 5px 6px 4px;
    }
    .graph {
      height: 16px;
      margin-top: 3px;
    }
  }

  @keyframes scroll {
    to {
      translate: -100px 0;
    }
  }
  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 18px;
    }
  }
</style>
