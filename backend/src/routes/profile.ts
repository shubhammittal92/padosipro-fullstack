import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../prisma';
import { HttpError } from '../errors';
import { authenticate } from '../plugins/authenticate';

const profileBody = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  mobile: z.string().trim().min(1, 'Mobile is required'),
  address: z.string().trim().min(1, 'Address is required'),
  // Optional: a household customer may legitimately have no business.
  businessName: z.string().trim().min(1).optional()
});

/** Normalize assorted Indian mobile inputs to canonical "+91XXXXXXXXXX". */
function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  let local = digits;
  if (local.length === 12 && local.startsWith('91')) local = local.slice(2);
  else if (local.length === 11 && local.startsWith('0')) local = local.slice(1);

  if (!/^[6-9]\d{9}$/.test(local)) {
    throw new HttpError(400, 'Mobile must be a valid 10-digit Indian number');
  }
  return `+91${local}`;
}

export async function profileRoutes(app: FastifyInstance): Promise<void> {
  app.post('/profile', { preHandler: authenticate }, async (req, reply) => {
    const body = profileBody.parse(req.body);
    const mobile = normalizeIndianMobile(body.mobile);
    const userId = req.userId!;

    const data = {
      name: body.name,
      mobile,
      address: body.address,
      businessName: body.businessName ?? null
    };

    const profile = await prisma.profile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data
    });

    return reply.code(200).send({ profile });
  });
}
