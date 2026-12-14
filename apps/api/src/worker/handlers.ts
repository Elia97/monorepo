import type { HandlerRegistry } from '@monorepo/domain-events'

export const eventHandlers: HandlerRegistry = {
  ArticlePublished: [
    async ({ articleId, publishedAt }) => {
      console.log('[articoli]', `${articleId} pubblicato il ${publishedAt}`)
    },
  ],
}
