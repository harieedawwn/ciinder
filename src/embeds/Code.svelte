<script lang="ts">
  // Plain code block for unknown embeds and for embeds whose renderer has not landed yet.
  let { body }: { body: string[] } = $props()
</script>

<pre class="embed-code"><code>{body.join('\n')}</code></pre>

<style>
  .embed-code { margin: 0; overflow-x: auto; padding: 10px 12px; border-radius: var(--r-ctl, 10px); background: var(--bg); white-space: pre; font-size: 0.9em; }
</style>
