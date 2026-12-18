
import type { Request, Response } from 'express'
import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../config/database.js'
import { certificationSchema } from '../validators/certificationValidator.js'

// ==========================================
// RÉCUPÉRER LES CERTIFICATIONS PUBLIQUES
// GET /api/certifications
// ==========================================

export const getCertifications = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const certifications = await prisma.certification.findMany({
      where: {
        isPublished: true,
      },
      orderBy: [
        { sortOrder: 'asc' },
        { issueDate: 'desc' },
      ],
      select: {
        id: true,
        name: true,
        organization: true,
        description: true,
        issueDate: true,
        expiryDate: true,
        credentialUrl: true,
        imageUrl: true,
        sortOrder: true,
      },
    })

    res.status(200).json({
      success: true,
      count: certifications.length,
      certifications,
    })
  } catch (error) {
    console.error('getCertifications:', error)

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des certifications.',
    })
  }
}

// ==========================================
// RÉCUPÉRER TOUTES LES CERTIFICATIONS
// GET /api/certifications/admin
// ADMIN UNIQUEMENT
// ==========================================

export const getAllCertifications = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const certifications = await prisma.certification.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    })

    res.status(200).json({
      success: true,
      count: certifications.length,
      certifications,
    })
  } catch (error) {
    console.error('getAllCertifications:', error)

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des certifications.',
    })
  }
}

// ==========================================
// RÉCUPÉRER UNE CERTIFICATION PAR ID
// GET /api/certifications/:id
// ==========================================

export const getCertificationById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const id = req.params.id as string

    const certification = await prisma.certification.findFirst({
      where: {
        id,
        isPublished: true,
      },
    })

    if (!certification) {
      res.status(404).json({
        success: false,
        message: 'Certification introuvable.',
      })
      return
    }

    res.status(200).json({
      success: true,
      certification,
    })
  } catch (error) {
    console.error('getCertificationById:', error)

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la certification.',
    })
  }
}

// ==========================================
// CRÉER UNE CERTIFICATION
// POST /api/certifications
// ADMIN UNIQUEMENT
// ==========================================

export const createCertification = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const validation = certificationSchema.safeParse(req.body)

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const profile = await prisma.profile.findFirst({
      select: { id: true },
    })

    if (!profile) {
      res.status(409).json({
        success: false,
        message: 'Aucun profil existant. Créez le profil avant les certifications.',
      })
      return
    }

    const certification = await prisma.certification.create({
      data: {
        ...validation.data,
        profileId: profile.id,
      },
    })

    res.status(201).json({
      success: true,
      message: 'Certification créée avec succès.',
      certification,
    })
  } catch (error) {
    console.error('createCertification:', error)

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la certification.',
    })
  }
}

// ==========================================
// MODIFIER UNE CERTIFICATION
// PUT /api/certifications/:id
// ADMIN UNIQUEMENT
// ==========================================

export const updateCertification = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const id = req.params.id as string

    const validation = certificationSchema.safeParse(req.body)

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const existingCertification = await prisma.certification.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existingCertification) {
      res.status(404).json({
        success: false,
        message: 'Certification introuvable.',
      })
      return
    }

    const certification = await prisma.certification.update({
      where: { id },
      data: validation.data,
    })

    res.status(200).json({
      success: true,
      message: 'Certification modifiée avec succès.',
      certification,
    })
  } catch (error) {
    console.error('updateCertification:', error)

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de la certification.',
    })
  }
}

// ==========================================
// SUPPRIMER UNE CERTIFICATION
// DELETE /api/certifications/:id
// ADMIN UNIQUEMENT
// ==========================================

export const deleteCertification = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const id = req.params.id as string

    const existingCertification = await prisma.certification.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existingCertification) {
      res.status(404).json({
        success: false,
        message: 'Certification introuvable.',
      })
      return
    }

    await prisma.certification.delete({
      where: { id },
    })

    res.status(200).json({
      success: true,
      message: 'Certification supprimée avec succès.',
    })
  } catch (error) {
    console.error('deleteCertification:', error)

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      res.status(404).json({
        success: false,
        message: 'Certification introuvable.',
      })
      return
    }

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la certification.',
    })
  }
}
