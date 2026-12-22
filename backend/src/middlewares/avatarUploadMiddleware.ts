
import multer from 'multer'
import path from 'node:path'

const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp']

const allowedMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

const storage = multer.memoryStorage()

const fileFilter: multer.Options['fileFilter'] = (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase()

  if (
    !allowedExtensions.includes(extension) ||
    !allowedMimeTypes.includes(file.mimetype)
  ) {
    callback(new Error('Format non autorisé. Utilisez JPG, PNG ou WEBP.'))
    return
  }

  callback(null, true)
}

export const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
})
