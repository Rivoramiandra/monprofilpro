
import { Router } from 'express'

import {
  getCertifications,
  getAllCertifications,
  getCertificationById,
  createCertification,
  updateCertification,
  deleteCertification,
} from '../controllers/certificationController.js'

import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

// ==========================================
// ROUTES PUBLIQUES
// ==========================================

router.get('/', getCertifications)

// ==========================================
// ROUTES ADMINISTRATEUR
// ==========================================

router.get('/admin', requireAdmin, getAllCertifications)
router.post('/', requireAdmin, createCertification)
router.put('/:id', requireAdmin, updateCertification)
router.delete('/:id', requireAdmin, deleteCertification)

// ==========================================
// DÉTAIL PUBLIC
// ==========================================

router.get('/:id', getCertificationById)

export default router
