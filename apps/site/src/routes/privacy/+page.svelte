<script lang="ts">
  import Nav from "$lib/components/Nav.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import { REPO, SITE } from "$lib/site";

  const TITLE = "Privacy Policy - Gnirehtet GUI";
  const DESCRIPTION =
    "Gnirehtet GUI does not collect, sell or send any personal information to its developer. No accounts, analytics, advertising or crash reporting.";
</script>

<svelte:head>
  <title>{TITLE}</title>
  <meta name="description" content={DESCRIPTION} />
  <link rel="canonical" href="{SITE}/privacy" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Gnirehtet GUI" />
  <meta property="og:url" content="{SITE}/privacy" />
  <meta property="og:title" content={TITLE} />
  <meta property="og:description" content={DESCRIPTION} />
  <meta property="og:image" content="{SITE}/og.png" />
</svelte:head>

<Nav />

<main class="wrap">
  <article>
    <h1>Privacy Policy</h1>
    <p class="updated">Last updated: 26 December 2026</p>
    <p class="lede">
      Gnirehtet GUI does not collect, sell or send any personal information to its developer. It has no accounts,
      analytics, advertising or crash reporting.
    </p>

    <h2>What the app handles</h2>
    <ul>
      <li>
        <strong>Your phone's network traffic.</strong> While connected, traffic from the phone is relayed over USB
        through your computer to the internet. It is processed on your computer and its contents are never recorded or
        sent to the developer. The sites and services you reach, and your network provider, see it as usual.
      </li>
      <li>
        <strong>Connection log.</strong> The in-app log lists the network addresses the phone connects to, to help with
        troubleshooting. It is kept in memory only, never sent anywhere, and discarded when the app closes. You can
        clear it anytime.
      </li>
      <li>
        <strong>Device information.</strong> The serial number, model and state of connected phones are read through adb
        to show them in the app and its log.
      </li>
      <li>
        <strong>Settings.</strong> Theme, port, DNS servers, routes and the startup choice are stored on your computer
        only.
      </li>
    </ul>

    <h2>Network requests</h2>
    <p>
      The phone uses Google Public DNS (<code>8.8.8.8</code>) while connected, so Google receives its DNS lookups. You
      can set other DNS servers in Preferences.
    </p>
    <p>
      If you choose <strong>Install adb</strong>, the app downloads Android platform-tools from Google
      (<code>dl.google.com</code>).
    </p>
    <p><a href="https://policies.google.com/privacy">Google's privacy policy</a> applies to both.</p>

    <h2>Removing your data</h2>
    <p>
      Uninstalling the Microsoft Store version removes its settings and the adb it downloaded. adb's keys stay in the
      <code>.android</code> folder of your user profile, where other Android tools may use them; you can delete them.
      The gnirehtet client on your phone can be uninstalled from the phone's app settings.
    </p>

    <h2>Contact</h2>
    <p><a href="{REPO}/issues">Open an issue on GitHub</a>.</p>
  </article>
</main>

<Footer />

<style>
  article {
    max-width: 680px;
    margin: 0 auto;
    padding: clamp(32px, 6vw, 72px) 0 clamp(64px, 10vw, 120px);
  }
  h1 {
    font-size: clamp(38px, 5.6vw, 60px);
  }
  .updated {
    margin: 14px 0 28px;
    font-size: 14px;
    color: var(--fg-dim);
  }
  h2 {
    margin: 48px 0 14px;
    font-size: 26px;
  }
  p + p {
    margin-top: 14px;
  }
  ul {
    display: grid;
    gap: 14px;
    margin: 0;
    padding-left: 20px;
  }
</style>
