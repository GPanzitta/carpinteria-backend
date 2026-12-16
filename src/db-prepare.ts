import 'dotenv/config';
import { AppDataSource } from './data-source';

/**
 * Inicializa o actualiza el esquema PostgreSQL (Neon/Render) antes de arrancar
 * la aplicación cuando `STAGE=prod` mantiene `synchronize: false` en runtime.
 */
export async function prepararEsquemaDb() {
  if (process.env.STAGE === 'prod' && !process.env.DATABASE_URL) {
    console.warn('[db-prepare] STAGE=prod sin DATABASE_URL: se omite sincronización.');
    return;
  }
  await AppDataSource.initialize();
  try {
    await AppDataSource.synchronize(false);
    console.log('[db-prepare] Esquema PostgreSQL sincronizado correctamente.');
  } finally {
    await AppDataSource.destroy();
  }
}

if (require.main === module) {
  prepararEsquemaDb().catch((err) => {
    console.error('[db-prepare] Error sincronizando esquema:', err);
    process.exit(1);
  });
}
