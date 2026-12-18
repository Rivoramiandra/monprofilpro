import type { Request, Response } from 'express'
import { prisma } from '../config/database.js'

export const checkHealth = async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    res.status(200).json({
      success: true,
      message: 'Portfolio API opérationnelle',
      database: 'connected',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Erreur de connexion à PostgreSQL :', error)

    res.status(500).json({
      success: false,
      message: 'Erreur de connexion à la base de données',
      database: 'disconnected',
    })
  }
}