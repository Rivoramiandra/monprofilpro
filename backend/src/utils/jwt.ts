
import jwt, { type SignOptions } from 'jsonwebtoken'
import type { StringValue } from 'ms'

export interface AdminTokenPayload {
  adminId: string
  role: 'ADMIN'
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET absent ou trop court.')
  }

  return secret
}

const getJwtExpiration = (): StringValue => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d'

  if (!/^\d+[smhd]$/.test(expiresIn)) {
    throw new Error(
      'JWT_EXPIRES_IN invalide. Utilisez par exemple 15m, 1h ou 1d.',
    )
  }

  return expiresIn as StringValue
}

export const generateToken = (
  payload: AdminTokenPayload,
): string => {
  const options: SignOptions = {
    expiresIn: getJwtExpiration(),
    algorithm: 'HS256',
  }

  return jwt.sign(payload, getJwtSecret(), options)
}

export const verifyToken = (token: string): AdminTokenPayload => {
  const decoded = jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
  })

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.adminId !== 'string' ||
    !decoded.adminId.trim() ||
    decoded.role !== 'ADMIN'
  ) {
    throw new Error('Payload JWT invalide.')
  }

  return {
    adminId: decoded.adminId,
    role: 'ADMIN',
  }
}
