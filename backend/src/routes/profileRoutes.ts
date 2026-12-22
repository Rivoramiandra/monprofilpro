
import { Router } from 'express'

import {
  getProfile,
  updateProfile,
  uploadProfileAvatar,
} from '../controllers/profileController.js'

import { requireAdmin } from '../middlewares/authMiddleware.js'
import { uploadAvatar } from '../middlewares/avatarUploadMiddleware.js'

const router = Router()

router.get('/', getProfile)
router.put('/', requireAdmin, updateProfile)

router.post(
  '/avatar',
  requireAdmin,
  uploadAvatar.single('file'),
  uploadProfileAvatar,
)

export default router
