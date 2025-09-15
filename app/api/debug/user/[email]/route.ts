import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: { email: string } }) {
  const email = decodeURIComponent(params.email);
  const user = await prisma.user.findFirst({ where: { email }, include: { tenant: true } });
  return Response.json({ found: !!user, user: user ? { email: user.email, role: user.role, tenant: user.tenant.slug } : null });
}
