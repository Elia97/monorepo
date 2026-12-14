import type { Article } from '../domain/article.ts'
import type { ArticleRepository } from './ports.ts'

const newestFirst = (field: 'publishedAt' | 'updatedAt') => (a: Article, b: Article) =>
  (b[field]?.getTime() ?? 0) - (a[field]?.getTime() ?? 0)

export function memoryArticleRepository(initial: readonly Article[] = []) {
  const rows = new Map(initial.map((article) => [article.id, article]))
  const published = () => [...rows.values()].filter((article) => article.status === 'published')
  const repository: ArticleRepository = {
    async listPublished({ page, perPage }) {
      const all = published().sort(newestFirst('publishedAt'))
      return { items: all.slice((page - 1) * perPage, page * perPage), total: all.length, page, perPage }
    },
    async findPublished(id) {
      return published().find((article) => article.id === id) ?? null
    },
    async listByAuthor(authorId) {
      return [...rows.values()].filter((article) => article.authorId === authorId).sort(newestFirst('updatedAt'))
    },
    async findByAuthor(id, authorId) {
      const article = rows.get(id)
      return article?.authorId === authorId ? article : null
    },
    async create(article) {
      rows.set(article.id, article)
    },
    async save(article) {
      rows.set(article.id, article)
    },
    async publish(article) {
      rows.set(article.id, article)
    },
  }
  return { repository, rows }
}
