import { prisma } from '../../../../lib/prisma';
import { ensureSeed } from '../../../../lib/seed';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const steps: any[] = [];
  try {
    steps.push('start');
    await ensureSeed();
    steps.push('seeded');
    const body = await req.json();
    steps.push({ body });
    const { email, tenant } = body || {};
    const user = tenant
      ? await prisma.user.findFirst({ where: { email, tenant: { is: { slug: tenant } } }, include: { tenant: true } })
      : await prisma.user.findFirst({ where: { email }, include: { tenant: true } });
    steps.push({ userFound: !!user, userTenant: user?.tenant.slug });
    return Response.json({ ok: true, steps, user: user ? { email: user.email, tenant: user.tenant.slug, hashLen: user.passwordHash.length } : null });
  } catch (e: any) {
    return Response.json({ ok: false, steps, error: e?.message, stack: e?.stack }, { status: 500 });
  }
}
