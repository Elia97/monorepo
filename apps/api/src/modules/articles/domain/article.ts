import { ConflictError } from '#modules/shared'

export const ARTICLE_STATUSES = ['draft', 'published'] as const

export type ArticleStatus = (typeof ARTICLE_STATUSES)[number]

export const TITLE_MAX_LENGTH = 120

export const BODY_MAX_LENGTH = 20_000

export interface ArticleText {
  title: string
  body: string
}

export interface Article extends ArticleText {
  id: string
  authorId: string
  status: ArticleStatus
  imageKey: string | null
  createdAt: Date
  updatedAt: Date
  publishedAt: Date | null
}

export const draftArticle = (id: string, authorId: string, text: ArticleText, at: Date): Article => ({
  id,
  authorId,
  ...text,
  status: 'draft',
  imageKey: null,
  createdAt: at,
  updatedAt: at,
  publishedAt: null,
})

export type PublishedArticle = Article & { status: 'published'; publishedAt: Date }

export function publishArticle(article: Article, at: Date): PublishedArticle {
  if (article.status === 'published') throw new ConflictError(`l'articolo ${article.id} è già pubblicato`)
  return { ...article, status: 'published', publishedAt: at, updatedAt: at }
}
