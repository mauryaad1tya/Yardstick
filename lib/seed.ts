import { prisma } from './prisma';
// Seed with plaintext password to avoid bcrypt runtime issues; auth verifier supports plaintext fallback.

export async function ensureSeed() {
  // Create tenants if not exists
  const tenants = [
    { slug: 'acme', name: 'Acme', plan: 'FREE' as const },
    { slug: 'globex', name: 'Globex', plan: 'FREE' as const }
  ];

  for (const t of tenants) {
    let tenant = await prisma.tenant.findUnique({ where: { slug: t.slug } });
    if (!tenant) {
      tenant = await prisma.tenant.create({ data: { slug: t.slug, name: t.name, plan: t.plan as any } });
    }

    // Users to ensure for this tenant
    const users = [
      { email: `admin@${t.slug}.test`, role: 'ADMIN' as const },
      { email: `user@${t.slug}.test`, role: 'MEMBER' as const }
    ];

    for (const u of users) {
      const existing = await prisma.user.findFirst({ where: { tenantId: tenant.id, email: u.email } });
      if (!existing) {
        const passwordHash = 'password';
        await prisma.user.create({
          data: {
            email: u.email,
            role: u.role as any,
            tenantId: tenant.id,
            passwordHash
          }
        });
      }
    }
  }
}