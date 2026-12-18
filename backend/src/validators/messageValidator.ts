
import { z } from 'zod'

export const createMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Le nom doit contenir au moins 2 caractères.')
    .max(100),

  email: z
    .string()
    .trim()
    .email('Adresse email invalide.')
    .max(255)
    .transform((value) => value.toLowerCase()),

  subject: z
    .string()
    .trim()
    .min(3, 'Le sujet doit contenir au moins 3 caractères.')
    .max(150),

  content: z
    .string()
    .trim()
    .min(10, 'Le message doit contenir au moins 10 caractères.')
    .max(10000),
})

export const updateMessageStatusSchema = z.object({
  status: z.enum(['NEW', 'READ', 'REPLIED', 'ARCHIVED']),
})

export type CreateMessageInput = z.infer<typeof createMessageSchema>
export type UpdateMessageStatusInput = z.infer<
  typeof updateMessageStatusSchema
>
