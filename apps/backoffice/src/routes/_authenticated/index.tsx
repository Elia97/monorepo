import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { z } from 'zod'

import { articlesQuery, STATUS_LABELS } from '@/lib/articles'

const FILTERS = ['all', 'draft', 'published'] as const

const FILTER_LABELS = {
  all: 'Tutti',
  draft: 'Bozze',
  published: 'Pubblicati',
} as const satisfies Record<(typeof FILTERS)[number], string>

export const Route = createFileRoute('/_authenticated/')({
  validateSearch: z.object({ status: z.enum(FILTERS).default('all').catch('all') }),
  loader: ({ context }) => context.queryClient.ensureQueryData(articlesQuery),
  component: Articles,
})

function Articles() {
  const { status } = Route.useSearch()
  const { data: articles } = useSuspenseQuery(articlesQuery)
  const shown = status === 'all' ? articles : articles.filter((article) => article.status === status)

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">I tuoi articoli</h1>
      <nav aria-label="Filtra per stato" className="flex gap-4 text-sm">
        {FILTERS.map((filter) => (
          <Link key={filter} to="/" search={{ status: filter }} className="data-[status=active]:font-semibold">
            {FILTER_LABELS[filter]}
          </Link>
        ))}
      </nav>
      {shown.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nessun articolo.</p>
      ) : (
        <ul className="divide-border divide-y">
          {shown.map((article) => (
            <li key={article.id} className="flex items-center justify-between gap-4 py-3">
              <Link to="/articles/$articleId" params={{ articleId: article.id }} className="font-medium underline">
                {article.title}
              </Link>
              <span className="text-muted-foreground text-sm">{STATUS_LABELS[article.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
