
import 'dotenv/config'
import app from './app.js'
import { prisma } from './config/database.js'

const PORT = Number(process.env.PORT) || 5000

const server = app.listen(PORT, () => {
  console.log('====================================')
  console.log('🚀 PORTFOLIO API DÉMARRÉE')
  console.log(`🌐 Port : ${PORT}`)
  console.log(`📡 Health : /api/health`)
  console.log('====================================')
})

server.on('error', (error) => {
  console.error('Erreur au démarrage du serveur :', error)
  process.exit(1)
})

let isShuttingDown = false

const shutdown = (signal: string) => {
  if (isShuttingDown) return

  isShuttingDown = true

  console.log(`Signal ${signal} reçu. Arrêt du serveur...`)

  server.close(async (error) => {
    if (error) {
      console.error('Erreur lors de la fermeture HTTP :', error)
      process.exitCode = 1
    }

    try {
      await prisma.$disconnect()
      console.log('Connexion Prisma fermée.')
    } catch (disconnectError) {
      console.error('Erreur lors de la fermeture Prisma :', disconnectError)
      process.exitCode = 1
    } finally {
      process.exit()
    }
  })
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
