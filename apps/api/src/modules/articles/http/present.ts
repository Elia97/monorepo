import type { MediaStorage } from '#modules/shared'

import type { Article } from '../domain/article.ts'

export const presentArticle =
  (media: MediaStorage) =>
  ({ imageKey, authorId: _authorId, ...article }: Article) => ({
    ...article,
    imageUrl: imageKey ? media.publicUrl(imageKey) : null,
  })
