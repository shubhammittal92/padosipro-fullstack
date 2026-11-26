import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../prisma';
import { HttpError } from '../errors';
import { authenticate } from '../plugins/authenticate';

const selectBody = z.object({
  taskIds: z.array(z.number().int().positive()).max(100)
});

export async function taskRoutes(app: FastifyInstance): Promise<void> {
  // Public catalogue, grouped by category.
  app.get('/tasks', async () => {
    const tasks = await prisma.task.findMany({ orderBy: [{ category: 'asc' }, { id: 'asc' }] });
    const byCategory = new Map<string, { id: number; name: string; description: string }[]>();
    for (const t of tasks) {
      const list = byCategory.get(t.category) ?? [];
      list.push({ id: t.id, name: t.name, description: t.description });
      byCategory.set(t.category, list);
    }
    return Array.from(byCategory, ([category, items]) => ({ category, tasks: items }));
  });

  app.post('/tasks/select', { preHandler: authenticate }, async (req, reply) => {
    const { taskIds } = selectBody.parse(req.body);
    const userId = req.userId!;
    const unique = [...new Set(taskIds)];

    if (unique.length > 0) {
      const found = await prisma.task.findMany({
        where: { id: { in: unique } },
        select: { id: true }
      });
      if (found.length !== unique.length) {
        throw new HttpError(400, 'One or more selected tasks do not exist');
      }
    }

    // Replace the whole selection atomically.
    await prisma.$transaction([
      prisma.userTask.deleteMany({ where: { userId } }),
      ...unique.map((taskId) => prisma.userTask.create({ data: { userId, taskId } }))
    ]);

    return reply.code(200).send({ selectedTaskIds: unique });
  });

  app.get('/tasks/selected', { preHandler: authenticate }, async (req) => {
    const userId = req.userId!;
    const userTasks = await prisma.userTask.findMany({
      where: { userId },
      include: { task: true },
      orderBy: { taskId: 'asc' }
    });

    return {
      selectedTaskIds: userTasks.map((t) => t.taskId),
      tasks: userTasks.map((t) => ({
        id: t.task.id,
        name: t.task.name,
        category: t.task.category,
        description: t.task.description
      }))
    };
  });
}
