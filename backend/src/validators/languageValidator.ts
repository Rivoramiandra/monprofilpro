import { z } from 'zod'

export const languageSchema = z.object({
  name: z.string().trim().min(2).max(100),
  proficiency: z.string().trim().min(2).max(100),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
})

export type LanguageInput = z.infer<typeof languageSchema>