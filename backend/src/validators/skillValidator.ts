
import { z } from 'zod'

export const skillSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).nullable().default(null),
  level: z.string().trim().max(50).nullable().default(null),
  icon: z.string().trim().max(100).nullable().default(null),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
  categoryId: z.string().min(1),
})

export type SkillInput = z.infer<typeof skillSchema>
