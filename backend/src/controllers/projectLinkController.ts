
import type { Request, Response } from 'express'
import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../config/database.js'
import { projectLinkSchema } from '../validators/projectValidator.js'

// ==========================================
// RÉCUPÉRER LES LIENS D'UN PROJET
// ==========================================

export const getProjectLinks = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const projectId = req.params.id as string

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    })

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      })
      return
    }

    const links = await prisma.projectLink.findMany({
      where: { projectId },
      orderBy: { type: 'asc' },
    })

    res.status(200).json({
      success: true,
      count: links.length,
      links,
    })
  } catch (error) {
    console.error('getProjectLinks:', error)

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des liens.',
    })
  }
}

// ==========================================
// AJOUTER UN LIEN À UN PROJET
// ==========================================

export const addProjectLink = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const projectId = req.params.id as string

    const validation = projectLinkSchema.safeParse(req.body)

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten(),
      })
      return
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    })

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      })
      return
    }

    const link = await prisma.projectLink.create({
      data: {
        ...validation.data,
        projectId,
      },
    })

    res.status(201).json({
      success: true,
      message: 'Lien ajouté au projet.',
      link,
    })
  } catch (error) {
    console.error('addProjectLink:', error)

    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout du lien.',
    })
  }
}

// ==========================================
// MODIFIER UN LIEN
// ==========================================

export const updateProjectLink = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const projectId = req.params.id as string
    const linkId = req.params.linkId as string

    const validation = projectLinkSchema.safeParse(req.body)

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten(),
      })
      return
    }

    const existingLink = await prisma.projectLink.findFirst({
      where: {
        id: linkId,
        projectId,
      },
    })

    if (!existingLink) {
      res.status(404).json({
        success: false,
        message: 'Lien introuvable pour ce projet.',
      })
      return
    }

    const link = await prisma.projectLink.update({
      where: { id: linkId },
      data: validation.data,
    })

    res.status(200).json({
      success: true,
      message: 'Lien modifié avec succès.',
      link,
    })
  } catch (error) {
    console.error('updateProjectLink:', error)

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification du lien.',
    })
  }
}

// ==========================================
// SUPPRIMER UN LIEN
// ==========================================

export const deleteProjectLink = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const projectId = req.params.id as string
    const linkId = req.params.linkId as string

    const existingLink = await prisma.projectLink.findFirst({
      where: {
        id: linkId,
        projectId,
      },
      select: { id: true },
    })

    if (!existingLink) {
      res.status(404).json({
        success: false,
        message: 'Lien introuvable pour ce projet.',
      })
      return
    }

    await prisma.projectLink.delete({
      where: { id: linkId },
    })

    res.status(200).json({
      success: true,
      message: 'Lien supprimé avec succès.',
    })
  } catch (error) {
    console.error('deleteProjectLink:', error)

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      res.status(404).json({
        success: false,
        message: 'Lien introuvable.',
      })
      return
    }

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du lien.',
    })
  }
}
