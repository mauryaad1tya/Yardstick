import { prisma } from '@/lib/prisma';
import { verifyPassword, signJwt } from '@/lib/auth';
import { ensureSeed } from '@/lib/seed';
import { z } from 'zod';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    console.log('[login] start');
    // Ensure required tenants and users exist
    await ensureSeed();
    console.log('[login] seed ok');

    const body = await req.json();
    console.log('[login] body parsed');
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
      tenant: z.string().optional()
    });
    const { email, password, tenant } = schema.parse(body);
    console.log('[login] validated', { email, hasTenant: !!tenant });

    const user = tenant
      ? await prisma.user.findFirst({ where: { email, tenant: { is: { slug: tenant } } }, include: { tenant: true } })
      : await prisma.user.findFirst({ where: { email }, include: { tenant: true } });
    console.log('[login] user found?', !!user);
    if (!user) return Response.json({ error: 'Invalid credentials' }, { status: 401 });

    const ok = await verifyPassword(password, user.passwordHash);
    console.log('[login] password ok?', ok);
    if (!ok) return Response.json({ error: 'Invalid credentials' }, { status: 401 });

    const token = signJwt({
      sub: user.id,
      email: user.email,
      role: user.role as any,
      tenantId: user.tenantId,
      tenantSlug: user.tenant.slug
    });
    console.log('[login] token issued');

    return Response.json({
      token,
      user: {
        email: user.email,
        role: user.role,
        tenant: { slug: user.tenant.slug, plan: user.tenant.plan }
      }
    });
  } catch (e: any) {
    if (e?.issues) {
      return Response.json({ error: 'Invalid request', details: e.issues }, { status: 400 });
    }
    // Log and expose message during development to speed up debugging
    console.error('Login error:', e);
    return Response.json({ error: 'Server error', message: e?.message || String(e) }, { status: 500 });
  }
}
