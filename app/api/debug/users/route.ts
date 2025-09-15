import { prisma } from '../../../../../lib/prisma';

export async function GET() {
  const users = await prisma.user.findMany({ include: { tenant: true } });
  return Response.json({
    users: users.map(u => ({
      email: u.email,
      role: u.role,
      tenant: u.tenant.slug,
      hashLen: u.passwordHash.length
    }))
  });
}
