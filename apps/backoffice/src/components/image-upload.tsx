import { useMutation } from '@tanstack/react-query'

import { Button } from '@monorepo/ui'
import { Field } from '@/components/field'
import { type Article, uploadImage, useArticleSaved } from '@/lib/articles'
import { fieldErrors } from '@/lib/failure'

export function ImageUpload({ article }: { article: Article }) {
  const saved = useArticleSaved()
  const upload = useMutation({ mutationFn: (image: File) => uploadImage(article.id, image), onSuccess: saved })
  const errors = fieldErrors<'image'>(upload.error)

  return (
    <section className="space-y-4">
      <h2 id="image-heading" className="text-lg font-semibold">
        Immagine
      </h2>
      {article.imageUrl ? (
        <img src={article.imageUrl} alt="L'immagine attuale dell'articolo" className="max-h-64 rounded-lg" />
      ) : (
        <p className="text-muted-foreground text-sm">Nessuna immagine.</p>
      )}
      <form
        aria-labelledby="image-heading"
        className="flex flex-wrap items-end gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          upload.mutate(new FormData(form).get('image') as File, { onSuccess: () => form.reset() })
        }}
      >
        <Field
          label="Nuova immagine"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          error={errors.image}
        />
        <Button type="submit" variant="outline" disabled={upload.isPending}>
          Carica
        </Button>
        {upload.isError && !errors.image ? (
          <p role="alert" className="text-destructive w-full text-sm">
            Il caricamento non è riuscito: riprova.
          </p>
        ) : null}
      </form>
    </section>
  )
}
