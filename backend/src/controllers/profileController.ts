
import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'
import { profileSchema } from '../validators/profileValidator.js'


import { randomUUID } from 'node:crypto'
import type { UploadApiResponse } from 'cloudinary'
import cloudinary from '../config/cloudinary.js'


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


const uploadAvatarToCloudinary = (
  file: Express.Multer.File,
): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'portfolio/profile',
        resource_type: 'image',
        public_id: randomUUID(),
      },
      (error, result) => {
        if (error) {
          reject(error)
          return
        }

        if (!result) {
          reject(new Error('Cloudinary n’a retourné aucun résultat.'))
          return
        }

        resolve(result)
      },
    )

    uploadStream.end(file.buffer)
  })
}

export const uploadProfileAvatar = async (
  req: Request,
  res: Response,
) => {
  let uploadedPublicId: string | undefined

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez sélectionner une photo.',
      })
    }

    const profile = await prisma.profile.findFirst({
      select: { id: true },
    })

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Profil introuvable.',
      })
    }

    const uploadedFile = await uploadAvatarToCloudinary(req.file)
    uploadedPublicId = uploadedFile.public_id

    const updatedProfile = await prisma.profile.update({
      where: { id: profile.id },
      data: {
        avatarUrl: uploadedFile.secure_url,
      },
    })

    return res.status(200).json({
      success: true,
      message: 'Photo de profil mise à jour avec succès.',
      profile: updatedProfile,
    })
  } catch (error) {
    console.error('Erreur uploadProfileAvatar:', error)

    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId, {
          resource_type: 'image',
        })
      } catch (cleanupError) {
        console.error('Erreur nettoyage Cloudinary:', cleanupError)
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Erreur lors du téléversement de la photo.',
    })
  }
}
