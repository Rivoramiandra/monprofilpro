
import type { Request, Response } from 'express'
import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../config/database.js'
import {
  addProjectTechnologySchema,
  updateProjectTechnologiesSchema,
} from '../validators/projectTechnologyValidator.js'

// GET /api/projects/:id/technologies
export const getProjectTechnologies = async (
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

    const technologies = await prisma.projectTechnology.findMany({
      where: { projectId },
      include: {
        skill: {
          include: {
            category: true,
          },
        },
      },
      orderBy: {
        skill: {
          name: 'asc',
        },
      },
    })

    res.status(200).json({
      success: true,
      count: technologies.length,
      technologies,
    })
  } catch (error) {
    console.error('getProjectTechnologies:', error)
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des technologies.',
    })
  }
}

// POST /api/projects/:id/technologies
export const addProjectTechnology = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const projectId = req.params.id as string
    const validation = addProjectTechnologySchema.safeParse(req.body)

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten(),
      })
      return
    }

    const { skillId } = validation.data

    const [project, skill] = await Promise.all([
      prisma.project.findUnique({
        where: { id: projectId },
        select: { id: true },
      }),
      prisma.skill.findUnique({
        where: { id: skillId },
        select: { id: true },
      }),
    ])

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      })
      return
    }

    if (!skill) {
      res.status(404).json({
        success: false,
        message: 'Compétence introuvable.',
      })
      return
    }

    const technology = await prisma.projectTechnology.create({
      data: {
        projectId,
        skillId,
      },
      include: {
        skill: {
          include: {
            category: true,
          },
        },
      },
    })

    res.status(201).json({
      success: true,
      message: 'Technologie ajoutée au projet.',
      technology,
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      res.status(409).json({
        success: false,
        message: 'Cette technologie est déjà associée au projet.',
      })
      return
    }

    console.error('addProjectTechnology:', error)
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout de la technologie.',
    })
  }
}

// PUT /api/projects/:id/technologies
export const updateProjectTechnologies = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const projectId = req.params.id as string
    const validation = updateProjectTechnologiesSchema.safeParse(req.body)

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten(),
      })
      return
    }

    const { skillIds } = validation.data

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

    const existingSkills = await prisma.skill.findMany({
      where: {
        id: { in: skillIds },
      },
      select: { id: true },
    })

    const existingSkillIds = new Set(existingSkills.map(skill => skill.id))
    const invalidSkillIds = skillIds.filter(id => !existingSkillIds.has(id))

    if (invalidSkillIds.length > 0) {
      res.status(404).json({
        success: false,
        message: 'Certaines compétences sont introuvables.',
        invalidSkillIds,
      })
      return
    }

    const technologies = await prisma.$transaction(async tx => {
      await tx.projectTechnology.deleteMany({
        where: { projectId },
      })

      if (skillIds.length > 0) {
        await tx.projectTechnology.createMany({
          data: skillIds.map(skillId => ({
            projectId,
            skillId,
          })),
        })
      }

      return tx.projectTechnology.findMany({
        where: { projectId },
        include: {
          skill: {
            include: {
              category: true,
            },
          },
        },
        orderBy: {
          skill: {
            name: 'asc',
          },
        },
      })
    })

    res.status(200).json({
      success: true,
      message: 'Technologies du projet mises à jour.',
      count: technologies.length,
      technologies,
    })
  } catch (error) {
    console.error('updateProjectTechnologies:', error)
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des technologies.',
    })
  }
}

// DELETE /api/projects/:id/technologies/:skillId
export const deleteProjectTechnology = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const projectId = req.params.id as string
    const skillId = req.params.skillId as string

    const relation = await prisma.projectTechnology.findUnique({
      where: {
        projectId_skillId: {
          projectId,
          skillId,
        },
      },
    })

    if (!relation) {
      res.status(404).json({
        success: false,
        message: 'Association projet-compétence introuvable.',
      })
      return
    }

    await prisma.projectTechnology.delete({
      where: {
        projectId_skillId: {
          projectId,
          skillId,
        },
      },
    })

    res.status(200).json({
      success: true,
      message: 'Technologie retirée du projet.',
    })
  } catch (error) {
    console.error('deleteProjectTechnology:', error)
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la technologie.',
    })
  }
}
