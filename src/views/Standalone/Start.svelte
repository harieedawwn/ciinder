<script lang="ts">
  import StartPanel from '../Home/StartPanel.svelte'

  let { id, title, subject, count }: { id: string; title: string; subject?: string; count: number } = $props()
</script>

<section class="start">
  <h1>{title}</h1>
  <StartPanel entry={{ id, subject, count }} />
</section>

<style>
  .start { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; max-width: 480px; margin: 0 auto; padding: 8px max(16px, var(--safe-r)) 0 max(16px, var(--safe-l)); --bar-safe: var(--safe-b); }
  @media (min-width: 900px) { .start { max-width: 960px; padding-top: 32px; padding-bottom: 32px; } }
  h1 { font-size: var(--fs-2xl); overflow-wrap: anywhere; }
</style>
