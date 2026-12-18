
import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'
import { educationSchema } from '../validators/educationValidator.js'

// GET : formations publiées
export const getEducations = async (_req: Request, res: Response) => {
  try {
    const educations = await prisma.education.findMany({
      where: { isPublished: true },
      orderBy: [
        { sortOrder: 'asc' },
        { startDate: 'desc' },
      ],
    })

    return res.status(200).json({
      success: true,
      count: educations.length,
      educations,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des formations',
    })
  }
}

// GET : toutes les formations pour l'administration
export const getAllEducations = async (_req: Request, res: Response) => {
  try {
    const educations = await prisma.education.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { startDate: 'desc' },
      ],
    })

    return res.status(200).json({
      success: true,
      count: educations.length,
      educations,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des formations',
    })
  }
}

// POST : créer une formation
export const createEducation = async (req: Request, res: Response) => {
  try {
    const validation = educationSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.flatten(),
      })
    }

    const profile = await prisma.profile.findFirst()

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Profil introuvable',
      })
    }

    const education = await prisma.education.create({
      data: {
        ...validation.data,
        profileId: profile.id,
      },
    })

    return res.status(201).json({
      success: true,
      message: 'Formation créée avec succès',
      education,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la formation',
    })
  }
}

// PUT : modifier une formation
export const updateEducation = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide',
      })
    }

    const validation = educationSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.flatten(),
      })
    }

    const existing = await prisma.education.findUnique({
      where: { id },
    })

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Formation introuvable',
      })
    }

    const education = await prisma.education.update({
      where: { id },
      data: validation.data,
    })

    return res.status(200).json({
      success: true,
      message: 'Formation modifiée avec succès',
      education,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de la formation',
    })
  }
}

// DELETE : supprimer une formation
export const deleteEducation = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide',
      })
    }

    const existing = await prisma.education.findUnique({
      where: { id },
    })

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Formation introuvable',
      })
    }

    await prisma.education.delete({
      where: { id },
    })

    return res.status(200).json({
      success: true,
      message: 'Formation supprimée avec succès',
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la formation',
    })
  }
}
