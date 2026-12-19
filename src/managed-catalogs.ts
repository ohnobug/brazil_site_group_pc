import type { PublicContent } from '../shared/types/content';

import { localAssetPath } from './market';

export const managedCars = (data: PublicContent) => (data.catalogs?.cars || []).map(row => ({ id: row.id, name: row.title, brand: row.brand || '', type: row.vehicleType || '', electric: ['hybrid', 'electric'].includes(row.powertrain || ''), image: localAssetPath(row.imageUrl), summary: row.summary, managed: true }));
export const managedBooks = (data: PublicContent) => (data.catalogs?.novels || []).map(row => ({ id: row.id, title: row.title, author: row.author || '', category: row.category || '', categorySlug: (row.category || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), summary: row.summary, cover: localAssetPath(row.imageUrl) }));
export const managedComics = (data: PublicContent) => (data.catalogs?.comics || []).map(row => ({ title: row.title, href: '/manga/' + encodeURIComponent(row.id), image: localAssetPath(row.imageUrl), summary: row.summary, info: [row.author, row.artist, row.category].filter(Boolean).join(' · '), kind: 'Mangá' }));
