import type { AnnouncePublication } from '#modules/articles'

import { publishEvent } from '../db/outbox.ts'

export const announcePublication: AnnouncePublication = async (writer, article) => {
  await publishEvent(writer, {
    type: 'ArticlePublished',
    payload: { articleId: article.id, authorId: article.authorId, publishedAt: article.publishedAt.toISOString() },
  })
}
