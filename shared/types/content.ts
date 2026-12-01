export interface PublicSite { id: string; name: string; domain: string; language: string; description: string; analyticsCode?: string; umami?: { websiteId: string; scriptUrl: string; domain: string } | null }
export interface PublicAd { id: string; name: string; placement: 'home_top' | 'home_bottom' | 'article_top' | 'article_bottom'; kind: 'image' | 'code'; imageUrl: string; linkUrl: string; code: string; sortOrder: number }
export interface PublicArticle { id: string; title: string; slug: string; categoryId: string; summary: string; body: string; language: string; publishedAt: string }
export interface PublicCategory { id: string; siteId: string; name: string; slug: string }
export interface PublicCatalog { id: string; slug: string; title: string; summary: string; imageUrl: string; enabled?: boolean; brand?: string; vehicleType?: string; powertrain?: string; author?: string; artist?: string; category?: string }
export interface PublicContent { site: PublicSite; articles: PublicArticle[]; categories: PublicCategory[]; ads?: PublicAd[]; catalogs?: { cars: PublicCatalog[]; novels: PublicCatalog[]; comics: PublicCatalog[] } }
