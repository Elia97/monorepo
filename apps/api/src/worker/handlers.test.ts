import { describe, expect, it, vi } from 'vitest'

import { eventHandlers } from './handlers.ts'

describe('i gestori degli eventi', () => {
  it("annunciano nel log l'articolo pubblicato", async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})

    for (const handler of eventHandlers.ArticlePublished ?? [])
      await handler({ articleId: 'a1', authorId: 'u1', publishedAt: '2026-12-12T10:00:00.000Z' })

    const stampate = log.mock.calls.map((chiamata) => chiamata.join(' '))
    log.mockRestore()
    expect(stampate).toEqual(['[articoli] a1 pubblicato il 2026-12-12T10:00:00.000Z'])
  })
})
