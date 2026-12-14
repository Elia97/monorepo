import type { Article, PublishedArticle } from '../domain/article.ts'

export interface PageRequest {
  page: number
  perPage: number
}

export interface ArticlePage extends PageRequest {
  items: Article[]
  total: number
}

export interface ArticleRepository {
  listPublished(request: PageRequest): Promise<ArticlePage>
  findPublished(id: string): Promise<Article | null>
  listByAuthor(authorId: string): Promise<Article[]>
  findByAuthor(id: string, authorId: string): Promise<Article | null>
  create(article: Article): Promise<void>
  save(article: Article): Promise<void>
  publish(article: PublishedArticle): Promise<void>
}
