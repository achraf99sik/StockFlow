import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthController } from './health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { CacheModule } from '@shared/cache/cache.module.js';
import { OrganizationModule } from './modules/organization/organization.module.js';
import { AuthRbacModule } from './modules/auth-rbac/auth-rbac.module.js';
import { RequestIdMiddleware } from '@shared/http/request-id.middleware.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { CountingModule } from './modules/counting/counting.module.js';
import { SyncModule } from './modules/sync/sync.module.js';
import { ReportingAuditModule } from './modules/reporting-audit/reporting-audit.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        '../../.env',
        '.env',
      ],
    }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'api',
    }),
    PrismaModule,
    CacheModule,
    OrganizationModule,
    AuthRbacModule,
    CatalogModule,
    InventoryModule,
    CountingModule,
    SyncModule,
    ReportingAuditModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('{*path}');
  }
}
