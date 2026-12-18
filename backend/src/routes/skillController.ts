
import { Router } from 'express'
import {
  getSkills,
  getAllSkills,
  createSkill,
  updateSkill,
  deleteSkill,
} from '../controllers/skillController.js'
import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

router.get('/', getSkills)
router.get('/admin', requireAdmin, getAllSkills)
router.post('/', requireAdmin, createSkill)
router.put('/:id', requireAdmin, updateSkill)
router.delete('/:id', requireAdmin, deleteSkill)

export default router
