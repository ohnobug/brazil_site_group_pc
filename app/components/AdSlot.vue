<script setup lang="ts">
import type { PublicAd } from '../../shared/types/content';
const props = defineProps<{ ads: PublicAd[]; placement: PublicAd['placement']; language: string }>();
const visible = computed(() => props.ads.filter(ad => ad.placement === props.placement).sort((a, b) => a.sortOrder - b.sortOrder));
</script>
<template>
  <aside v-if="visible.length" class="ad-slot" :aria-label="language === 'zh-CN' ? '广告' : 'Publicidade'">
    <span class="ad-disclosure">{{ language === 'zh-CN' ? '广告' : 'Publicidade' }}</span>
    <div v-for="ad in visible" :key="ad.id" class="ad-creative">
      <component :is="ad.linkUrl ? 'a' : 'div'" v-if="ad.kind === 'image'" :href="ad.linkUrl || undefined" :target="ad.linkUrl ? '_blank' : undefined" :rel="ad.linkUrl ? 'sponsored noopener noreferrer' : undefined"><img :src="ad.imageUrl" :alt="ad.name" :loading="placement === 'home_top' ? 'eager' : 'lazy'" /></component>
      <TrustedSnippet v-else :key="ad.id + ad.code" :code="ad.code" />
    </div>
  </aside>
</template>
<style scoped>
.ad-slot { margin: 28px 0; }
.ad-disclosure { display: block; margin-bottom: 8px; color: #637469; font: 12px system-ui; }
.ad-creative + .ad-creative { margin-top: 16px; }
.ad-creative img { display: block; max-width: 100%; max-height: 320px; margin: auto; object-fit: contain; }
</style>
