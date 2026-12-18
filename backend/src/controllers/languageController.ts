
import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'
import { languageSchema } from '../validators/languageValidator.js'

// Validation centralisée de l'identifiant
const getLanguageId = (req: Request): string | null => {
  const id = req.params.id

  if (typeof id !== 'string' || !id.trim()) {
    return null
  }

  return id
}

// GET /api/languages
// Liste publique des langues publiées
export const getLanguages = async (_req: Request, res: Response) => {
  try {
    const languages = await prisma.language.findMany({
      where: { isPublished: true },
      orderBy: [
        { sortOrder: 'asc' },
        { name: 'asc' },
      ],
      select: {
        id: true,
        name: true,
        proficiency: true,
        sortOrder: true,
      },
    })

    return res.status(200).json({
      success: true,
      count: languages.length,
      languages,
    })
  } catch (error) {
    console.error('Erreur getLanguages:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des langues.',
    })
  }
}

// GET /api/languages/admin
// Liste complète pour l'administration
export const getAllLanguages = async (_req: Request, res: Response) => {
  try {
    const languages = await prisma.language.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { name: 'asc' },
      ],
    })

    return res.status(200).json({
      success: true,
      count: languages.length,
      languages,
    })
  } catch (error) {
    console.error('Erreur getAllLanguages:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des langues.',
    })
  }
}

// GET /api/languages/:id
// Détail public d'une langue publiée
export const getLanguageById = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = getLanguageId(req)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de langue invalide.',
      })
    }

    const language = await prisma.language.findFirst({
      where: {
        id,
        isPublished: true,
      },
    })

    if (!language) {
      return res.status(404).json({
        success: false,
        message: 'Langue introuvable.',
      })
    }

    return res.status(200).json({
      success: true,
      language,
    })
  } catch (error) {
    console.error('Erreur getLanguageById:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la langue.',
    })
  }
}

// POST /api/languages
// Création d'une langue
export const createLanguage = async (
  req: Request,
  res: Response,
) => {
  try {
    const validation = languageSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    const profile = await prisma.profile.findFirst({
      select: { id: true },
    })

    if (!profile) {
      return res.status(409).json({
        success: false,
        message: 'Aucun profil disponible. Créez d’abord votre profil.',
      })
    }

    const language = await prisma.language.create({
      data: {
        ...validation.data,
        profileId: profile.id,
      },
    })

    return res.status(201).json({
      success: true,
      message: 'Langue créée avec succès.',
      language,
    })
  } catch (error) {
    console.error('Erreur createLanguage:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la langue.',
    })
  }
}

// PUT /api/languages/:id
// Modification d'une langue
export const updateLanguage = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = getLanguageId(req)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de langue invalide.',
      })
    }

    const validation = languageSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    const existingLanguage = await prisma.language.findUnique({
      where: { id },
    })

    if (!existingLanguage) {
      return res.status(404).json({
        success: false,
        message: 'Langue introuvable.',
      })
    }

    const language = await prisma.language.update({
      where: { id },
      data: validation.data,
    })

    return res.status(200).json({
      success: true,
      message: 'Langue mise à jour avec succès.',
      language,
    })
  } catch (error) {
    console.error('Erreur updateLanguage:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de la langue.',
    })
  }
}

// DELETE /api/languages/:id
// Suppression d'une langue
export const deleteLanguage = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = getLanguageId(req)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de langue invalide.',
      })
    }

    const existingLanguage = await prisma.language.findUnique({
      where: { id },
    })

    if (!existingLanguage) {
      return res.status(404).json({
        success: false,
        message: 'Langue introuvable.',
      })
    }

    await prisma.language.delete({
      where: { id },
    })

    return res.status(200).json({
      success: true,
      message: 'Langue supprimée avec succès.',
    })
  } catch (error) {
    console.error('Erreur deleteLanguage:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la langue.',
    })
  }
}
