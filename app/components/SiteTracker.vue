<script setup lang="ts">
import type { PublicSite } from '../../shared/types/content';
const props = defineProps<{ config: PublicSite['umami'] }>();
onMounted(() => {
  const config = props.config;
  if (!config || window.self !== window.top || location.hostname !== config.domain) return;
  if ([...document.querySelectorAll('script[data-website-id]')].some(script => script.getAttribute('data-website-id') === config.websiteId)) return;
  const script = document.createElement('script');
  script.src = config.scriptUrl;
  script.async = true;
  script.dataset.websiteId = config.websiteId;
  script.dataset.domains = config.domain;
  script.dataset.doNotTrack = 'true';
  document.head.append(script);
});
</script>
<template><span hidden /></template>
