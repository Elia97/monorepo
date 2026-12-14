import { type Context, Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'

import {
  type ArticleRepository,
  articleParamSchema,
  articleTextSchema,
  presentArticle,
  readArticles,
  setArticleImage,
  writeArticles,
} from '#modules/articles'
import { requireSession, type SessionEnv, sessionRequired } from '#modules/identity'
import { type Clock, type MediaStorage, ValidationError, validated } from '#modules/shared'

// Sotto i 4,5 MB che una funzione Vercel accetta nel corpo di una richiesta, con il margine per le
// intestazioni del multipart: https://vercel.com/docs/functions/limitations
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024

const imageLimit = bodyLimit({
  maxSize: MAX_IMAGE_BYTES,
  onError: () => {
    throw new ValidationError(`l'immagine supera ${MAX_IMAGE_BYTES} byte`, [
      { field: 'image', message: `al massimo ${MAX_IMAGE_BYTES} byte` },
    ])
  },
})

const imageFormSchema = z.object({ image: z.file() })

interface AuthorRouteDeps {
  articles: ArticleRepository
  media: MediaStorage
  clock: Clock
}

const authorOf = (c: Context<SessionEnv>) => requireSession(c).user.id

export const authorArticleRoutes = ({ articles, media, clock }: AuthorRouteDeps) => {
  const read = readArticles(articles)
  const write = writeArticles({ articles, clock })
  const setImage = setArticleImage({ articles, media, clock })
  const present = presentArticle(media)
  return new Hono<SessionEnv>()
    .use('/me/articles', sessionRequired)
    .use('/me/articles/*', sessionRequired)
    .get('/me/articles', async (c) => c.json((await read.listMine(authorOf(c))).map(present)))
    .get('/me/articles/:id', validated('param', articleParamSchema), async (c) =>
      c.json(present(await read.getMine(authorOf(c), c.req.valid('param').id))),
    )
    .post('/me/articles', validated('json', articleTextSchema), async (c) =>
      c.json(present(await write.create(authorOf(c), c.req.valid('json'))), 201),
    )
    .put('/me/articles/:id', validated('param', articleParamSchema), validated('json', articleTextSchema), async (c) =>
      c.json(present(await write.update(authorOf(c), c.req.valid('param').id, c.req.valid('json')))),
    )
    .post('/me/articles/:id/publish', validated('param', articleParamSchema), async (c) =>
      c.json(present(await write.publish(authorOf(c), c.req.valid('param').id))),
    )
    .put(
      '/me/articles/:id/image',
      imageLimit,
      validated('param', articleParamSchema),
      validated('form', imageFormSchema),
      async (c) => {
        const bytes = new Uint8Array(await c.req.valid('form').image.arrayBuffer())
        return c.json(present(await setImage(authorOf(c), c.req.valid('param').id, bytes)))
      },
    )
}
