import { describe, expect, it, vi } from 'vitest';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import { CreateOrganizationUseCase } from './create-organization.use-case.js';
import { ConfigureOrganizationUseCase } from './configure-organization.use-case.js';
import type { OrganizationRepositoryPort } from '@organization/domain/ports/organization.repository.port.js';
import type { OrganizationCreationPort } from '@organization/domain/ports/organization-creation.port.js';
import type {
  AuthRbacRepositoryPort,
  MemberAuthorizationRecord,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';

function validOrganizationInput() {
  return {
    id: 'organization-id',
    name: '  Acme  ',
    slug: 'ACME',
    timezone: 'Africa/Casablanca',
    defaultCurrency: 'mad',
    allowNegativeStock: false,
  };
}

describe('Organization entity validation', () => {
  it('normalizes name, slug, and currency', () => {
    const organization = Organization.create(validOrganizationInput());

    expect(organization.name).toBe('Acme');
    expect(organization.slug).toBe('acme');
    expect(organization.defaultCurrency).toBe('MAD');
  });

  it('rejects empty names and invalid slugs', () => {
    expect(() =>
      Organization.create({ ...validOrganizationInput(), name: '   ' }),
    ).toThrow(
      expect.objectContaining({
        code: 'ORG_NAME_REQUIRED',
      }),
    );
    for (const slug of ['', 'bad slug', 'two--hyphens', '-leading', 'trailing-']) {
      expect(() =>
        Organization.create({ ...validOrganizationInput(), slug }),
      ).toThrow(
        expect.objectContaining({
          code: 'ORG_SLUG_INVALID',
          details: { slug: slug.trim().toLowerCase() },
        }),
      );
    }
  });

  it('rejects invalid timezones and currencies', () => {
    expect(() =>
      Organization.create({
        ...validOrganizationInput(),
        timezone: 'Mars/Olympus_Mons',
      }),
    ).toThrow(
      expect.objectContaining({
        code: 'ORG_TIMEZONE_INVALID',
        details: { timezone: 'Mars/Olympus_Mons' },
      }),
    );

    for (const defaultCurrency of ['US', '12A', 'USDD', '']) {
      expect(() =>
        Organization.create({
          ...validOrganizationInput(),
          defaultCurrency,
        }),
      ).toThrow(
        expect.objectContaining({
          code: 'ORG_CURRENCY_INVALID',
          details: { currency: defaultCurrency.trim().toUpperCase() },
        }),
      );
    }
  });

  it('validates settings updates', () => {
    const organization = Organization.create(validOrganizationInput());

    expect(() => organization.updateSettings({ name: ' ' })).toThrow(
      expect.objectContaining({ code: 'ORG_NAME_REQUIRED' }),
    );
    expect(() =>
      organization.updateSettings({ timezone: 'Invalid/Zone' }),
    ).toThrow(expect.objectContaining({ code: 'ORG_TIMEZONE_INVALID' }));
    expect(() =>
      organization.updateSettings({ timezone: '   ' }),
    ).toThrow(expect.objectContaining({ code: 'ORG_TIMEZONE_INVALID' }));
    expect(() =>
      organization.updateSettings({ defaultCurrency: 'MAD1' }),
    ).toThrow(expect.objectContaining({ code: 'ORG_CURRENCY_INVALID' }));

    organization.updateSettings({
      name: ' New name ',
      timezone: ' UTC ',
      defaultCurrency: 'usd',
    });
    expect(organization.name).toBe('New name');
    expect(organization.timezone).toBe('UTC');
    expect(organization.defaultCurrency).toBe('USD');
  });
});

describe('CreateOrganizationUseCase validation', () => {
  function createUseCase() {
    const repository = {
      findBySlug: vi.fn(async () => null),
    } satisfies Pick<OrganizationRepositoryPort, 'findBySlug'>;
    const organizationCreation = {
      createWithInitialOwner: vi.fn(async ({ organization }) => organization),
    } satisfies OrganizationCreationPort;
    return {
      repository,
      organizationCreation,
      useCase: new CreateOrganizationUseCase(
        repository as unknown as OrganizationRepositoryPort,
        organizationCreation,
      ),
    };
  }

  it('normalizes slugs and reports slug conflicts', async () => {
    const { useCase, repository } = createUseCase();
    repository.findBySlug.mockResolvedValue({} as never);

    await expect(
      useCase.execute({
        actorUserId: 'user-id',
        name: 'Acme',
        slug: '  ACME  ',
      }),
    ).rejects.toMatchObject({
      code: 'ORG_SLUG_ALREADY_EXISTS',
      details: { slug: 'acme' },
    });
    expect(repository.findBySlug).toHaveBeenCalledWith('acme');
  });

  it('maps unique slug conflicts from persistence', async () => {
    const { useCase, organizationCreation } = createUseCase();
    organizationCreation.createWithInitialOwner.mockRejectedValue({
      code: 'P2002',
      meta: { target: ['slug'] },
    });

    await expect(
      useCase.execute({
        actorUserId: 'user-id',
        name: 'Acme',
        slug: 'Acme',
      }),
    ).rejects.toMatchObject({
      code: 'ORG_SLUG_ALREADY_EXISTS',
      details: { slug: 'acme' },
    });
  });

  it('validates creation fields through the organization entity', async () => {
    const { useCase, repository, organizationCreation } = createUseCase();
    const base = {
      actorUserId: 'user-id',
      name: 'Acme',
      slug: 'acme',
    };

    await expect(
      useCase.execute({ ...base, name: ' ' }),
    ).rejects.toMatchObject({ code: 'ORG_NAME_REQUIRED' });
    await expect(
      useCase.execute({ ...base, slug: 'bad slug' }),
    ).rejects.toMatchObject({ code: 'ORG_SLUG_INVALID' });
    await expect(
      useCase.execute({ ...base, timezone: 'Invalid/Zone' }),
    ).rejects.toMatchObject({ code: 'ORG_TIMEZONE_INVALID' });
    await expect(
      useCase.execute({ ...base, defaultCurrency: 'US' }),
    ).rejects.toMatchObject({ code: 'ORG_CURRENCY_INVALID' });
    expect(repository.findBySlug).toHaveBeenCalledWith('acme');
    expect(organizationCreation.createWithInitialOwner).not.toHaveBeenCalled();
  });
});

describe('ConfigureOrganizationUseCase validation', () => {
  function createUseCase() {
    const organization = Organization.create({
      id: 'organization-id',
      name: 'Acme',
      slug: 'acme',
      timezone: 'Africa/Casablanca',
      defaultCurrency: 'MAD',
      allowNegativeStock: false,
    });
    const repository = {
      findById: vi.fn(
        async (): Promise<Organization | null> => organization,
      ),
      update: vi.fn(async (value: Organization) => value),
    } satisfies Pick<OrganizationRepositoryPort, 'findById' | 'update'>;
    const authRepository = {
      getMemberAuthorization: vi.fn(
        async (): Promise<MemberAuthorizationRecord> => ({
          organizationId: 'organization-id',
          memberId: 'member-id',
          userId: 'user-id',
          status: 'ACTIVE',
          roles: ['ADMIN'],
          permissions: ['org.configure'],
        }),
      ),
    } satisfies Pick<AuthRbacRepositoryPort, 'getMemberAuthorization'>;
    return {
      organization,
      repository,
      authRepository,
      useCase: new ConfigureOrganizationUseCase(repository, authRepository),
    };
  }

  const base = {
    organizationId: 'organization-id',
    actorMemberId: 'member-id',
  };

  it('rejects empty update commands', async () => {
    const { useCase, repository } = createUseCase();
    await expect(useCase.execute(base)).rejects.toMatchObject({
      code: 'ORG_UPDATE_EMPTY',
    });
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('reports missing organizations with their identifier', async () => {
    const { useCase, repository } = createUseCase();
    repository.findById.mockResolvedValue(null);
    await expect(
      useCase.execute({ ...base, name: 'Updated' }),
    ).rejects.toMatchObject({ code: 'ORG_NOT_FOUND' });
  });

  it('validates settings and permission failures', async () => {
    const { useCase, repository, authRepository } = createUseCase();

    await expect(
      useCase.execute({ ...base, timezone: 'Invalid/Zone' }),
    ).rejects.toMatchObject({ code: 'ORG_TIMEZONE_INVALID' });
    await expect(
      useCase.execute({ ...base, defaultCurrency: 'US' }),
    ).rejects.toMatchObject({ code: 'ORG_CURRENCY_INVALID' });
    expect(repository.update).not.toHaveBeenCalled();

    authRepository.getMemberAuthorization.mockResolvedValue({
      organizationId: 'organization-id',
      memberId: 'member-id',
      userId: 'user-id',
      status: 'SUSPENDED',
      roles: ['ADMIN'],
      permissions: ['org.configure'],
    });
    await expect(
      useCase.execute({ ...base, name: 'Updated' }),
    ).rejects.toMatchObject({
      code: 'ORG_PERMISSION_DENIED',
      details: { permissionKey: 'org.configure' },
    });
  });
});
