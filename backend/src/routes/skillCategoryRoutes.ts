
import { Router } from 'express'
import {
  getSkillCategories,
  getAllSkillCategories,
  createSkillCategory,
  updateSkillCategory,
  deleteSkillCategory,
} from '../controllers/skillCategoryController.js'
import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

router.get('/', getSkillCategories)
router.get('/admin', requireAdmin, getAllSkillCategories)
router.post('/', requireAdmin, createSkillCategory)
router.put('/:id', requireAdmin, updateSkillCategory)
router.delete('/:id', requireAdmin, deleteSkillCategory)

export default router
