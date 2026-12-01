export type SerialKind = 'novels' | 'comics';
export interface SerialWork { id: string; title: string; author: string; imageUrl: string; summary: string; category: string; serialization: string }
export interface PublicChapter { id: string; number: number; title: string; wordCount: number; imageCount: number; updatedAt: string }
export interface ChapterDirectory { work: SerialWork; items: PublicChapter[]; total: number; page: number; pageSize: number }
export interface ChapterReading { work: SerialWork; chapter: PublicChapter & { body: string; images: string[] }; previous: PublicChapter | null; next: PublicChapter | null }
