
import { z } from 'zod'

export const experienceSchema = z.object({
  company: z.string().trim().min(2).max(150),
  position: z.string().trim().min(2).max(150),
  location: z.string().trim().max(255).nullable(),
  project: z.string().trim().max(255).nullable(),
  description: z.string().trim().min(10),
  missions: z.array(z.string().trim().min(1)).default([]),
  technologies: z.array(z.string().trim().min(1)).default([]),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable(),
  isCurrent: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
}).refine(
  data => !data.isCurrent || data.endDate === null,
  {
    message: 'Une expérience actuelle ne doit pas avoir de date de fin',
    path: ['endDate'],
  },
)

export type ExperienceInput = z.infer<typeof experienceSchema>
