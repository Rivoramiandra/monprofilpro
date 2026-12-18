
import type { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../config/database.js'
import { generateToken } from '../utils/jwt.js'
import { loginSchema } from '../validators/authValidator.js'

export const login = async (req: Request, res: Response) => {
  try {
    const validation = loginSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides',
        errors: validation.error.flatten().fieldErrors,
      })
    }

    const { email, password } = validation.data

    const admin = await prisma.admin.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
    })

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect',
      })
    }

    const passwordIsValid = await bcrypt.compare(
      password,
      admin.passwordHash,
    )

    if (!passwordIsValid) {
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect',
      })
    }
    const token = generateToken({
  adminId: admin.id,
  role: 'ADMIN',
})

try {
  await prisma.admin.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  })
} catch (error) {
  console.error('Erreur mise à jour lastLoginAt:', error)
}
    return res.status(200).json({
      success: true,
      message: 'Connexion réussie',
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    })
  } catch (error) {
    console.error('Erreur login :', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
    })
  }
}

export const getMe = async (req: Request, res: Response) => {
  try {
    const adminId = req.admin?.adminId

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: 'Authentification requise',
      })
    }

    const admin = await prisma.admin.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    })

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Compte administrateur indisponible',
      })
    }

    return res.status(200).json({
      success: true,
      admin,
    })
  } catch (error) {
    console.error('Erreur getMe :', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
    })
  }
}
