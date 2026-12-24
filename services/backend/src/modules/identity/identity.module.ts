import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { AppConfigService } from '../../config/app-config.service';
import { DatabaseModule } from '../../infrastructure/database/database.module';
import { TypeOrmIdentityRepository } from '../../infrastructure/database/repositories/typeorm-identity.repository';
import { TypeOrmSellerProfileRepository } from '../../infrastructure/database/repositories/typeorm-seller-profile.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { PlatformModule } from '../platform/platform.module';
import { AuditWriter } from '../platform/application/audit-writer.service';
import { ProfileProvisioningModule } from '../profile-provisioning/profile-provisioning.module';
import { PROFILE_PROVISIONER, type ProfileProvisioner } from './domain/profile-provisioner.port';
import { IdentityAdminService } from './application/identity-admin.service';
import {
  GetMeUseCase,
  LogoutUseCase,
  SetActiveRoleUseCase,
} from './application/identity.use-cases';
import { JwtVerifier } from './application/jwt-verifier.service';
import { PrincipalResolver } from './application/principal-resolver.service';
import { SessionService } from './application/session.service';
import { IDENTITY_REPOSITORY, JWKS_PROVIDER } from './domain/identity.ports';
import { SELLER_PROFILE_REPOSITORY } from '../seller/domain/seller.types';
import { RemoteJwksProvider, UnavailableJwksProvider } from './infrastructure/jwks.providers';
import { ActiveRoleGuard } from './presentation/active-role.guard';
import { AdminIdentityGuard } from './presentation/admin-identity.guard';
import { IdentityController } from './presentation/identity.controller';
import { JwtAuthGuard } from './presentation/jwt-auth.guard';
import { ObjectScopeGuard } from './presentation/object-scope.guard';
import { PermissionGuard } from './presentation/permission.guard';
import { SessionGuard } from './presentation/session.guard';

@Module({
  imports: [DatabaseModule, PlatformModule, ProfileProvisioningModule],
  controllers: [IdentityController],
  providers: [
    TypeOrmIdentityRepository,
    TypeOrmSellerProfileRepository,
    {
      provide: IDENTITY_REPOSITORY,
      useExisting: TypeOrmIdentityRepository,
    },
    { provide: SELLER_PROFILE_REPOSITORY, useExisting: TypeOrmSellerProfileRepository },
    {
      provide: JWKS_PROVIDER,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => {
        const jwksUri = config.jwksUri;
        if (!jwksUri) {
          return new UnavailableJwksProvider();
        }
        return new RemoteJwksProvider(
          jwksUri,
          config.jwksCacheTtlMs,
          config.jwksCooldownMs,
          config.jwksFetchTimeoutMs,
        );
      },
    },
    {
      provide: JwtVerifier,
      inject: [JWKS_PROVIDER, AppConfigService],
      useFactory: (jwks: RemoteJwksProvider | UnavailableJwksProvider, config: AppConfigService) =>
        new JwtVerifier(jwks, config.jwtVerification),
    },
    {
      provide: SessionService,
      inject: [IDENTITY_REPOSITORY],
      useFactory: (identity: TypeOrmIdentityRepository) => new SessionService(identity),
    },
    {
      provide: PrincipalResolver,
      inject: [IDENTITY_REPOSITORY, SessionService, TypeOrmUnitOfWork, SELLER_PROFILE_REPOSITORY],
      useFactory: (
        identity: TypeOrmIdentityRepository,
        sessions: SessionService,
        unitOfWork: TypeOrmUnitOfWork,
        sellers: TypeOrmSellerProfileRepository,
      ) => new PrincipalResolver(identity, sessions, unitOfWork, sellers),
    },
    {
      provide: GetMeUseCase,
      useFactory: () => new GetMeUseCase(),
    },
    {
      provide: LogoutUseCase,
      inject: [SessionService, AuditWriter],
      useFactory: (sessions: SessionService, audit: AuditWriter) =>
        new LogoutUseCase(sessions, audit),
    },
    {
      provide: SetActiveRoleUseCase,
      inject: [IDENTITY_REPOSITORY, SessionService],
      useFactory: (identity: TypeOrmIdentityRepository, sessions: SessionService) =>
        new SetActiveRoleUseCase(identity, sessions),
    },
    {
      provide: IdentityAdminService,
      inject: [IDENTITY_REPOSITORY, AuditWriter, TypeOrmUnitOfWork, PROFILE_PROVISIONER],
      useFactory: (
        identity: TypeOrmIdentityRepository,
        audit: AuditWriter,
        unitOfWork: TypeOrmUnitOfWork,
        profiles: ProfileProvisioner,
      ) => new IdentityAdminService(identity, audit, unitOfWork, profiles),
    },
    JwtAuthGuard,
    SessionGuard,
    AdminIdentityGuard,
    ActiveRoleGuard,
    PermissionGuard,
    ObjectScopeGuard,
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useExisting: SessionGuard },
    { provide: APP_GUARD, useExisting: AdminIdentityGuard },
    { provide: APP_GUARD, useExisting: ActiveRoleGuard },
    { provide: APP_GUARD, useExisting: PermissionGuard },
    { provide: APP_GUARD, useExisting: ObjectScopeGuard },
  ],
  exports: [IdentityAdminService, IDENTITY_REPOSITORY, JwtVerifier, JWKS_PROVIDER],
})
export class IdentityModule {}
