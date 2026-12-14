import { type ComponentProps, type ReactNode, useId } from 'react'

import { Input, Textarea } from '@monorepo/ui'

interface Labelled {
  label: string
  error?: string | undefined
}

interface Control {
  id: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

function LabelledControl({ label, error, children }: Labelled & { children: (control: Control) => ReactNode }) {
  const id = useId()
  const errorId = `${id}-error`
  const control: Control = error ? { id, 'aria-invalid': true, 'aria-describedby': errorId } : { id }
  return (
    <div className="space-y-1 text-sm">
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {children(control)}
      {error ? (
        <p id={errorId} className="text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function Field({ label, error, ...input }: Labelled & ComponentProps<'input'>) {
  return (
    <LabelledControl label={label} error={error}>
      {(control) => <Input required {...input} {...control} />}
    </LabelledControl>
  )
}

export function TextareaField({ label, error, ...textarea }: Labelled & ComponentProps<'textarea'>) {
  return (
    <LabelledControl label={label} error={error}>
      {(control) => <Textarea required {...textarea} {...control} />}
    </LabelledControl>
  )
}
