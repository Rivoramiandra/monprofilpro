
import { Router } from 'express'
import { getProfile, updateProfile } from '../controllers/profileController.js'
import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

// Route publique
router.get('/', getProfile)

// Route protégée par JWT
router.put('/', requireAdmin, updateProfile)

export default router
