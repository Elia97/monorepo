import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { Button } from '@monorepo/ui'
import { ArticleForm } from '@/components/article-form'
import { ImageUpload } from '@/components/image-upload'
import {
  type Article,
  articleQuery,
  publishArticle,
  STATUS_LABELS,
  updateArticle,
  useArticleSaved,
} from '@/lib/articles'

export const Route = createFileRoute('/_authenticated/articles/$articleId')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(articleQuery(params.articleId)),
  component: EditArticle,
})

function EditArticle() {
  const { articleId } = Route.useParams()
  const { data: article } = useSuspenseQuery(articleQuery(articleId))
  const saved = useArticleSaved()

  return (
    <section className="space-y-8">
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-semibold">{article.title}</h1>
        <span className="text-muted-foreground text-sm">{STATUS_LABELS[article.status]}</span>
        <Publication article={article} />
      </header>
      <ArticleForm
        key={article.id}
        initial={article}
        submitLabel="Salva"
        save={async (text) => saved(await updateArticle(article.id, text))}
      />
      <ImageUpload article={article} />
    </section>
  )
}

function Publication({ article }: { article: Article }) {
  const queryClient = useQueryClient()
  const saved = useArticleSaved()
  const publication = useMutation({
    mutationFn: () => publishArticle(article.id),
    onSuccess: saved,
    onError: () => queryClient.invalidateQueries({ queryKey: articleQuery(article.id).queryKey }),
  })
  if (article.status === 'published') return null

  return (
    <div className="ml-auto flex items-center gap-3">
      {publication.isError ? (
        <span role="alert" className="text-destructive text-sm">
          La pubblicazione non è riuscita: riprova.
        </span>
      ) : null}
      <Button disabled={publication.isPending} onClick={() => publication.mutate()}>
        Pubblica
      </Button>
    </div>
  )
}
