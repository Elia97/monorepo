import { describe, expect, expectTypeOf, it } from 'vitest'

import { DOMAIN_EVENT_TYPES, type DomainEvent, isDomainEventType } from './index.ts'

describe('registro degli eventi', () => {
  it("elenca l'evento del modulo d'esempio", () => {
    expect([...DOMAIN_EVENT_TYPES].sort()).toEqual(['ArticlePublished'])
  })

  it('riconosce un tipo noto e rifiuta gli altri', () => {
    expect(isDomainEventType('ArticlePublished')).toBe(true)
    expect(isDomainEventType('ArticoloPubblicato')).toBe(false)
    expect(isDomainEventType('')).toBe(false)
  })

  it('lega il payload al tipo, non a una forma qualunque', () => {
    expectTypeOf<DomainEvent<'ArticlePublished'>['payload']>().toEqualTypeOf<{
      articleId: string
      authorId: string
      publishedAt: string
    }>()
  })
})
