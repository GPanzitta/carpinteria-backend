/**
 * Rutas donde TypeORM busca entidades y migraciones según se ejecute sobre
 * TypeScript (`ts-node`) o compilado JavaScript (`node dist/...`).
 */
export function rutasDeTypeorm(compilado: boolean): { entities: string[]; migrations: string[] } {
  return compilado
    ? { entities: ['dist/**/*.entity.js'], migrations: ['dist/migrations/*.js'] }
    : { entities: ['src/**/*.entity.ts'], migrations: ['src/migrations/*.ts'] };
}
