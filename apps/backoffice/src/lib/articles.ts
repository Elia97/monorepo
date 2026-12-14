import { queryOptions, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { expectStatus } from '@/lib/failure'

const mine = api.me.articles
const one = mine[':id']

async function fetchArticles() {
  return (await expectStatus(await mine.$get(), 200, 'GET degli articoli')).json()
}

async function fetchArticle(id: string) {
  return (await expectStatus(await one.$get({ param: { id } }), 200, "GET dell'articolo")).json()
}

export type Article = Awaited<ReturnType<typeof fetchArticle>>

export type ArticleText = Parameters<typeof mine.$post>[0]['json']

export const STATUS_LABELS = {
  draft: 'Bozza',
  published: 'Pubblicato',
} as const satisfies Record<Article['status'], string>

export const articlesQuery = queryOptions({ queryKey: ['articles'], queryFn: fetchArticles })

export const articleQuery = (id: string) =>
  queryOptions({ queryKey: [...articlesQuery.queryKey, id], queryFn: () => fetchArticle(id) })

export async function createArticle(text: ArticleText) {
  return (await expectStatus(await mine.$post({ json: text }), 201, "POST dell'articolo")).json()
}

export async function updateArticle(id: string, text: ArticleText) {
  return (await expectStatus(await one.$put({ param: { id }, json: text }), 200, "PUT dell'articolo")).json()
}

export async function publishArticle(id: string) {
  return (await expectStatus(await one.publish.$post({ param: { id } }), 200, 'POST della pubblicazione')).json()
}

export async function uploadImage(id: string, image: File) {
  return (await expectStatus(await one.image.$put({ param: { id }, form: { image } }), 200, "PUT dell'immagine")).json()
}

export function useArticleSaved() {
  const queryClient = useQueryClient()
  return (article: Article) => {
    queryClient.setQueryData(articleQuery(article.id).queryKey, article)
    return queryClient.invalidateQueries({ queryKey: articlesQuery.queryKey, exact: true })
  }
}
