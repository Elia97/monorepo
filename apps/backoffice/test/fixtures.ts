import type { Article } from '@/lib/articles'
import type { Session } from '@/lib/auth'

const created = new Date('2026-12-01T09:00:00Z')

export const session: Session = {
  user: {
    id: 'u1',
    name: 'Autrice di prova',
    email: 'autrice@example.test',
    emailVerified: false,
    createdAt: created,
    updatedAt: created,
  },
  session: {
    id: 's1',
    userId: 'u1',
    token: 't1',
    expiresAt: new Date('2026-12-08T09:00:00Z'),
    createdAt: created,
    updatedAt: created,
  },
}

export const draft: Article = {
  id: 'a1',
  title: 'Una bozza',
  body: 'Il testo della bozza.',
  status: 'draft',
  imageUrl: null,
  createdAt: created.toISOString(),
  updatedAt: created.toISOString(),
  publishedAt: null,
}

export const published: Article = {
  ...draft,
  id: 'a2',
  title: 'Un articolo uscito',
  status: 'published',
  publishedAt: created.toISOString(),
}
