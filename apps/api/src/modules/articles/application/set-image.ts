import {
  type Clock,
  detectImageFormat,
  IMAGE_FORMATS,
  type MediaStorage,
  newId,
  ValidationError,
} from '#modules/shared'

import type { Article } from '../domain/article.ts'
import type { ArticleRepository } from './ports.ts'
import { ownArticle } from './read-articles.ts'

export interface ImageDeps {
  articles: ArticleRepository
  media: MediaStorage
  clock: Clock
}

// Il formato si legge dai primi byte, non dal tipo dichiarato dal browser. Ogni immagine ha una chiave
// sua, mai riusata: i file si servono con la cache immutabile di un anno (IMMUTABLE_MAX_AGE_SECONDS).
export const setArticleImage =
  ({ articles, media, clock }: ImageDeps) =>
  async (authorId: string, id: string, bytes: Uint8Array): Promise<Article> => {
    const article = await ownArticle(articles, authorId, id)
    const format = detectImageFormat(bytes)
    if (!format)
      throw new ValidationError("l'immagine non è un JPEG, un PNG o un WebP", [
        { field: 'image', message: 'serve un JPEG, un PNG o un WebP' },
      ])
    const { contentType, extension } = IMAGE_FORMATS[format]
    const key = `articles/${article.id}/${newId()}.${extension}`
    await media.put(key, bytes, contentType)
    const updated = { ...article, imageKey: key, updatedAt: clock.now() }
    try {
      await articles.save(updated)
    } catch (error) {
      await media.remove([key])
      throw error
    }
    if (article.imageKey) await media.remove([article.imageKey])
    return updated
  }
