
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { input, password } from '@inquirer/prompts'
import { prisma } from '../config/database.js'

async function createAdmin() {
  try {
    console.log('\n=== CRÉATION DU PREMIER ADMINISTRATEUR ===\n')

    const name = await input({
      message: 'Nom de l’administrateur :',
      validate: (value) =>
        value.trim().length >= 2 || 'Le nom doit contenir au moins 2 caractères',
    })

    const email = await input({
      message: 'Adresse email :',
      validate: (value) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ||
        'Adresse email invalide',
    })

    const normalizedEmail = email.trim().toLowerCase()

    const existingAdmin = await prisma.admin.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingAdmin) {
      console.log('\nUn administrateur utilise déjà cette adresse email.')
      return
    }

    const adminCount = await prisma.admin.count()

    if (adminCount > 0) {
      console.log('\nUn administrateur existe déjà.')
      console.log('Création supplémentaire désactivée par ce script.')
      return
    }

    const adminPassword = await password({
      message: 'Mot de passe (minimum 12 caractères) :',
      mask: '*',
      validate: (value) =>
        value.length >= 12 || 'Le mot de passe doit contenir au moins 12 caractères',
    })

    const confirmation = await password({
      message: 'Confirme le mot de passe :',
      mask: '*',
      validate: (value) =>
        value === adminPassword || 'Les mots de passe ne correspondent pas',
    })

    if (confirmation !== adminPassword) {
      console.log('\nLes mots de passe ne correspondent pas.')
      return
    }

    const passwordHash = await bcrypt.hash(adminPassword, 12)

    const admin = await prisma.admin.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'ADMIN',
        isActive: true,
      },
    })

    console.log('\nAdministrateur créé avec succès !')
    console.log(`Nom : ${admin.name}`)
    console.log(`Email : ${admin.email}`)
    console.log('Mot de passe : enregistré de manière sécurisée.')
  } catch (error) {
    console.error('\nErreur pendant la création :', error)
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

createAdmin()
