import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const basePrisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = basePrisma;

/**
 * Creates a scoped Prisma client that enforces tenant isolation.
 * Automatically injects tenantId into query filters and create operations.
 */
export function getScopedPrisma(tenantId: string) {
  return basePrisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          // Models that contain tenantId
          const tenantModels = [
            'Contact',
            'ContactTag',
            'Conversation',
            'FlowDefinition',
            'BroadcastCampaign',
            'AiBotConfig',
            'KnowledgeDocument',
            'UsageDailyMetric',
            'ChannelIntegration',
          ];

          if (tenantModels.includes(model)) {
            const anyArgs = args as any;
            if (operation === 'findMany' || operation === 'findFirst' || operation === 'count') {
              anyArgs.where = { ...anyArgs.where, tenantId };
            } else if (operation === 'create') {
              anyArgs.data = { ...anyArgs.data, tenantId };
            } else if (operation === 'update' || operation === 'delete') {
              anyArgs.where = { ...anyArgs.where, tenantId };
            }
          }

          return query(args);
        },
      },
    },
  });
}

export default basePrisma;
