import { Router } from 'express'

import {
  getLanguages,
  getAllLanguages,
  getLanguageById,
  createLanguage,
  updateLanguage,
  deleteLanguage,
} from '../controllers/languageController.js'

import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

// Routes publiques
router.get('/', getLanguages)

// Routes administrateur
router.get('/admin', requireAdmin, getAllLanguages)
router.post('/', requireAdmin, createLanguage)
router.put('/:id', requireAdmin, updateLanguage)
router.delete('/:id', requireAdmin, deleteLanguage)

// Détail public
router.get('/:id', getLanguageById)

export default router