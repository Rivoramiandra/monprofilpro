
import type { Request, Response } from 'express'
import path from 'node:path'

import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../config/database.js'
import cloudinary from '../config/cloudinary.js'
import { projectMediaSchema } from '../validators/projectValidator.js'

type UploadedFile = Express.Multer.File
type ResourceType = 'image' | 'video'

type UploadedMedia = {
  url: string
  publicId: string
  resourceType: ResourceType
  duration: number | null
}

const MAX_MEDIA_PER_PROJECT = 20

class MediaLimitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MediaLimitError'
  }
}

const getResourceType = (file: UploadedFile): ResourceType => {
  const extension = path.extname(file.originalname).toLowerCase()

  return ['.mp4', '.webm', '.mov'].includes(extension)
    ? 'video'
    : 'image'
}

const getSafeFileName = (originalName: string): string => {
  return originalName
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    ?.trim() ?? ''
}

const uploadToCloudinary = async (
  file: UploadedFile,
): Promise<UploadedMedia> => {
  const resourceType = getResourceType(file)

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'portfolio/projects',
        resource_type: resourceType,
        unique_filename: true,
        use_filename: false,
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Échec de l’upload Cloudinary.'))
          return
        }

        if (!result.secure_url || !result.public_id) {
          reject(new Error('Réponse Cloudinary incomplète.'))
          return
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType,
          duration:
            resourceType === 'video' && result.duration > 0
              ? Math.round(result.duration)
              : null,
        })
      },
    )

    stream.end(file.buffer)
  })
}

const cleanupCloudinary = async (
  uploadedFiles: UploadedMedia[],
): Promise<void> => {
  const results = await Promise.allSettled(
    uploadedFiles.map(file =>
      cloudinary.uploader.destroy(file.publicId, {
        resource_type: file.resourceType,
      }),
    ),
  )

  results.forEach((result, index) => {
    const file = uploadedFiles[index]

    if (!file) {
      return
    }

    if (result.status === 'rejected') {
      console.error(
        `Échec du nettoyage Cloudinary pour ${file.publicId}:`,
        result.reason,
      )
      return
    }

    if (
      result.value.result !== 'ok' &&
      result.value.result !== 'not found'
    ) {
      console.error(
        `Nettoyage Cloudinary non confirmé pour ${file.publicId}:`,
        result.value,
      )
    }
  })
}


// ==========================================
// AJOUTER DES MÉDIAS À UN PROJET
// ==========================================

export const uploadProjectMedias = async (
  req: Request,
  res: Response,
) => {
  const rawId = req.params.id
  const projectId = Array.isArray(rawId) ? rawId[0] : rawId

  const files = req.files as UploadedFile[] | undefined

  if (!projectId) {
    return res.status(400).json({
      success: false,
      message: 'Identifiant du projet invalide.',
    })
  }

  if (!files?.length) {
    return res.status(400).json({
      success: false,
      message: 'Veuillez sélectionner au moins un fichier.',
    })
  }

  if (files.length > 5) {
    return res.status(400).json({
      success: false,
      message: 'Vous ne pouvez envoyer que 5 fichiers maximum par requête.',
    })
  }

  const uploadedFiles: UploadedMedia[] = []

  try {
    // 1. Vérifier le projet
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    })

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      })
    }

    // 2. Vérifier la limite actuelle
    const existingMediaCount = await prisma.projectMedia.count({
      where: { projectId },
    })

    if (existingMediaCount + files.length > MAX_MEDIA_PER_PROJECT) {
      return res.status(409).json({
        success: false,
        message: `Un projet ne peut pas contenir plus de ${MAX_MEDIA_PER_PROJECT} médias.`,
        remaining: Math.max(0, MAX_MEDIA_PER_PROJECT - existingMediaCount),
      })
    }

    // 3. Valider les métadonnées connues avant Cloudinary
    for (const file of files) {
      const fileName = getSafeFileName(file.originalname)

      const validation = projectMediaSchema
        .pick({
          title: true,
          altText: true,
        })
        .safeParse({
          title: fileName || null,
          altText: fileName || null,
        })

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Le nom d’un fichier dépasse la longueur autorisée.',
          errors: validation.error.flatten().fieldErrors,
        })
      }
    }

    // 4. Envoyer les fichiers vers Cloudinary
    const mediaData: Prisma.ProjectMediaCreateManyInput[] = []

    for (const [index, file] of files.entries()) {
      const uploaded = await uploadToCloudinary(file)

      uploadedFiles.push(uploaded)

      const fileName = getSafeFileName(file.originalname)

      const validation = projectMediaSchema.safeParse({
        type: uploaded.resourceType === 'video' ? 'VIDEO' : 'IMAGE',
        provider: 'UPLOAD',
        title: fileName || null,
        url: uploaded.url,
        publicId: uploaded.publicId,
        thumbnailUrl:
          uploaded.resourceType === 'image' ? uploaded.url : null,
        altText: fileName || null,
        duration: uploaded.duration,
        sortOrder: existingMediaCount + index + 1,
        isFeatured: existingMediaCount === 0 && index === 0,
      })

      if (!validation.success) {
        console.error(
          'Validation média :',
          validation.error.flatten(),
        )

        throw new Error('Les informations du média sont invalides.')
      }

      mediaData.push({
        ...validation.data,
        projectId,
      })
    }

    // 5. Enregistrement transactionnel avec contrôle concurrent
    const createdMedias = await prisma.$transaction(
      async transaction => {
        const currentCount = await transaction.projectMedia.count({
          where: { projectId },
        })

        if (currentCount + mediaData.length > MAX_MEDIA_PER_PROJECT) {
          throw new MediaLimitError(
            `La limite de ${MAX_MEDIA_PER_PROJECT} médias par projet est atteinte.`,
          )
        }

        const results = []

        for (const [index, data] of mediaData.entries()) {
          const media = await transaction.projectMedia.create({
            data: {
              ...data,
              sortOrder: currentCount + index + 1,
              isFeatured: currentCount === 0 && index === 0,
            },
          })

          results.push(media)
        }

        return results
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    )

    return res.status(201).json({
      success: true,
      message: 'Médias ajoutés avec succès.',
      count: createdMedias.length,
      media: createdMedias,
    })
  } catch (error) {
    // 6. Nettoyer Cloudinary si PostgreSQL échoue
    await cleanupCloudinary(uploadedFiles)

    if (error instanceof MediaLimitError) {
      return res.status(409).json({
        success: false,
        message: error.message,
      })
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Un autre ajout de médias est en cours sur ce projet. Réessayez.',
      })
    }

    console.error('Erreur uploadProjectMedias :', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout des médias.',
    })
  }
}

// ==========================================
// SUPPRIMER UN MÉDIA
// ==========================================

export const deleteProjectMedia = async (
  req: Request,
  res: Response,
) => {
  const rawProjectId = req.params.id
  const rawMediaId = req.params.mediaId

  const projectId = Array.isArray(rawProjectId)
    ? rawProjectId[0]
    : rawProjectId

  const mediaId = Array.isArray(rawMediaId)
    ? rawMediaId[0]
    : rawMediaId

  if (!projectId || !mediaId) {
    return res.status(400).json({
      success: false,
      message: 'Identifiants invalides.',
    })
  }

  try {
    const media = await prisma.projectMedia.findFirst({
      where: {
        id: mediaId,
        projectId,
      },
    })

    if (!media) {
      return res.status(404).json({
        success: false,
        message: 'Média introuvable.',
      })
    }

    // Supprimer Cloudinary avant la référence PostgreSQL.
    // Si Cloudinary échoue, conserver la référence en base.
    if (media.publicId) {
      const resourceType: ResourceType =
        media.type === 'VIDEO' ? 'video' : 'image'

      const result = await cloudinary.uploader.destroy(
        media.publicId,
        { resource_type: resourceType },
      )

      if (
        result.result !== 'ok' &&
        result.result !== 'not found'
      ) {
        throw new Error('La suppression Cloudinary n’a pas été confirmée.')
      }
    }

    await prisma.projectMedia.delete({
      where: { id: mediaId },
    })

    return res.status(200).json({
      success: true,
      message: 'Média supprimé avec succès.',
    })
  } catch (error) {
    console.error('Erreur deleteProjectMedia :', error)

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      return res.status(404).json({
        success: false,
        message: 'Média introuvable.',
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du média.',
    })
  }
}

export const restoreProjectMedias = async (
  req: Request,
  res: Response,
) => {
  const rawId = req.params.id
  const projectId = Array.isArray(rawId) ? rawId[0] : rawId

  if (!projectId) {
    return res.status(400).json({
      success: false,
      message: 'Identifiant du projet invalide.',
    })
  }

  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    })

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      })
    }

    const validation = projectMediaSchema
      .array()
      .min(1)
      .max(20)
      .safeParse(req.body.medias)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données des médias invalides.',
        errors: validation.error.flatten(),
      })
    }

    const medias = validation.data

    // Vérifier que les références correspondent à des médias Cloudinary.
    for (const media of medias) {
      const hostname = new URL(media.url).hostname

      if (
        hostname !== 'res.cloudinary.com' ||
        media.provider !== 'UPLOAD' ||
        !media.publicId?.startsWith('portfolio/projects/')
      ) {
        return res.status(400).json({
          success: false,
          message: 'Une référence média Cloudinary est invalide.',
        })
      }
    }

    const publicIds = medias.map(media => media.publicId!)

    if (new Set(publicIds).size !== publicIds.length) {
      return res.status(409).json({
        success: false,
        message: 'Des médias sont présents plusieurs fois dans la demande.',
      })
    }

    const createdMedias = await prisma.$transaction(
      async transaction => {
        const existingCount = await transaction.projectMedia.count({
          where: { projectId },
        })

        if (existingCount + medias.length > MAX_MEDIA_PER_PROJECT) {
          throw new MediaLimitError(
            `La limite de ${MAX_MEDIA_PER_PROJECT} médias par projet est dépassée.`,
          )
        }

        const existingReferences = await transaction.projectMedia.findMany({
          where: {
            projectId,
            publicId: { in: publicIds },
          },
          select: { publicId: true },
        })

        if (existingReferences.length > 0) {
          throw new Error('DUPLICATE_MEDIA')
        }

        const results = []

        for (const media of medias) {
          results.push(
            await transaction.projectMedia.create({
              data: {
                ...media,
                projectId,
              },
            }),
          )
        }

        return results
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    )

    return res.status(201).json({
      success: true,
      message: 'Médias restaurés avec succès.',
      count: createdMedias.length,
      media: createdMedias,
    })
  } catch (error) {
    if (error instanceof MediaLimitError) {
      return res.status(409).json({
        success: false,
        message: error.message,
      })
    }

    if (error instanceof Error && error.message === 'DUPLICATE_MEDIA') {
      return res.status(409).json({
        success: false,
        message: 'Certains médias sont déjà associés à ce projet.',
      })
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Conflit lors de la restauration. Réessayez.',
      })
    }

    console.error('Erreur restoreProjectMedias :', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la restauration des médias.',
    })
  }
}
