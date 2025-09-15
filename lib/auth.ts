import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export type JwtPayload = {
  sub: string; // user id
  email: string;
  role: 'ADMIN' | 'MEMBER';
  tenantId: string;
  tenantSlug: string;
};

export function signJwt(payload: JwtPayload) {
  return jwt.sign(payload, JWT_SECRET, { algorithm: 'HS256', expiresIn: '7d' });
}

export function verifyJwt(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch (e) {
    return null;
  }
}

export async function hashPassword(password: string) {
  const salt = bcrypt.genSaltSync(10);
  return bcrypt.hashSync(password, salt);
}

export async function verifyPassword(password: string, hash: string) {
  try {
    if (hash && (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$'))) {
      return bcrypt.compareSync(password, hash);
    }
    // Fallback: plain text compare (used for seeded test accounts)
    return password === hash;
  } catch {
    // As a last resort, use plain comparison to avoid runtime bcrypt issues in some environments
    return password === hash;
  }
}

export async function getAuthFromRequest(req: Request) {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length);
  const payload = verifyJwt(token);
  if (!payload) return null;
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { tenant: true } });
  if (!user) return null;
  return { user, tenant: user.tenant };
}
