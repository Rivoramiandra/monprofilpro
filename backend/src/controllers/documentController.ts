
import type { Request, Response } from 'express'
import { randomUUID } from 'node:crypto'
import type { UploadApiResponse } from 'cloudinary'

import { prisma } from '../config/database.js'
import cloudinary from '../config/cloudinary.js'

import {
  documentSchema,
  updateDocumentSchema,
} from '../validators/documentValidator.js'

// ========================================
// UPLOAD DU FICHIER SUR CLOUDINARY
// ========================================

const uploadToCloudinary = (
  file: Express.Multer.File,
): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    const extension =
      file.originalname.split('.').pop()?.toLowerCase() || 'pdf'

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'portfolio/documents',
        resource_type: 'raw',
        public_id: `${randomUUID()}.${extension}`,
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

// ========================================
// GET /api/documents
// LISTE PUBLIQUE DES DOCUMENTS ACTIFS
// ========================================

export const getDocuments = async (
  _req: Request,
  res: Response,
) => {
  try {
    const documents = await prisma.document.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        title: true,
        type: true,
        fileUrl: true,
        fileName: true,
        createdAt: true,
      },
    })

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents,
    })
  } catch (error) {
    console.error('Erreur getDocuments:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des documents.',
    })
  }
}

// ========================================
// GET /api/documents/cv
// RÉCUPÉRER LE CV ACTIF
// ========================================

export const getCV = async (
  _req: Request,
  res: Response,
) => {
  try {
    const cv = await prisma.document.findFirst({
      where: {
        type: 'CV',
        isActive: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        title: true,
        fileUrl: true,
        fileName: true,
        createdAt: true,
      },
    })

    if (!cv) {
      return res.status(404).json({
        success: false,
        message: 'Aucun CV disponible.',
      })
    }

    return res.status(200).json({
      success: true,
      document: cv,
    })
  } catch (error) {
    console.error('Erreur getCV:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du CV.',
    })
  }
}

// ========================================
// GET /api/documents/admin
// LISTE COMPLÈTE POUR L'ADMINISTRATION
// ========================================

export const getAllDocuments = async (
  _req: Request,
  res: Response,
) => {
  try {
    const documents = await prisma.document.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents,
    })
  } catch (error) {
    console.error('Erreur getAllDocuments:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des documents.',
    })
  }
}

// ========================================
// GET /api/documents/:id
// RÉCUPÉRER UN DOCUMENT ACTIF
// ========================================

export const getDocumentById = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = req.params.id

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.',
      })
    }

    const document = await prisma.document.findFirst({
      where: {
        id,
        isActive: true,
      },
    })

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document introuvable.',
      })
    }

    return res.status(200).json({
      success: true,
      document,
    })
  } catch (error) {
    console.error('Erreur getDocumentById:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du document.',
    })
  }
}

// ========================================
// POST /api/documents
// IMPORTER UN DOCUMENT OU REMPLACER LE CV
// ========================================

export const createDocument = async (
  req: Request,
  res: Response,
) => {
  let uploadedPublicId: string | undefined

  try {
    const validation = documentSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez sélectionner un fichier.',
      })
    }

    const profile = await prisma.profile.findFirst({
      select: {
        id: true,
      },
    })

    if (!profile) {
      return res.status(409).json({
        success: false,
        message: 'Aucun profil disponible. Créez d’abord votre profil.',
      })
    }

    // Upload du nouveau fichier sur Cloudinary
    const uploadedFile = await uploadToCloudinary(req.file)
    uploadedPublicId = uploadedFile.public_id

    // Transaction : archivage de l'ancien CV
    // et création du nouveau document.
    const document = await prisma.$transaction(async (tx) => {
      if (validation.data.type === 'CV') {
        await tx.document.updateMany({
          where: {
            profileId: profile.id,
            type: 'CV',
            isActive: true,
          },
          data: {
            isActive: false,
          },
        })
      }

      return tx.document.create({
        data: {
          title: validation.data.title,
          type: validation.data.type,
          fileUrl: uploadedFile.secure_url,
          publicId: uploadedFile.public_id,
          fileName: req.file!.originalname,
          profileId: profile.id,
          isActive: true,
        },
      })
    })

    return res.status(201).json({
      success: true,
      message:
        validation.data.type === 'CV'
          ? 'Nouveau CV importé avec succès. L’ancien CV a été archivé.'
          : 'Document téléversé avec succès.',
      document,
    })
  } catch (error) {
    console.error('Erreur createDocument:', error)

    // Nettoyage Cloudinary si la transaction échoue
    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId, {
          resource_type: 'raw',
        })
      } catch (cleanupError) {
        console.error('Erreur nettoyage Cloudinary:', cleanupError)
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Erreur lors du téléversement du document.',
    })
  }
}

// ========================================
// PUT /api/documents/:id
// MODIFIER LES MÉTADONNÉES
// ========================================

export const updateDocument = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = req.params.id

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.',
      })
    }

    const validation = updateDocumentSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    const existingDocument = await prisma.document.findUnique({
      where: {
        id,
      },
    })

    if (!existingDocument) {
      return res.status(404).json({
        success: false,
        message: 'Document introuvable.',
      })
    }

    const updateData = {
      ...(validation.data.title !== undefined && {
        title: validation.data.title,
      }),
      ...(validation.data.type !== undefined && {
        type: validation.data.type,
      }),
      ...(validation.data.isActive !== undefined && {
        isActive: validation.data.isActive,
      }),
    }

    const willBeActive =
      validation.data.isActive ?? existingDocument.isActive

    const willBeCV =
      validation.data.type ?? existingDocument.type

    const document = await prisma.$transaction(async (tx) => {
      // Si ce document devient un CV actif,
      // archiver les autres CV actifs du profil.
      if (willBeActive && willBeCV === 'CV') {
        await tx.document.updateMany({
          where: {
            profileId: existingDocument.profileId,
            type: 'CV',
            isActive: true,
            id: {
              not: id,
            },
          },
          data: {
            isActive: false,
          },
        })
      }

      return tx.document.update({
        where: {
          id,
        },
        data: updateData,
      })
    })

    return res.status(200).json({
      success: true,
      message: 'Document mis à jour avec succès.',
      document,
    })
  } catch (error) {
    console.error('Erreur updateDocument:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification du document.',
    })
  }
}

// ========================================
// DELETE /api/documents/:id
// SUPPRIMER CLOUDINARY + POSTGRESQL
// ========================================

export const deleteDocument = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = req.params.id

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.',
      })
    }

    const existingDocument = await prisma.document.findUnique({
      where: {
        id,
      },
    })

    if (!existingDocument) {
      return res.status(404).json({
        success: false,
        message: 'Document introuvable.',
      })
    }

    if (existingDocument.publicId) {
      const deletion = await cloudinary.uploader.destroy(
        existingDocument.publicId,
        {
          resource_type: 'raw',
        },
      )

      if (
        deletion.result !== 'ok' &&
        deletion.result !== 'not found'
      ) {
        return res.status(502).json({
          success: false,
          message: 'Impossible de supprimer le fichier sur Cloudinary.',
        })
      }
    }

    await prisma.document.delete({
      where: {
        id,
      },
    })

    return res.status(200).json({
      success: true,
      message: 'Document supprimé avec succès.',
    })
  } catch (error) {
    console.error('Erreur deleteDocument:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du document.',
    })
  }
}
