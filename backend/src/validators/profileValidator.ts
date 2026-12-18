
import { z } from 'zod'

const optionalUrl = z
  .union([z.string().url('URL invalide'), z.literal('')])
  .optional()
  .transform(value => value || null)

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Le nom est obligatoire').max(150),
  title: z.string().trim().min(2, 'Le titre est obligatoire').max(150),
  headline: z.string().trim().max(500).nullable().optional(),
  bio: z.string().trim().min(10, 'La biographie doit contenir au moins 10 caractères'),
  email: z.string().trim().email('Adresse email invalide').max(255),
  phone: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(255).nullable().optional(),
  avatarUrl: optionalUrl,
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  websiteUrl: optionalUrl,
  cvUrl: optionalUrl,
})

export type ProfileInput = z.infer<typeof profileSchema>
