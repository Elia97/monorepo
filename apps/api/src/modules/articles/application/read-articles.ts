import { NotFoundError } from '#modules/shared'

import type { Article } from '../domain/article.ts'
import type { ArticleRepository, PageRequest } from './ports.ts'

// Un articolo di un altro autore risponde come uno che non esiste: chi non l'ha scritto non
// deve poterne ricavare nemmeno l'esistenza.
export async function ownArticle(articles: ArticleRepository, authorId: string, id: string): Promise<Article> {
  const article = await articles.findByAuthor(id, authorId)
  if (!article) throw new NotFoundError('articolo', id)
  return article
}

export const readArticles = (articles: ArticleRepository) => ({
  listPublished: (request: PageRequest) => articles.listPublished(request),
  async getPublished(id: string): Promise<Article> {
    const article = await articles.findPublished(id)
    if (!article) throw new NotFoundError('articolo', id)
    return article
  },
  listMine: (authorId: string) => articles.listByAuthor(authorId),
  getMine: (authorId: string, id: string) => ownArticle(articles, authorId, id),
})
