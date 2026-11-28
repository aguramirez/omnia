import dotenv from 'dotenv';
dotenv.config();

import { basePrisma } from '../src/lib/prisma';

async function main() {
  console.log('🌱 Inicializando datos semilla para Omnia en Neon PostgreSQL...\n');

  // 1. Crear tu Tenant principal (Tu marca personal o empresa)
  const tenantSlug = 'agustin-ramirez';
  let tenant = await basePrisma.tenant.findUnique({
    where: { slug: tenantSlug },
  });

  if (!tenant) {
    tenant = await basePrisma.tenant.create({
      data: {
        name: 'Agustin Ramirez — Marca Personal',
        slug: tenantSlug,
        plan: 'enterprise',
        active: true,
      },
    });
    console.log(`✅ Tenant creado: "${tenant.name}" (ID: ${tenant.id})`);
  } else {
    console.log(`ℹ️ Tenant ya existente: "${tenant.name}" (ID: ${tenant.id})`);
  }

  // 2. Crear tu usuario Administrador / Owner
  const email = 'agustinramirez58@gmail.com';
  let user = await basePrisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    user = await basePrisma.user.create({
      data: {
        tenantId: tenant.id,
        email,
        name: 'Agustin Ramirez',
        role: 'TENANT_OWNER', // Acceso total
        passwordHash: 'dummy_hash_for_dev_preview',
      },
    });
    console.log(`✅ Usuario creado: ${user.name} (${user.email}) con rol ${user.role}`);
  } else {
    console.log(`ℹ️ Usuario ya existente: ${user.name} (${user.email})`);
  }

  // 3. Crear Configuración Inicial del Bot de IA para tu Tenant
  let aiConfig = await basePrisma.aiBotConfig.findUnique({
    where: { tenantId: tenant.id },
  });

  if (!aiConfig) {
    aiConfig = await basePrisma.aiBotConfig.create({
      data: {
        tenantId: tenant.id,
        systemPrompt:
          'Eres el asistente oficial de Agustín Ramírez. Respondes con tono profesional, conciso y amigable. Si el usuario solicita hablar con una persona, deriva cordialmente la conversación al asesor.',
        modelProvider: 'gemini-1.5-flash',
        temperature: 0.3,
        businessHoursStart: '09:00',
        businessHoursEnd: '19:00',
        handoffKeywords: ['humano', 'asesor', 'agustin', 'operador', 'precio'],
        isActive: true,
      },
    });
    console.log(`✅ Configuración de IA creada para el bot de ${tenant.name}`);
  }

  // 4. Crear Etiquetas por Defecto para segmentación de contactos
  const tags = [
    { name: 'Lead Calificado', color: '#10b981' },
    { name: 'Vino por Reel', color: '#ec4899' },
    { name: 'Cliente VIP', color: '#8b5cf6' },
  ];

  for (const tag of tags) {
    await basePrisma.contactTag.upsert({
      where: {
        tenantId_name: {
          tenantId: tenant.id,
          name: tag.name,
        },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        name: tag.name,
        color: tag.color,
      },
    });
  }
  console.log(`✅ Etiquetas de contacto creadas (${tags.length})`);

  console.log('\n✨ ¡Configuración inicial completada con éxito!');
  console.log(`🔗 Puedes ver y administrar estos registros ejecutando: npx prisma studio`);
}

main()
  .catch((e) => {
    console.error('Error al inicializar seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await basePrisma.$disconnect();
  });
