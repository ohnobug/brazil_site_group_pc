<script setup lang="ts">
// Only authenticated operator configuration reaches this component. Article HTML
// uses a separate server-sanitized boundary. This component is never used in admin.
const props = defineProps<{ code: string; onceKey?: string }>();
const container = ref<HTMLElement>();
let disposed = false;
onBeforeUnmount(() => { disposed = true; });
onMounted(async () => {
  if (!container.value || !props.code.trim()) return;
  const state = window as typeof window & { __siteGroupSnippets?: Set<string> };
  const executed = state.__siteGroupSnippets ||= new Set<string>();
  const key = props.onceKey ? props.onceKey + ':' + props.code : '';
  if (key && executed.has(key)) return;
  if (key) executed.add(key);
  const template = document.createElement('template');
  if (props.code.trimStart().startsWith('<')) template.innerHTML = props.code;
  else { const script = document.createElement('script'); script.textContent = props.code; template.content.append(script); }
  const scripts = [...template.content.querySelectorAll('script')].map(source => {
    const marker = document.createComment('operator-script');
    source.replaceWith(marker);
    return { source, marker };
  });
  container.value.append(template.content);
  for (const { source, marker } of scripts) {
    if (disposed) return;
    const websiteId = source.getAttribute('data-website-id');
    if (websiteId && [...document.querySelectorAll('script[data-website-id]')].some(script => script.getAttribute('data-website-id') === websiteId)) { marker.remove(); continue; }
    const script = document.createElement('script');
    for (const attribute of source.attributes) if (!attribute.name.toLowerCase().startsWith('on')) script.setAttribute(attribute.name, attribute.value);
    script.textContent = source.textContent;
    const ordered = script.hasAttribute('src') && !script.hasAttribute('async');
    if (ordered) {
      script.async = false;
      await new Promise<void>(resolve => { script.onload = () => resolve(); script.onerror = () => resolve(); marker.replaceWith(script); });
    } else marker.replaceWith(script);
  }
});
</script>
<template><div ref="container" /></template>
