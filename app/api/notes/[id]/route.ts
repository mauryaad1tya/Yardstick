import { prisma } from '@/lib/prisma';
import { getAuthFromRequest } from '@/lib/auth';
import { z } from 'zod';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const note = await prisma.note.findFirst({ where: { id: params.id, tenantId: auth.tenant.id } });
  if (!note) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json({ note });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { tenant } = auth;
  const existing = await prisma.note.findFirst({ where: { id: params.id, tenantId: tenant.id } });
  if (!existing) return Response.json({ error: 'Not found' }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const schema = z.object({ title: z.string().optional(), content: z.string().optional() });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });

  const note = await prisma.note.update({ where: { id: params.id }, data: parsed.data });
  return Response.json({ note });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { tenant } = auth;
  const existing = await prisma.note.findFirst({ where: { id: params.id, tenantId: tenant.id } });
  if (!existing) return Response.json({ error: 'Not found' }, { status: 404 });
  await prisma.note.delete({ where: { id: params.id } });
  return Response.json({ ok: true });
}
