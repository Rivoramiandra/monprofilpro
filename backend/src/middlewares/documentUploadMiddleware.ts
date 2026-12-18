
import multer from 'multer'
import path from 'node:path'

const allowedExtensions = ['.pdf', '.doc', '.docx']

const allowedMimeTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream',
]

const storage = multer.memoryStorage()

const fileFilter: multer.Options['fileFilter'] = (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase()

  const validExtension = allowedExtensions.includes(extension)
  const validMimeType = allowedMimeTypes.includes(file.mimetype)

  if (!validExtension || !validMimeType) {
    callback(new Error('Format non autorisé. Utilisez PDF, DOC ou DOCX.'))
    return
  }

  callback(null, true)
}

export const uploadDocument = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1,
  },
})
