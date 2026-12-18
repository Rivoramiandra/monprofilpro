
import multer from 'multer'
import path from 'node:path'
import { fileTypeFromBuffer } from 'file-type'
import type { Request, Response, NextFunction } from 'express'

// Extensions autorisées
const allowedExtensions = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.mp4',
  '.webm',
  '.mov',
]

// Correspondance extension / véritable type MIME
const allowedTypes: Record<string, string[]> = {
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
  '.gif': ['image/gif'],
  '.mp4': ['video/mp4'],
  '.webm': ['video/webm'],
  '.mov': ['video/quicktime'],
}

// Erreur personnalisée de validation
export class UploadValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UploadValidationError'
  }
}

// Stockage temporaire en mémoire
const storage = multer.memoryStorage()

// Vérification de l'extension
const fileFilter: multer.Options['fileFilter'] = (
  _req,
  file,
  callback,
) => {
  const extension = path.extname(file.originalname).toLowerCase()

  // Logs temporaires de diagnostic
  console.log('[UPLOAD] Nom reçu :', file.originalname)
  console.log('[UPLOAD] Extension détectée :', extension)

  if (!allowedExtensions.includes(extension)) {
    callback(
      new UploadValidationError(
        'Extension de fichier non autorisée.',
      ),
    )
    return
  }

  callback(null, true)
}

// Configuration Multer
export const uploadProjectMedia = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 30 * 1024 * 1024,
    files: 5,
  },
})

// Vérification du véritable type du fichier
export const validateProjectMedia = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const files = req.files as Express.Multer.File[] | undefined

    if (!files?.length) {
      return next()
    }

    // Limite totale : 150 Mo
    const totalSize = files.reduce(
      (total, file) => total + file.size,
      0,
    )

    if (totalSize > 150 * 1024 * 1024) {
      return res.status(413).json({
        success: false,
        message: 'La taille totale des fichiers dépasse 150 Mo.',
      })
    }

    for (const file of files) {
      const extension = path.extname(file.originalname).toLowerCase()

      // Détection du véritable type à partir du contenu binaire
      const detected = await fileTypeFromBuffer(file.buffer)

      console.log('[UPLOAD] Type MIME détecté :', detected?.mime ?? 'inconnu')

      if (
        !detected ||
        !allowedTypes[extension]?.includes(detected.mime)
      ) {
        return res.status(400).json({
          success: false,
          message: `Le contenu du fichier "${file.originalname}" ne correspond pas à son extension.`,
        })
      }
    }

    return next()
  } catch (error) {
    return next(error)
  }
}
