import { type Clock, newId } from '#modules/shared'

import { type Article, type ArticleText, draftArticle, publishArticle } from '../domain/article.ts'
import type { ArticleRepository } from './ports.ts'
import { ownArticle } from './read-articles.ts'

export interface WriteDeps {
  articles: ArticleRepository
  clock: Clock
}

export const writeArticles = ({ articles, clock }: WriteDeps) => ({
  async create(authorId: string, text: ArticleText): Promise<Article> {
    const article = draftArticle(newId(), authorId, text, clock.now())
    await articles.create(article)
    return article
  },
  async update(authorId: string, id: string, text: ArticleText): Promise<Article> {
    const updated = { ...(await ownArticle(articles, authorId, id)), ...text, updatedAt: clock.now() }
    await articles.save(updated)
    return updated
  },
  async publish(authorId: string, id: string): Promise<Article> {
    const published = publishArticle(await ownArticle(articles, authorId, id), clock.now())
    await articles.publish(published)
    return published
  },
})
