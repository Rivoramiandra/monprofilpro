
import { Router } from 'express'

import {
  getProjects,
  getProjectBySlug,
  getAllProjects,
  createProject,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js'

import {
  getProjectTechnologies,
  addProjectTechnology,
  updateProjectTechnologies,
  deleteProjectTechnology,
} from '../controllers/projectTechnologyController.js'

import {
  getProjectLinks,
  addProjectLink,
  updateProjectLink,
  deleteProjectLink,
} from '../controllers/projectLinkController.js'

import {
  uploadProjectMedias,
  deleteProjectMedia,
  restoreProjectMedias,
} from '../controllers/projectMediaController.js'

import {
  uploadProjectMedia,
  validateProjectMedia,
} from '../middlewares/uploadMiddleware.js'

import { requireAdmin } from '../middlewares/authMiddleware.js'

const router = Router()

// ==========================================
// ROUTES PUBLIQUES
// ==========================================

router.get('/', getProjects)
router.get('/slug/:slug', getProjectBySlug)

// ==========================================
// ROUTES ADMINISTRATEUR - PROJETS
// ==========================================

router.get('/admin', requireAdmin, getAllProjects)

router.post('/', requireAdmin, createProject)

router.put('/:id', requireAdmin, updateProject)

router.delete('/:id', requireAdmin, deleteProject)

// ==========================================
// RESTAURATION DES MÉDIAS CLOUDINARY
// ==========================================

router.post(
  '/:id/media/restore',
  requireAdmin,
  restoreProjectMedias,
)

// ==========================================
// GESTION DES TECHNOLOGIES
// ==========================================

router.get(
  '/:id/technologies',
  requireAdmin,
  getProjectTechnologies,
)

router.post(
  '/:id/technologies',
  requireAdmin,
  addProjectTechnology,
)

router.put(
  '/:id/technologies',
  requireAdmin,
  updateProjectTechnologies,
)

router.delete(
  '/:id/technologies/:skillId',
  requireAdmin,
  deleteProjectTechnology,
)

// ==========================================
// GESTION DES MÉDIAS
// ==========================================

router.post(
  '/:id/media',
  requireAdmin,
  uploadProjectMedia.array('files', 5),
  validateProjectMedia,
  uploadProjectMedias,
)

router.delete(
  '/:id/media/:mediaId',
  requireAdmin,
  deleteProjectMedia,
)

// ==========================================
// GESTION DES LIENS
// ==========================================

router.get(
  '/:id/links',
  requireAdmin,
  getProjectLinks,
)

router.post(
  '/:id/links',
  requireAdmin,
  addProjectLink,
)

router.put(
  '/:id/links/:linkId',
  requireAdmin,
  updateProjectLink,
)

router.delete(
  '/:id/links/:linkId',
  requireAdmin,
  deleteProjectLink,
)

export default router
