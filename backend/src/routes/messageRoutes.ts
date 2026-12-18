
import { Router } from 'express'

import {
  createMessage,
  getAllMessages,
  getMessageById,
  updateMessageStatus,
  deleteMessage,
} from '../controllers/messageController.js'

import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

// Route publique
router.post('/', createMessage)

// Routes administrateur
router.get('/admin', requireAdmin, getAllMessages)
router.get('/:id', requireAdmin, getMessageById)
router.patch('/:id/status', requireAdmin, updateMessageStatus)
router.delete('/:id', requireAdmin, deleteMessage)

export default router
