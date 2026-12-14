import type { AppDeps } from '@monorepo/api'

const ARTICOLO = {
  id: 'a1',
  authorId: 'u1',
  title: 'Titolo',
  body: 'Testo',
  status: 'draft' as const,
  imageKey: null,
  createdAt: new Date('2026-12-01T00:00:00Z'),
  updatedAt: new Date('2026-12-01T00:00:00Z'),
  publishedAt: null,
}

// Finti scritti qui: i repository in memoria dell'API stanno dietro `#modules/*`, che fuori da apps/api
// non si risolve.
export const deps = (chiamate: unknown[]): AppDeps => ({
  auth: {
    handler: async () => new Response(null, { status: 404 }),
    api: { getSession: async () => ({ user: { id: 'u1', name: 'Ada', email: 'ada@example.test' } }) },
  },
  corsOrigins: [],
  articles: {
    listPublished: async (request) => {
      chiamate.push(request)
      return { items: [ARTICOLO], total: 1, ...request }
    },
    findPublished: async () => null,
    listByAuthor: async () => [ARTICOLO],
    findByAuthor: async (id, authorId) => (id === ARTICOLO.id && authorId === ARTICOLO.authorId ? ARTICOLO : null),
    create: async () => {},
    save: async (article) => {
      chiamate.push(article.imageKey)
    },
    publish: async () => {},
  },
  media: { put: async () => {}, remove: async () => {}, publicUrl: (key) => `https://media.test/${key}` },
  clock: { now: () => new Date('2026-12-12T10:00:00Z') },
})
