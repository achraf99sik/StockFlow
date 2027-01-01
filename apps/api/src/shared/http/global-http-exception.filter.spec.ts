import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { GlobalHttpExceptionFilter } from './global-http-exception.filter.js';
import { requireOrganizationContext } from './organization-context.js';
import { InventoryInsufficientStockError } from '@inventory/domain/errors/inventory-domain.errors.js';

function createHost() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status, json }),
      getRequest: () => ({
        url: '/inventory/issues',
        method: 'POST',
        requestId: 'request-id',
        header: () => undefined,
      }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('GlobalHttpExceptionFilter', () => {
  it('forwards domain error code, message, details, and mapped status', () => {
    const filter = new GlobalHttpExceptionFilter();
    const { host, status, json } = createHost();

    filter.catch(
      new InventoryInsufficientStockError({
        productId: 'product-id',
        warehouseId: 'warehouse-id',
        requested: '-5',
        available: '2',
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'INVENTORY_INSUFFICIENT_STOCK',
        message: 'Insufficient stock for this movement.',
        details: {
          productId: 'product-id',
          warehouseId: 'warehouse-id',
          requested: '-5',
          available: '2',
        },
        requestId: 'request-id',
        path: '/inventory/issues',
      }),
    );
  });

  it('forwards structured details and body codes for HTTP exceptions', () => {
    const filter = new GlobalHttpExceptionFilter();
    const { host, status, json } = createHost();

    filter.catch(
      new BadRequestException({
        message: ['Field is invalid.'],
        details: {
          issues: [{ path: ['field'], code: 'custom', message: 'Invalid.' }],
        },
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'VALIDATION_ERROR',
        message: ['Field is invalid.'],
        details: {
          issues: [{ path: ['field'], code: 'custom', message: 'Invalid.' }],
        },
      }),
    );

    filter.catch(
      new UnauthorizedException({
        code: 'ORG_CONTEXT_REQUIRED',
        message: 'An active organization context is required',
        details: { hasMemberId: false },
      }),
      host,
    );
    expect(status).toHaveBeenLastCalledWith(401);
    expect(json).toHaveBeenLastCalledWith(
      expect.objectContaining({
        code: 'ORG_CONTEXT_REQUIRED',
        message: 'An active organization context is required',
        details: { hasMemberId: false },
      }),
    );
  });

  it('requires an organization and member context', () => {
    expect(() =>
      requireOrganizationContext({
        sub: 'user-id',
        email: 'user@example.com',
        organizationId: undefined,
        memberId: undefined,
      } as never),
    ).toThrow(UnauthorizedException);

    try {
      requireOrganizationContext({
        sub: 'user-id',
        email: 'user@example.com',
        organizationId: 'organization-id',
        memberId: undefined,
      } as never);
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getResponse()).toMatchObject({
        code: 'ORG_CONTEXT_REQUIRED',
        details: {
          hasOrganizationId: true,
          hasMemberId: false,
        },
      });
    }
  });
});
