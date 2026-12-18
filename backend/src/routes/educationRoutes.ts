
import { Router } from 'express'
import {
  getEducations,
  getAllEducations,
  createEducation,
  updateEducation,
  deleteEducation,
} from '../controllers/educationController.js'
import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

router.get('/', getEducations)
router.get('/admin', requireAdmin, getAllEducations)
router.post('/', requireAdmin, createEducation)
router.put('/:id', requireAdmin, updateEducation)
router.delete('/:id', requireAdmin, deleteEducation)

export default router
