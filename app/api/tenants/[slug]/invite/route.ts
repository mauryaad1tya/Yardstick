import { prisma } from '../../../../../../lib/prisma';
import { getAuthFromRequest, hashPassword } from '../../../../../../lib/auth';
import { z } from 'zod';

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { user, tenant } = auth;
  if (user.role !== 'ADMIN') return Response.json({ error: 'Forbidden' }, { status: 403 });
  if (tenant.slug !== params.slug) return Response.json({ error: 'Tenant mismatch' }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const schema = z.object({
    email: z.string().email(),
    role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER')
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });

  const existing = await prisma.user.findFirst({ where: { tenantId: tenant.id, email: parsed.data.email } });
  if (existing) return Response.json({ error: 'User already exists' }, { status: 409 });

  const passwordHash = await hashPassword('password');
  const created = await prisma.user.create({
    data: { email: parsed.data.email, role: parsed.data.role as any, tenantId: tenant.id, passwordHash }
  });

  return Response.json({ user: { id: created.id, email: created.email, role: created.role } }, { status: 201 });
}
