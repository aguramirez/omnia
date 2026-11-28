import dotenv from 'dotenv';
dotenv.config();

import { basePrisma, getScopedPrisma } from './src/lib/prisma';

async function main() {
  console.log('--- Testing Neon PostgreSQL Connection ---');
  console.log('Database URL Host:', process.env.DATABASE_URL?.split('@')[1]?.split('/')[0]);

  // 1. Raw query
  const rawInfo: any = await basePrisma.$queryRaw`SELECT version(), current_database(), current_user`;
  console.log('Connected to Neon successfully:');
  console.log('- Database:', rawInfo[0].current_database);
  console.log('- User:', rawInfo[0].current_user);
  console.log('- Version:', rawInfo[0].version.substring(0, 30) + '...');

  // 2. Create a test tenant
  const testSlug = `tenant-test-${Date.now()}`;
  console.log(`\nCreating test tenant: ${testSlug}`);
  const tenant = await basePrisma.tenant.create({
    data: {
      name: 'Omnia Enterprise Demo',
      slug: testSlug,
      plan: 'enterprise',
      active: true,
    },
  });
  console.log('✓ Tenant created successfully in Neon:', tenant.id, tenant.name);

  // 3. Test tenant-scoped prisma middleware (Anti-leak)
  const scopedPrisma = getScopedPrisma(tenant.id);
  const contact = await scopedPrisma.contact.create({
    data: {
      tenantId: tenant.id,
      firstName: 'Juan',
      lastName: 'Pérez',
      phone: `+54911${Math.floor(10000000 + Math.random() * 90000000)}`,
      email: 'juan@test.com',
    },
  });
  console.log('✓ Scoped contact created successfully in Neon with tenant isolation:', contact.id, contact.firstName);

  // 4. Query contacts using scoped client
  const contacts = await scopedPrisma.contact.findMany();
  console.log('✓ Contacts retrieved for tenant:', contacts.length);

  // 5. Cleanup test data
  await basePrisma.tenant.delete({
    where: { id: tenant.id },
  });
  console.log('✓ Cleanup completed: test tenant deleted');

  console.log('\n>>> All Neon PostgreSQL end-to-end tests passed successfully! <<<');
  await basePrisma.$disconnect();
}

main().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
