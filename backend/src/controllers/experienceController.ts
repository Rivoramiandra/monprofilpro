
import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'
import { experienceSchema } from '../validators/experienceValidator.js'

// GET /api/experiences
// Récupérer les expériences publiées
export const getExperiences = async (_req: Request, res: Response) => {
  try {
    const experiences = await prisma.experience.findMany({
      where: { isPublished: true },
      orderBy: [
        { sortOrder: 'asc' },
        { startDate: 'desc' },
      ],
    })

    return res.status(200).json({
      success: true,
      count: experiences.length,
      experiences,
    })
  } catch (error) {
    console.error('Erreur récupération expériences :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des expériences',
    })
  }
}

// GET /api/experiences/admin
// Récupérer toutes les expériences
export const getAllExperiences = async (_req: Request, res: Response) => {
  try {
    const experiences = await prisma.experience.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { startDate: 'desc' },
      ],
    })

    return res.status(200).json({
      success: true,
      count: experiences.length,
      experiences,
    })
  } catch (error) {
    console.error('Erreur récupération expériences admin :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des expériences',
    })
  }
}

// POST /api/experiences
// Créer une expérience
export const createExperience = async (req: Request, res: Response) => {
  try {
    const validation = experienceSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    const profile = await prisma.profile.findFirst({
      select: { id: true },
    })

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Profil principal introuvable',
      })
    }

    const data = validation.data

    const experience = await prisma.experience.create({
      data: {
        ...data,
        profileId: profile.id,
      },
    })

    return res.status(201).json({
      success: true,
      message: 'Expérience créée avec succès',
      experience,
    })
  } catch (error) {
    console.error('Erreur création expérience :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de l’expérience',
    })
  }
}

// PUT /api/experiences/:id
// Modifier une expérience
export const updateExperience = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant manquant',
      })
    }

    const validation = experienceSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    const existing = await prisma.experience.findUnique({
      where: { id },
    })

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Expérience introuvable',
      })
    }

    const experience = await prisma.experience.update({
      where: { id },
      data: validation.data,
    })

    return res.status(200).json({
      success: true,
      message: 'Expérience mise à jour avec succès',
      experience,
    })
  } catch (error) {
    console.error('Erreur modification expérience :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de l’expérience',
    })
  }
}

// DELETE /api/experiences/:id
// Supprimer une expérience
export const deleteExperience = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant manquant',
      })
    }

    const existing = await prisma.experience.findUnique({
      where: { id },
    })

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Expérience introuvable',
      })
    }

    await prisma.experience.delete({
      where: { id },
    })

    return res.status(200).json({
      success: true,
      message: 'Expérience supprimée avec succès',
    })
  } catch (error) {
    console.error('Erreur suppression expérience :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l’expérience',
    })
  }
}
