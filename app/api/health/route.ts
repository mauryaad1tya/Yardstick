import { ensureSeed } from '../../../../lib/seed';

export async function GET() {
  try {
    await ensureSeed();
  } catch {}
  return Response.json({ status: 'ok' });
}
