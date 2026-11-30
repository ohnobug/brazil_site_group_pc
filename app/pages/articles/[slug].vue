<script setup lang="ts">
import type { PublicContent } from '../../../shared/types/content';
const route = useRoute();
const { data, error } = await useFetch<PublicContent>('/api/content', { headers: useRequestHeaders(['host']) });
if (error.value) throw createError({ statusCode: error.value.statusCode || 503, statusMessage: 'Site unavailable' });
const article = computed(() => data.value?.articles.find(row => row.slug === route.params.slug));
if (!article.value) throw createError({ statusCode: 404, statusMessage: 'Article not found' });
useHead(() => ({ title: `${article.value?.title} · ${data.value?.site.name}`, htmlAttrs: { lang: article.value?.language || data.value?.site.language }, meta: [{ name: 'description', content: article.value?.summary || '' }], link: [{ rel: 'canonical', href: `https://${data.value?.site.domain}/articles/${article.value?.slug}` }] }));
</script>
<template><div v-if="data && article" class="site-page"><SiteTracker :config="data.site.umami" /><header class="site-header"><NuxtLink to="/" class="site-brand">{{ data.site.name }}</NuxtLink><NuxtLink to="/">← {{ data.site.language === 'zh-CN' ? '返回首页' : 'Início' }}</NuxtLink></header><main class="article-detail"><AdSlot :ads="data.ads || []" placement="article_top" :language="data.site.language" /><span class="section-label">{{ data.categories.find(item => item.id === article?.categoryId)?.name || data.site.name }}</span><h1>{{ article.title }}</h1><time :datetime="article.publishedAt">{{ new Intl.DateTimeFormat(data.site.language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(article.publishedAt)) }}</time><p v-if="article.summary" class="article-lead">{{ article.summary }}</p><!-- Published snapshots are sanitized by the Python publication boundary. --><div class="prose" v-html="article.body" /><AdSlot :ads="data.ads || []" placement="article_bottom" :language="data.site.language" /></main><footer class="site-footer">© {{ data.site.name }}</footer></div></template>
