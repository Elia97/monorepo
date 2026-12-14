export const SITE = {
  name: '<PROJECT_NAME>',
  description: 'Gli articoli pubblicati.',
} as const

export const articlesPath = (page: number) => (page > 1 ? `/?page=${page}` : '/')

export const articlePath = (id: string) => `/articoli/${id}`
