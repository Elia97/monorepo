import { z } from 'zod'

import { publicId } from '#modules/shared'

import { BODY_MAX_LENGTH, TITLE_MAX_LENGTH } from '../domain/article.ts'

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(50).default(10),
})

export const articleParamSchema = z.object({ id: publicId })

export const articleTextSchema = z.object({
  title: z.string().trim().min(1).max(TITLE_MAX_LENGTH),
  body: z.string().trim().min(1).max(BODY_MAX_LENGTH),
})
