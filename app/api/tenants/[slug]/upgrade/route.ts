import { prisma } from '@/lib/prisma';
import { getAuthFromRequest } from '@/lib/auth';

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { user, tenant } = auth;
  if (user.role !== 'ADMIN') return Response.json({ error: 'Forbidden' }, { status: 403 });
  if (tenant.slug !== params.slug) return Response.json({ error: 'Tenant mismatch' }, { status: 403 });

  const updated = await prisma.tenant.update({ where: { id: tenant.id }, data: { plan: 'PRO' } });
  return Response.json({ ok: true, plan: updated.plan });
}
