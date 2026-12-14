import type { ArticlePage, PublishedArticle } from '@/lib/articles'

export const publishedArticle = (overrides: Partial<PublishedArticle> = {}): PublishedArticle => ({
  id: '0193a1b2-0000-7000-8000-000000000001',
  title: 'Primo articolo',
  body: 'Il corpo del primo articolo.',
  status: 'published',
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-01T09:00:00.000Z',
  publishedAt: '2026-12-01T10:00:00.000Z',
  imageUrl: null,
  ...overrides,
})

export const articlePage = (overrides: Partial<ArticlePage> = {}): ArticlePage => ({
  items: [publishedArticle()],
  total: 1,
  page: 1,
  perPage: 10,
  ...overrides,
})
