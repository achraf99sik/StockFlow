import {
  OrganizationCurrencyInvalidError,
  OrganizationNameRequiredError,
  OrganizationSlugInvalidError,
  OrganizationTimezoneInvalidError,
} from '@organization/domain/errors/organization-domain.errors.js';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

function validateTimezone(timezone: string): string {
  if (!isValidTimeZone(timezone)) {
    throw new OrganizationTimezoneInvalidError(timezone);
  }
  return timezone;
}

function validateCurrency(currency: string): string {
  if (!CURRENCY_PATTERN.test(currency)) {
    throw new OrganizationCurrencyInvalidError(currency);
  }
  return currency;
}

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
      'id' | 'nextChangeSequence' | 'createdAt' | 'updatedAt' | 'deletedAt'
    > & {
      id?: string;
      nextChangeSequence?: bigint;
    },
  ): Organization {
    const now = new Date();
    const name = input.name.trim();
    if (!name) throw new OrganizationNameRequiredError();
    const slug = input.slug.trim().toLowerCase();
    if (!SLUG_PATTERN.test(slug)) throw new OrganizationSlugInvalidError(slug);
    const timezone = validateTimezone(input.timezone.trim());
    const defaultCurrency = validateCurrency(
      input.defaultCurrency.trim().toUpperCase(),
    );
    return new Organization({
      ...input,
      id: input.id ?? '',
      name,
      slug,
      timezone,
      defaultCurrency,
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
      const timezone = input.timezone.trim();
      if (!timezone) throw new OrganizationTimezoneInvalidError(timezone);
      this.props.timezone = validateTimezone(timezone);
    }
    if (input.defaultCurrency !== undefined) {
      const currency = input.defaultCurrency.trim().toUpperCase();
      this.props.defaultCurrency = validateCurrency(currency);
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
