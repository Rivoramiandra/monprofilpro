
import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'
import { profileSchema } from '../validators/profileValidator.js'

// ========================================
// RÉCUPÉRER LE PROFIL PUBLIC
// GET /api/profile
// ========================================

export const getProfile = async (_req: Request, res: Response) => {
  try {
    const profile = await prisma.profile.findFirst({
      select: {
        id: true,
        fullName: true,
        title: true,
        headline: true,
        bio: true,
        email: true,
        phone: true,
        address: true,
        avatarUrl: true,
        githubUrl: true,
        linkedinUrl: true,
        websiteUrl: true,
        cvUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Profil introuvable',
      })
    }

    return res.status(200).json({
      success: true,
      profile,
    })
  } catch (error) {
    console.error('Erreur récupération profil :', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil',
    })
  }
}

// ========================================
// CRÉER OU MODIFIER LE PROFIL
// PUT /api/profile
// ADMIN UNIQUEMENT
// ========================================

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const validation = profileSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides',
        errors: validation.error.flatten().fieldErrors,
      })
    }

const data = {
  fullName: validation.data.fullName,
  title: validation.data.title,
  headline: validation.data.headline ?? null,
  bio: validation.data.bio,
  email: validation.data.email,
  phone: validation.data.phone ?? null,
  address: validation.data.address ?? null,
  avatarUrl: validation.data.avatarUrl ?? null,
  githubUrl: validation.data.githubUrl ?? null,
  linkedinUrl: validation.data.linkedinUrl ?? null,
  websiteUrl: validation.data.websiteUrl ?? null,
  cvUrl: validation.data.cvUrl ?? null,
}

    const existingProfile = await prisma.profile.findFirst()

    const profile = existingProfile
      ? await prisma.profile.update({
          where: { id: existingProfile.id },
          data,
        })
        : await prisma.profile.create({
  data,
})

    return res.status(200).json({
      success: true,
      message: existingProfile
        ? 'Profil mis à jour avec succès'
        : 'Profil créé avec succès',
      profile,
    })
  } catch (error) {
    console.error('Erreur modification profil :', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de l’enregistrement du profil',
    })
  }
}
