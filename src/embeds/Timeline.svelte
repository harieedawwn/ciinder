<script lang="ts">
  // Stub renderer: shows the body as code until this embed's phase replaces this file (docs/PHASES.md).
  import type { EmbedProps } from './registry'
  import Code from './Code.svelte'

  let { span }: EmbedProps = $props()
</script>

<Code body={span.body} />
