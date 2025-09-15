import { prisma } from '@/lib/prisma';
import { getAuthFromRequest } from '@/lib/auth';
import { z } from 'zod';

export async function GET(req: Request) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { tenant } = auth;
  const notes = await prisma.note.findMany({
    where: { tenantId: tenant.id },
    orderBy: { createdAt: 'desc' }
  });
  return Response.json({ notes });
}

export async function POST(req: Request) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { user, tenant } = auth;
  const body = await req.json().catch(() => ({}));
  const schema = z.object({
    title: z.string().min(1),
    content: z.string().optional()
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });
  }

  if (tenant.plan === 'FREE') {
    const count = await prisma.note.count({ where: { tenantId: tenant.id } });
    if (count >= 3) {
      return Response.json({ error: 'Note limit reached for Free plan', limitReached: true }, { status: 403 });
    }
  }

  const note = await prisma.note.create({
    data: {
      title: parsed.data.title,
      content: parsed.data.content,
      tenantId: tenant.id,
      userId: user.id
    }
  });
  return Response.json({ note }, { status: 201 });
}
