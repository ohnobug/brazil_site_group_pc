export interface PublicSite { id: string; name: string; domain: string; language: string; description: string }
export interface PublicArticle { id: string; title: string; slug: string; categoryId: string; summary: string; body: string; language: string; publishedAt: string }
export interface PublicCategory { id: string; siteId: string; name: string; slug: string }
export interface PublicContent { site: PublicSite; articles: PublicArticle[]; categories: PublicCategory[] }
