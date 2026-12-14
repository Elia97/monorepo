import { zValidator } from '@hono/zod-validator'
import type { ValidationTargets } from 'hono'
import { z } from 'zod'

import { ValidationError } from './errors.ts'

z.config(z.locales.it())

export const publicId = z
  .string()
  .min(1)
  .refine((id) => !id.includes('\0'), 'id non valido')

export const validated = <Schema extends z.ZodType, Target extends keyof ValidationTargets>(
  target: Target,
  schema: Schema,
) =>
  zValidator(target, schema, (result) => {
    if (result.success) return
    throw new ValidationError(
      'richiesta non valida',
      result.error.issues.map((issue) => ({
        field: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    )
  })
