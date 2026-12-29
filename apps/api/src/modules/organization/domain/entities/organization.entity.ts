import { OrganizationNameRequiredError } from '@organization/domain/errors/organization-domain.errors.js';

export interface OrganizationProps {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  defaultCurrency: string;
  allowNegativeStock: boolean;
  nextChangeSequence: bigint;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export class Organization {
  private constructor(private readonly props: OrganizationProps) {}

  static create(
    input: Omit<
      OrganizationProps,
      'nextChangeSequence' | 'createdAt' | 'updatedAt' | 'deletedAt'
    > & {
      nextChangeSequence?: bigint;
    },
  ): Organization {
    const now = new Date();
    return new Organization({
      ...input,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      timezone: input.timezone.trim(),
      defaultCurrency: input.defaultCurrency.trim().toUpperCase(),
      nextChangeSequence: input.nextChangeSequence ?? 0n,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
  }

  static rehydrate(props: OrganizationProps): Organization {
    return new Organization({ ...props });
  }

  get id(): string {
    return this.props.id;
  }
  get name(): string {
    return this.props.name;
  }
  get slug(): string {
    return this.props.slug;
  }
  get timezone(): string {
    return this.props.timezone;
  }
  get defaultCurrency(): string {
    return this.props.defaultCurrency;
  }
  get allowNegativeStock(): boolean {
    return this.props.allowNegativeStock;
  }
  get nextChangeSequence(): bigint {
    return this.props.nextChangeSequence;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }
  get deletedAt(): Date | null {
    return this.props.deletedAt;
  }

  // fallow-ignore-next-line unused-class-member -- called by ConfigureOrganizationUseCase
  updateSettings(input: {
    name?: string;
    timezone?: string;
    defaultCurrency?: string;
    allowNegativeStock?: boolean;
  }): void {
    if (input.name !== undefined) {
      const name = input.name.trim();
      if (!name) throw new OrganizationNameRequiredError();
      this.props.name = name;
    }
    if (input.timezone !== undefined) {
      this.props.timezone = input.timezone.trim();
    }
    if (input.defaultCurrency !== undefined) {
      this.props.defaultCurrency = input.defaultCurrency.trim().toUpperCase();
    }
    if (input.allowNegativeStock !== undefined) {
      this.props.allowNegativeStock = input.allowNegativeStock;
    }
    this.props.updatedAt = new Date();
  }

  // fallow-ignore-next-line unused-class-member -- called by DeactivateOrganizationUseCase
  deactivate(): void {
    if (this.props.deletedAt !== null) return;
    const now = new Date();
    this.props.deletedAt = now;
    this.props.updatedAt = now;
  }
}
