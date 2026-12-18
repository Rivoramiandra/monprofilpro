
import type { Request, Response, NextFunction } from 'express'
import { verifyToken } from '../utils/jwt.js'
import { prisma } from '../config/database.js'

export const requireAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authorization = req.headers.authorization

  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Authentification requise.',
    })
    return
  }

  try {
    const token = authorization.slice(7).trim()

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Token manquant.',
      })
      return
    }

    const payload = verifyToken(token)

    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
    })

    if (!admin || admin.role !== 'ADMIN') {
      res.status(401).json({
        success: false,
        message: 'Accès non autorisé.',
      })
      return
    }

    req.admin = payload
    next()
  } catch {
    res.status(401).json({
      success: false,
      message: 'Session invalide ou expirée.',
    })
  }
}
