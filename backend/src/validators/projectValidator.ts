
import { z } from 'zod'

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(150),

  slug: z.string()
    .trim()
    .min(2)
    .max(180)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: 'Le slug doit contenir uniquement des lettres minuscules, chiffres et tirets.',
    }),

  shortDescription: z.string().trim().min(10).max(300),

  description: z.string().trim().min(20),

  category: z.string().trim().max(100).nullable().default(null),

  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),

  thumbnailUrl: z.string().url().nullable().default(null),

  featured: z.boolean().default(false),

  startDate: z.coerce.date().nullable().default(null),

  endDate: z.coerce.date().nullable().default(null),

  sortOrder: z.number().int().default(0),

}).refine(
  data => !data.startDate || !data.endDate || data.endDate >= data.startDate,
  {
    message: 'La date de fin doit être postérieure à la date de début.',
    path: ['endDate'],
  },
)

export type ProjectInput = z.infer<typeof projectSchema>

// Validation des médias
export const projectMediaSchema = z.object({
  type: z.enum(['IMAGE', 'VIDEO']),

  provider: z.enum(['UPLOAD', 'YOUTUBE', 'VIMEO']).nullable().default(null),

  title: z.string().trim().max(150).nullable().default(null),

  url: z.string().url(),

  publicId: z.string().nullable().default(null),

  thumbnailUrl: z.string().url().nullable().default(null),

  altText: z.string().trim().max(255).nullable().default(null),

  duration: z.number().int().positive().nullable().default(null),

  sortOrder: z.number().int().default(0),

  isFeatured: z.boolean().default(false),
})

export type ProjectMediaInput = z.infer<typeof projectMediaSchema>

// Validation des liens
export const projectLinkSchema = z.object({
  type: z.enum(['GITHUB', 'DEMO', 'DOCUMENTATION', 'OTHER']),

  label: z.string().trim().max(100).nullable().default(null),

  url: z.string().url(),
})

export type ProjectLinkInput = z.infer<typeof projectLinkSchema>
