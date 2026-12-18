
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'

import { checkHealth } from './controllers/healthController.js'

import authRoutes from './routes/authRoutes.js'
import profileRoutes from './routes/profileRoutes.js'
import experienceRoutes from './routes/experienceRoutes.js'
import educationRoutes from './routes/educationRoutes.js'
import skillCategoryRoutes from './routes/skillCategoryRoutes.js'
import skillRoutes from './routes/skillController.js'
import projectRoutes from './routes/projectRoutes.js'
import certificationRoutes from './routes/certificationRoutes.js'
import languageRoutes from './routes/languageRoutes.js'
import documentRoutes from './routes/documentRoutes.js'
import messageRoutes from './routes/messageRoutes.js'

import { errorMiddleware } from './middlewares/errorMiddleware.js'

const app = express()

// Configuration proxy Render
app.set('trust proxy', 1)

// Sécurité HTTP
app.use(helmet())

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}))

// Parsing des requêtes
app.use(express.json({ limit: '2mb' }))

app.use(express.urlencoded({
  extended: true,
  limit: '100kb',
  parameterLimit: 1000,
}))

// Limitation globale
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
}))

// Health check
app.get('/api/health', checkHealth)

// Routes API
app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/experiences', experienceRoutes)
app.use('/api/educations', educationRoutes)
app.use('/api/skill-categories', skillCategoryRoutes)
app.use('/api/skills', skillRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/certifications', certificationRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/languages', languageRoutes)
app.use('/api/messages', messageRoutes)

// Gestion globale des erreurs
app.use(errorMiddleware)

export default app
