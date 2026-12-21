import { Test, TestingModule } from '@nestjs/testing';
import { OrganizationController } from './organization.controller.js';
import { CreateOrganizationUseCase } from '@organization/application/use-cases/create-organization.use-case.js';
import { ListOrganizationsUseCase } from '@organization/application/use-cases/list-organizations.use-case.js';
import { ConfigureOrganizationUseCase } from '@organization/application/use-cases/configure-organization.use-case.js';
import { SwitchOrganizationUseCase } from '@organization/application/use-cases/switch-organization.use-case.js';
import { DeactivateOrganizationUseCase } from '@organization/application/use-cases/deactivate-organization.use-case.js';

describe('OrganizationController', () => {
  let controller: OrganizationController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrganizationController],
      providers: [
        {
          provide: CreateOrganizationUseCase,
          useValue: { execute: vi.fn() },
        },
        {
          provide: ListOrganizationsUseCase,
          useValue: { execute: vi.fn() },
        },
        {
          provide: ConfigureOrganizationUseCase,
          useValue: { execute: vi.fn() },
        },
        {
          provide: SwitchOrganizationUseCase,
          useValue: { execute: vi.fn() },
        },
        {
          provide: DeactivateOrganizationUseCase,
          useValue: { execute: vi.fn() },
        },
      ],
    }).compile();

    controller = module.get<OrganizationController>(OrganizationController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
