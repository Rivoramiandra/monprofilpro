
import type { Request, Response, NextFunction } from 'express'
import multer from 'multer'
import { ZodError } from 'zod'
import { Prisma } from '../generated/prisma/client.js'
import { UploadValidationError } from './uploadMiddleware.js'

export const errorMiddleware = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  console.error('Erreur API :', error)

  // Erreurs personnalisées de validation des uploads
  if (error instanceof UploadValidationError) {
    return res.status(400).json({
      success: false,
      message: error.message,
    })
  }

  // Erreurs Multer
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        message: 'Le fichier dépasse la taille maximale autorisée.',
      })
    }

    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Nombre de fichiers dépassé.',
      })
    }

    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Champ de fichier inattendu.',
      })
    }

    return res.status(400).json({
      success: false,
      message: 'Erreur lors du traitement des fichiers.',
    })
  }

  // Erreurs Zod
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides.',
      errors: error.flatten().fieldErrors,
    })
  }

  // Erreurs Prisma
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Cette donnée existe déjà.',
      })
    }

    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Ressource introuvable.',
      })
    }

    if (error.code === 'P2003') {
      return res.status(409).json({
        success: false,
        message: 'Cette opération est impossible à cause de données liées.',
      })
    }
  }

  // Erreurs de validation JSON / Express
  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    return res.status(400).json({
      success: false,
      message: 'Format JSON invalide.',
    })
  }

  // Erreur HTTP avec statut explicite
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
  ) {
    return res.status(error.status).json({
      success: false,
      message: 'Requête invalide.',
    })
  }

  // Erreur générique
  return res.status(500).json({
    success: false,
    message: 'Erreur interne du serveur.',
  })
}
