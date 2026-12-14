import { API_URL } from 'astro:env/server'

import { type ClientOptions, createApiClient } from '@monorepo/api-client'

type ReadOptions = Pick<ClientOptions, 'fetch'>

const unexpected = (response: Response) => new Error(`l'API ha risposto ${response.status} su ${response.url}`)

export async function readPublishedPage(page: string | null, options: ReadOptions = {}) {
  const response = await createApiClient(API_URL, options).articles.$get({ query: page === null ? {} : { page } })
  if (response.status === 422) return null
  if (response.status !== 200) throw unexpected(response)
  return response.json()
}

export async function readPublishedArticle(id: string, options: ReadOptions = {}) {
  const response = await createApiClient(API_URL, options).articles[':id'].$get({ param: { id } })
  if (response.status === 404) return null
  if (response.status !== 200) throw unexpected(response)
  return response.json()
}

export type ArticlePage = NonNullable<Awaited<ReturnType<typeof readPublishedPage>>>

export type PublishedArticle = NonNullable<Awaited<ReturnType<typeof readPublishedArticle>>>
