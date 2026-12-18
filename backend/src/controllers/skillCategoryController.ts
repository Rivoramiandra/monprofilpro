
import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'
import { skillCategorySchema } from '../validators/skillCategoryValidator.js'

// GET : catégories avec leurs compétences publiées
export const getSkillCategories = async (_req: Request, res: Response) => {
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
      count: categories.length,
      categories,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des catégories',
    })
  }
}

// GET : toutes les catégories pour l'administration
export const getAllSkillCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await prisma.skillCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: {
          select: { skills: true },
        },
      },
    })

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des catégories',
    })
  }
}

// POST : créer une catégorie
export const createSkillCategory = async (req: Request, res: Response) => {
  try {
    const validation = skillCategorySchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.flatten(),
      })
    }

    const existing = await prisma.skillCategory.findUnique({
      where: { name: validation.data.name },
    })

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Cette catégorie existe déjà',
      })
    }

    const category = await prisma.skillCategory.create({
      data: validation.data,
    })

    return res.status(201).json({
      success: true,
      message: 'Catégorie créée avec succès',
      category,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la catégorie',
    })
  }
}

// PUT : modifier une catégorie
export const updateSkillCategory = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide',
      })
    }

    const validation = skillCategorySchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.flatten(),
      })
    }

    const existing = await prisma.skillCategory.findUnique({
      where: { id },
    })

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie introuvable',
      })
    }

    const duplicate = await prisma.skillCategory.findFirst({
      where: {
        name: validation.data.name,
        NOT: { id },
      },
    })

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'Une autre catégorie possède déjà ce nom',
      })
    }

    const category = await prisma.skillCategory.update({
      where: { id },
      data: validation.data,
    })

    return res.status(200).json({
      success: true,
      message: 'Catégorie modifiée avec succès',
      category,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de la catégorie',
    })
  }
}

// DELETE : supprimer une catégorie
export const deleteSkillCategory = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide',
      })
    }

    const existing = await prisma.skillCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: { skills: true },
        },
      },
    })

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie introuvable',
      })
    }

    if (existing._count.skills > 0) {
      return res.status(409).json({
        success: false,
        message: 'Impossible de supprimer cette catégorie : des compétences y sont associées',
      })
    }

    await prisma.skillCategory.delete({
      where: { id },
    })

    return res.status(200).json({
      success: true,
      message: 'Catégorie supprimée avec succès',
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la catégorie',
    })
  }
}
