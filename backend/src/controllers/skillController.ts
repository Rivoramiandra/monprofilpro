
import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'
import { skillSchema } from '../validators/skillValidator.js'

// GET : compétences publiées regroupées par catégorie
export const getSkills = async (_req: Request, res: Response) => {
  try {
    const categories = await prisma.skillCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        skills: {
          where: { isPublished: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    })

    return res.status(200).json({
      success: true,
      count: categories.reduce(
        (total, category) => total + category.skills.length,
        0,
      ),
      categories,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des compétences',
    })
  }
}

// GET : toutes les compétences pour l'administration
export const getAllSkills = async (_req: Request, res: Response) => {
  try {
    const skills = await prisma.skill.findMany({
      orderBy: [
        { category: { sortOrder: 'asc' } },
        { sortOrder: 'asc' },
      ],
      include: {
        category: true,
      },
    })

    return res.status(200).json({
      success: true,
      count: skills.length,
      skills,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des compétences',
    })
  }
}

// POST : créer une compétence
export const createSkill = async (req: Request, res: Response) => {
  try {
    const validation = skillSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.flatten(),
      })
    }

    const category = await prisma.skillCategory.findUnique({
      where: { id: validation.data.categoryId },
    })

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie introuvable',
      })
    }

    const skill = await prisma.skill.create({
      data: validation.data,
      include: { category: true },
    })

    return res.status(201).json({
      success: true,
      message: 'Compétence créée avec succès',
      skill,
    })
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Cette compétence existe déjà dans cette catégorie',
      })
    }

    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la compétence',
    })
  }
}

// PUT : modifier une compétence
export const updateSkill = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide',
      })
    }

    const validation = skillSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.flatten(),
      })
    }

    const existing = await prisma.skill.findUnique({
      where: { id },
    })

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Compétence introuvable',
      })
    }

    const category = await prisma.skillCategory.findUnique({
      where: { id: validation.data.categoryId },
    })

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie introuvable',
      })
    }

    const skill = await prisma.skill.update({
      where: { id },
      data: validation.data,
      include: { category: true },
    })

    return res.status(200).json({
      success: true,
      message: 'Compétence modifiée avec succès',
      skill,
    })
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Cette compétence existe déjà dans cette catégorie',
      })
    }

    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de la compétence',
    })
  }
}

// DELETE : supprimer une compétence
export const deleteSkill = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide',
      })
    }

    const existing = await prisma.skill.findUnique({
      where: { id },
    })

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Compétence introuvable',
      })
    }

    await prisma.skill.delete({
      where: { id },
    })

    return res.status(200).json({
      success: true,
      message: 'Compétence supprimée avec succès',
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la compétence',
    })
  }
}
