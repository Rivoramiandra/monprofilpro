
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'

import { login, getMe } from '../controllers/authController.js'
import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
  },
})

router.post('/login', loginLimiter, login)
router.get('/me', requireAdmin, getMe)

export default router
