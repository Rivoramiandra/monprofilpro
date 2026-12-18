
import { z } from 'zod'

export const skillCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).nullable().default(null),
  icon: z.string().trim().max(100).nullable().default(null),
  sortOrder: z.number().int().default(0),
})

export type SkillCategoryInput = z.infer<typeof skillCategorySchema>
