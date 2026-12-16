import 'dotenv/config';
import { DataSource } from 'typeorm';
import { rutasDeTypeorm } from './data-source.util';

/**
 * DataSource compartido para CLI de TypeORM (`migration:*`) y sincronización
 * controlada de esquema en despliegues (`db:prepare` / `db:prepare:dist`).
 */
const rutas = rutasDeTypeorm(__filename.endsWith('.js'));
const databaseUrl = process.env.DATABASE_URL;

export const AppDataSource = new DataSource(
  databaseUrl
    ? {
        type: 'postgres',
        url: databaseUrl,
        ssl: { rejectUnauthorized: false },
        ...rutas,
        migrationsTableName: 'migrations',
        synchronize: false,
      }
    : {
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: parseInt(process.env.DB_PORT ?? '5436', 10),
        username: process.env.DB_USERNAME ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'local',
        database: process.env.DB_NAME ?? 'carpinteria_local',
        ...rutas,
        migrationsTableName: 'migrations',
        synchronize: false,
      },
);
