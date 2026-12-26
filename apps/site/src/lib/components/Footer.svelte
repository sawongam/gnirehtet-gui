<script lang="ts">
  import { base } from "$app/paths";
  import { DOCS, REPO } from "$lib/site";
</script>

<footer>
  <div class="wrap foot">
    <span class="brand">
      <img src="{base}/icon.svg" alt="" width="22" height="22" />
      Gnirehtet GUI
    </span>
    <nav aria-label="Project">
      <a href={REPO}>Source code</a>
      <a href="{DOCS}/TROUBLESHOOTING.md">Troubleshooting</a>
      <a href="{REPO}/blob/master/CHANGELOG.md">Changelog</a>
      <a href="{base}/privacy">Privacy</a>
      <a href="{REPO}/blob/master/LICENSE">Apache License 2.0</a>
    </nav>
  </div>
</footer>

<style>
  footer {
    border-top: 1px solid var(--line);
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px 32px;
    padding-top: 28px;
    padding-bottom: 40px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--font-display);
    font-weight: 650;
  }
  .foot nav {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    font-size: 14.5px;
  }
  .foot nav a {
    color: var(--fg-dim);
  }
  .foot nav a:hover {
    color: var(--fg);
  }
</style>
