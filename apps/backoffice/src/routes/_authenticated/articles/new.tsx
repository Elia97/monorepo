import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { ArticleForm } from '@/components/article-form'
import { createArticle, useArticleSaved } from '@/lib/articles'

export const Route = createFileRoute('/_authenticated/articles/new')({
  component: NewArticle,
})

function NewArticle() {
  const navigate = useNavigate()
  const saved = useArticleSaved()

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Nuovo articolo</h1>
      <ArticleForm
        submitLabel="Crea la bozza"
        save={async (text) => {
          const article = await createArticle(text)
          await saved(article)
          await navigate({ to: '/articles/$articleId', params: { articleId: article.id } })
        }}
      />
    </section>
  )
}
