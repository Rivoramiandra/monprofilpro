
import { Router } from 'express'

import {
  getDocuments,
  getCV,
  getAllDocuments,
  getDocumentById,
  createDocument,
  updateDocument,
  deleteDocument,
} from '../controllers/documentController.js'

import { requireAdmin } from '../middlewares/authMiddleware.js'
import { uploadDocument } from '../middlewares/documentUploadMiddleware.js'

const router = Router()

// Routes publiques
router.get('/', getDocuments)
router.get('/cv', getCV)

// Routes administrateur
router.get('/admin', requireAdmin, getAllDocuments)
router.post(
  '/',
  requireAdmin,
  uploadDocument.single('file'),
  createDocument,
)
router.put('/:id', requireAdmin, updateDocument)
router.delete('/:id', requireAdmin, deleteDocument)

// Détail public
router.get('/:id', getDocumentById)

export default router
