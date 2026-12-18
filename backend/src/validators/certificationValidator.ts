
import { z } from 'zod'

export const certificationSchema = z.object({
  name: z.string().trim().min(2).max(150),

  organization: z.string().trim().min(2).max(150),

  description: z.string().trim().max(5000).nullable().default(null),

  issueDate: z.coerce.date().nullable().default(null),

  expiryDate: z.coerce.date().nullable().default(null),

  credentialUrl: z.string().url().nullable().default(null),

  imageUrl: z.string().url().nullable().default(null),

  sortOrder: z.number().int().default(0),

  isPublished: z.boolean().default(true),
}).refine(
  data =>
    !data.issueDate ||
    !data.expiryDate ||
    data.expiryDate >= data.issueDate,
  {
    message: 'La date d’expiration doit être postérieure à la date d’obtention.',
    path: ['expiryDate'],
  },
)

export type CertificationInput = z.infer<typeof certificationSchema>
