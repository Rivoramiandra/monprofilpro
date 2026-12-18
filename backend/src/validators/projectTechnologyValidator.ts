
import { z } from 'zod'

// Ajouter une seule technologie
export const addProjectTechnologySchema = z.object({
  skillId: z.string().min(1, 'Identifiant de compétence obligatoire.'),
})

// Remplacer la liste des technologies
export const updateProjectTechnologiesSchema = z.object({
  skillIds: z
    .array(z.string().min(1))
    .max(100)
    .refine(
      ids => new Set(ids).size === ids.length,
      'Les compétences ne doivent pas être dupliquées.',
    ),
})

export type AddProjectTechnologyInput = z.infer<
  typeof addProjectTechnologySchema
>

export type UpdateProjectTechnologiesInput = z.infer<
  typeof updateProjectTechnologiesSchema
>
