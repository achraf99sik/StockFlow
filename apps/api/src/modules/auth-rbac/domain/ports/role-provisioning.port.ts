export const ROLE_PROVISIONING_PORT = Symbol('ROLE_PROVISIONING_PORT');

/**
 * Opaque transaction handle passed from an active persistence transaction.
 * Domain/application ports stay decoupled from Prisma client types.
 */
export type TransactionContext = unknown;

export interface ProvisionedOrganizationRoles {
  ownerRoleId: string;
}

export interface RoleProvisioningPort {
  provisionForOrganization(
    tx: TransactionContext,
    organizationId: string,
  ): Promise<ProvisionedOrganizationRoles>;
}