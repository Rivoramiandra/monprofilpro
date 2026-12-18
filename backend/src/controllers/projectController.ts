
import type { Request, Response } from 'express'
import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../config/database.js'
import { projectSchema } from '../validators/projectValidator.js'

// ==========================================
// LISTE PUBLIQUE DES PROJETS
// ==========================================

export const getProjects = async (_req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      where: {
        status: 'PUBLISHED',
      },
      include: {
        technologies: {
          include: {
            skill: true,
          },
        },
        media: {
          orderBy: {
            sortOrder: 'asc',
          },
        },
        links: true,
      },
      orderBy: [
        { featured: 'desc' },
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    })

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    })
  } catch (error) {
    console.error('Erreur getProjects :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des projets.',
    })
  }
}

// ==========================================
// DÉTAIL PUBLIC D'UN PROJET
// ==========================================

export const getProjectBySlug = async (req: Request, res: Response) => {
  try {
    const rawSlug = req.params.slug
    const slug = Array.isArray(rawSlug) ? rawSlug[0] : rawSlug

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: 'Slug invalide.',
      })
    }

    const project = await prisma.project.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
      },
      include: {
        technologies: {
          include: {
            skill: true,
          },
        },
        media: {
          orderBy: {
            sortOrder: 'asc',
          },
        },
        links: true,
      },
    })

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      })
    }

    return res.status(200).json({
      success: true,
      project,
    })
  } catch (error) {
    console.error('Erreur getProjectBySlug :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du projet.',
    })
  }
}

// ==========================================
// LISTE ADMIN DE TOUS LES PROJETS
// ==========================================

export const getAllProjects = async (_req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        technologies: {
          include: {
            skill: true,
          },
        },
        media: {
          orderBy: {
            sortOrder: 'asc',
          },
        },
        links: true,
      },
      orderBy: [
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    })

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    })
  } catch (error) {
    console.error('Erreur getAllProjects :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des projets.',
    })
  }
}

// ==========================================
// CRÉER UN PROJET
// ==========================================

export const createProject = async (req: Request, res: Response) => {
  try {
    const validation = projectSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten(),
      })
    }

    const data = validation.data

    const project = await prisma.project.create({
      data: {
        ...data,
        publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
      },
      include: {
        technologies: {
          include: {
            skill: true,
          },
        },
        media: true,
        links: true,
      },
    })

    return res.status(201).json({
      success: true,
      message: 'Projet créé avec succès.',
      project,
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Un projet avec ce slug existe déjà.',
      })
    }

    console.error('Erreur createProject :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du projet.',
    })
  }
}

// ==========================================
// MODIFIER UN PROJET
// ==========================================

export const updateProject = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.',
      })
    }

    const validation = projectSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten(),
      })
    }

    const data = validation.data

    const existingProject = await prisma.project.findUnique({
      where: { id },
    })

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      })
    }

    const project = await prisma.project.update({
      where: { id },
      data: {
        ...data,
        publishedAt:
          data.status === 'PUBLISHED'
            ? existingProject.publishedAt ?? new Date()
            : null,
      },
      include: {
        technologies: {
          include: {
            skill: true,
          },
        },
        media: true,
        links: true,
      },
    })

    return res.status(200).json({
      success: true,
      message: 'Projet modifié avec succès.',
      project,
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Ce slug est déjà utilisé par un autre projet.',
      })
    }

    console.error('Erreur updateProject :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification du projet.',
    })
  }
}

// ==========================================
// SUPPRIMER UN PROJET
// ==========================================

export const deleteProject = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id
    const id = Array.isArray(rawId) ? rawId[0] : rawId

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.',
      })
    }

    const existingProject = await prisma.project.findUnique({
      where: { id },
    })

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      })
    }

    await prisma.project.delete({
      where: { id },
    })

    return res.status(200).json({
      success: true,
      message: 'Projet supprimé avec succès.',
    })
  } catch (error) {
    console.error('Erreur deleteProject :', error)
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du projet.',
    })
  }
}
