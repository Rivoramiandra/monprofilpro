import { Router } from 'express'

import {
  getExperiences,
  getAllExperiences,
  createExperience,
  updateExperience,
  deleteExperience,
} from '../controllers/experienceController.js'

import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

router.get('/', getExperiences)
router.get('/admin', requireAdmin, getAllExperiences)
router.post('/', requireAdmin, createExperience)
router.put('/:id', requireAdmin, updateExperience)
router.delete('/:id', requireAdmin, deleteExperience)

export default router