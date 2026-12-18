
import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'
import {
  createMessageSchema,
  updateMessageStatusSchema,
} from '../validators/messageValidator.js'

const MESSAGE_STATUSES = [
  'NEW',
  'READ',
  'REPLIED',
  'ARCHIVED',
] as const

// POST /api/messages
// Réception publique d'un message
export const createMessage = async (req: Request, res: Response) => {
  try {
    const validation = createMessageSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides.',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    const message = await prisma.message.create({
      data: validation.data,
      select: {
        id: true,
        name: true,
        email: true,
        subject: true,
        content: true,
        status: true,
        createdAt: true,
      },
    })

    return res.status(201).json({
      success: true,
      message: 'Votre message a été envoyé avec succès.',
      data: message,
    })
  } catch (error) {
    console.error('createMessage:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de l’envoi du message.',
    })
  }
}

// GET /api/messages/admin
// Liste paginée des messages (administrateur)
export const getAllMessages = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10))
    const skip = (page - 1) * limit

    const requestedStatus =
      typeof req.query.status === 'string' ? req.query.status : undefined

    if (
      requestedStatus &&
      !MESSAGE_STATUSES.includes(
        requestedStatus as (typeof MESSAGE_STATUSES)[number],
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Statut de message invalide.',
      })
    }

    const where = requestedStatus
      ? { status: requestedStatus as (typeof MESSAGE_STATUSES)[number] }
      : {}

    const [messages, total, unread] = await Promise.all([
      prisma.message.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.message.count({ where }),
      prisma.message.count({ where: { status: 'NEW' } }),
    ])

    return res.status(200).json({
      success: true,
      data: messages,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      unread,
    })
  } catch (error) {
    console.error('getAllMessages:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des messages.',
    })
  }
}

// GET /api/messages/:id
// Consultation d'un message (administrateur)
export const getMessageById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.',
      })
    }

    const existingMessage = await prisma.message.findUnique({
      where: { id },
    })

    if (!existingMessage) {
      return res.status(404).json({
        success: false,
        message: 'Message introuvable.',
      })
    }

    const message =
      existingMessage.status === 'NEW'
        ? await prisma.message.update({
            where: { id },
            data: {
              status: 'READ',
              readAt: new Date(),
            },
          })
        : existingMessage

    return res.status(200).json({
      success: true,
      data: message,
    })
  } catch (error) {
    console.error('getMessageById:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du message.',
    })
  }
}

// PATCH /api/messages/:id/status
// Modification du statut (administrateur)
export const updateMessageStatus = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = req.params.id

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.',
      })
    }

    const validation = updateMessageStatusSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Statut invalide.',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    const existingMessage = await prisma.message.findUnique({
      where: { id },
    })

    if (!existingMessage) {
      return res.status(404).json({
        success: false,
        message: 'Message introuvable.',
      })
    }

    const status = validation.data.status
    const now = new Date()

    const message = await prisma.message.update({
      where: { id },
      data: {
        status,
        ...(status === 'READ' && !existingMessage.readAt
          ? { readAt: now }
          : {}),
        ...(status === 'REPLIED'
          ? {
              readAt: existingMessage.readAt ?? now,
              repliedAt: now,
            }
          : {}),
      },
    })

    return res.status(200).json({
      success: true,
      message: 'Statut du message mis à jour.',
      data: message,
    })
  } catch (error) {
    console.error('updateMessageStatus:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification du statut.',
    })
  }
}

// DELETE /api/messages/:id
// Suppression (administrateur)
export const deleteMessage = async (req: Request, res: Response) => {
  try {
    const id = req.params.id

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.',
      })
    }

    const existingMessage = await prisma.message.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existingMessage) {
      return res.status(404).json({
        success: false,
        message: 'Message introuvable.',
      })
    }

    await prisma.message.delete({
      where: { id },
    })

    return res.status(200).json({
      success: true,
      message: 'Message supprimé avec succès.',
    })
  } catch (error) {
    console.error('deleteMessage:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du message.',
    })
  }
}
