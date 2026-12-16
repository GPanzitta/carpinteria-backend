import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TenantThrottlerGuard } from './common/tenant-throttler.guard';
import { TenantInterceptor } from './tenant/tenant.interceptor';
import { TenantSubscriber } from './tenant/tenant.subscriber';
import { ActividadModule } from './common/actividad/actividad.module';
import { AuthModule } from './auth/auth.module';
import { RolesModule } from './roles/roles.module';
import { CompaniesModule } from './companies/companies.module';
import { CustomersModule } from './customers/customers.module';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { CashRegisterModule } from './cash-register/cash-register.module';
import { PaymentMethodsModule } from './payment-methods/payment-methods.module';
import { WalletsModule } from './wallets/wallets.module';
import { MensajesModule } from './mensajes/mensajes.module';
import { AuditModule } from './audit/audit.module';
import { EventsModule } from './events/events.module';
import { SaludModule } from './salud/salud.module';
import { ModenaModule } from './modena/modena.module';
import { PanolModule } from './panol/panol.module';
import { OptimizadorModule } from './optimizador/optimizador.module';
import { ObrasModule } from './obras/obras.module';
import { CarpinteriaPdfModule } from './carpinteria-pdf/carpinteria-pdf.module';
import { PortalObraModule } from './portal-obra/portal-obra.module';
import { OperacionesModule } from './operaciones/operaciones.module';
import { PostventaModule } from './postventa/postventa.module';
import { FacturacionModule } from './facturacion/facturacion.module';
import { SolicitudesServicioModule } from './solicitudes-servicio/solicitudes-servicio.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ...(process.env.TAREAS_PROGRAMADAS === 'apagadas' ? [] : [ScheduleModule.forRoot()]),
    ActividadModule,
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 30 },
      { name: 'medium', ttl: 60000, limit: 300 },
    ]),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isProd = config.get<string>('STAGE') === 'prod';
        const databaseUrl = config.get<string>('DATABASE_URL');
        return {
          type: 'postgres',
          ...(databaseUrl
            ? { url: databaseUrl, ssl: { rejectUnauthorized: false } }
            : {
                host: config.get<string>('DB_HOST') || 'localhost',
                port: Number(config.get<string>('DB_PORT') || 5436),
                username: config.get<string>('DB_USERNAME') || 'postgres',
                password: config.get<string>('DB_PASSWORD') || 'local',
                database: config.get<string>('DB_NAME') || 'carpinteria_local',
              }),
          autoLoadEntities: true,
          synchronize: !isProd,
        };
      },
    }),
    AuthModule,
    RolesModule,
    CompaniesModule,
    CustomersModule,
    ProveedoresModule,
    CashRegisterModule,
    PaymentMethodsModule,
    WalletsModule,
    MensajesModule,
    AuditModule,
    EventsModule,
    SaludModule,
    ModenaModule,
    PanolModule,
    OptimizadorModule,
    ObrasModule,
    CarpinteriaPdfModule,
    PortalObraModule,
    OperacionesModule,
    PostventaModule,
    FacturacionModule,
    SolicitudesServicioModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    TenantSubscriber,
    { provide: APP_INTERCEPTOR, useClass: TenantInterceptor },
    { provide: APP_GUARD, useClass: TenantThrottlerGuard },
  ],
})
export class AppModule {}
