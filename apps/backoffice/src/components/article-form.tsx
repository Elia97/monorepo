import { useMutation } from '@tanstack/react-query'

import { Button } from '@monorepo/ui'
import { Field, TextareaField } from '@/components/field'
import type { ArticleText } from '@/lib/articles'
import { fieldErrors } from '@/lib/failure'

interface ArticleFormProps {
  initial?: ArticleText
  submitLabel: string
  save: (text: ArticleText) => Promise<unknown>
}

const textOf = (form: FormData): ArticleText => ({
  title: String(form.get('title')),
  body: String(form.get('body')),
})

export function ArticleForm({ initial, submitLabel, save }: ArticleFormProps) {
  const saving = useMutation({ mutationFn: save })
  const errors = fieldErrors<keyof ArticleText>(saving.error)
  const failed = saving.isError && !errors.title && !errors.body

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        saving.mutate(textOf(new FormData(event.currentTarget)))
      }}
    >
      <Field label="Titolo" name="title" defaultValue={initial?.title} error={errors.title} />
      <TextareaField label="Testo" name="body" rows={12} defaultValue={initial?.body} error={errors.body} />
      {failed ? (
        <p role="alert" className="text-destructive text-sm">
          Il salvataggio non è riuscito: riprova.
        </p>
      ) : null}
      <p role="status" className="text-muted-foreground text-sm">
        {saving.isSuccess ? 'Salvato.' : null}
      </p>
      <Button type="submit" disabled={saving.isPending}>
        {submitLabel}
      </Button>
    </form>
  )
}
