import type { FastifyInstance } from 'fastify';
import { prisma } from '../prisma';
import { HttpError } from '../errors';
import { authenticate } from '../plugins/authenticate';

export async function meRoutes(app: FastifyInstance): Promise<void> {
  app.get('/me', { preHandler: authenticate }, async (req) => {
    const userId = req.userId!;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new HttpError(401, 'Authentication required');

    const [profile, userTasks] = await Promise.all([
      prisma.profile.findUnique({ where: { userId } }),
      prisma.userTask.findMany({ where: { userId }, select: { taskId: true }, orderBy: { taskId: 'asc' } })
    ]);

    return {
      user: { id: user.id, email: user.email, isVerified: user.isVerified },
      profile: profile ?? null,
      selectedTaskIds: userTasks.map((t) => t.taskId)
    };
  });
}
