
import { z } from 'zod'

export const educationSchema = z.object({
  institution: z.string().trim().min(2).max(150),
  degree: z.string().trim().min(2).max(150),
  field: z.string().trim().max(150).nullable().default(null),
  location: z.string().trim().max(255).nullable().default(null),
  description: z.string().trim().nullable().default(null),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable().default(null),
  isCurrent: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
}).refine(
  data => !data.isCurrent || data.endDate === null,
  {
    message: 'Une formation en cours ne doit pas avoir de date de fin',
    path: ['endDate'],
  },
)

export type EducationInput = z.infer<typeof educationSchema>
