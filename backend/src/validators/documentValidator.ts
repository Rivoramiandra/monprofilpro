
import { z } from 'zod'

export const documentSchema = z.object({
  title: z.string().trim().min(2).max(150),
  type: z.enum(['CV', 'CERTIFICATE', 'OTHER']),
})

export const updateDocumentSchema = z.object({
  title: z.string().trim().min(2).max(150).optional(),
  type: z.enum(['CV', 'CERTIFICATE', 'OTHER']).optional(),
  isActive: z.boolean().optional(),
}).refine(
  data => Object.keys(data).length > 0,
  {
    message: 'Au moins un champ doit être renseigné.',
  },
)

export type DocumentInput = z.infer<typeof documentSchema>
