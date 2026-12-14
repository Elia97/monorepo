import { Hono } from 'hono'

import { type MediaStorage, validated } from '#modules/shared'

import type { ArticleRepository } from '../application/ports.ts'
import { readArticles } from '../application/read-articles.ts'
import { presentArticle } from './present.ts'
import { articleParamSchema, pageQuerySchema } from './schema.ts'

interface PublicRouteDeps {
  articles: ArticleRepository
  media: MediaStorage
}

export const articleRoutes = ({ articles, media }: PublicRouteDeps) => {
  const read = readArticles(articles)
  const present = presentArticle(media)
  return new Hono()
    .get('/articles', validated('query', pageQuerySchema), async (c) => {
      const page = await read.listPublished(c.req.valid('query'))
      return c.json({ ...page, items: page.items.map(present) })
    })
    .get('/articles/:id', validated('param', articleParamSchema), async (c) =>
      c.json(present(await read.getPublished(c.req.valid('param').id))),
    )
}
