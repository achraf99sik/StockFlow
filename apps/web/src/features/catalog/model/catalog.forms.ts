import {
  ProductUnitSchema,
  type InferSchema,
} from '@stockflow/contracts';
import { z } from 'zod';
import type {
  CreateCategoryBody,
  CreateProductBody,
  CreateWarehouseBody,
  UpdateCategoryBody,
  UpdateProductBody,
  UpdateWarehouseBody,
} from '../api/catalog.queries.js';

export type ProductFormUnit = InferSchema<typeof ProductUnitSchema>;

export const PRODUCT_UNIT_OPTIONS: ReadonlyArray<{
  value: ProductFormUnit;
  label: string;
}> = [
  { value: 'PIECE', label: 'Piece' },
  { value: 'KILOGRAM', label: 'Kilogram' },
  { value: 'GRAM', label: 'Gram' },
  { value: 'LITER', label: 'Liter' },
  { value: 'MILLILITER', label: 'Milliliter' },
  { value: 'METER', label: 'Meter' },
  { value: 'CENTIMETER', label: 'Centimeter' },
  { value: 'BOX', label: 'Box' },
  { value: 'PACK', label: 'Pack' },
  { value: 'PAIR', label: 'Pair' },
  { value: 'DOZEN', label: 'Dozen' },
];

export function productUnitLabel(unit: ProductFormUnit): string {
  return (
    PRODUCT_UNIT_OPTIONS.find((option) => option.value === unit)?.label ??
    unit
  );
}

export function formatFieldError(error: unknown): string {
  if (typeof error === 'string') return error;
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return 'Invalid value';
}

const nonNegativeNumberOrEmpty = (label: string) =>
  z
    .string()
    .refine(
      (value) =>
        value.trim() === '' ||
        (Number.isFinite(Number(value)) && Number(value) >= 0),
      `${label} must be a non-negative number.`,
    );

export const CategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Category name is required.')
    .max(200, 'Category name must be 200 characters or fewer.'),
  description: z
    .string()
    .max(2000, 'Description must be 2,000 characters or fewer.'),
});
export type CategoryFormValues = z.infer<typeof CategoryFormSchema>;

export const WarehouseFormSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Warehouse code is required.')
    .max(100, 'Warehouse code must be 100 characters or fewer.'),
  name: z
    .string()
    .trim()
    .min(1, 'Warehouse name is required.')
    .max(200, 'Warehouse name must be 200 characters or fewer.'),
  description: z
    .string()
    .max(2000, 'Description must be 2,000 characters or fewer.'),
});
export type WarehouseFormValues = z.infer<typeof WarehouseFormSchema>;

export const BarcodeFormSchema = z.object({
  barcode: z
    .string()
    .trim()
    .min(1, 'Barcode is required.')
    .max(255, 'Barcode must be 255 characters or fewer.'),
});
export type BarcodeFormValues = z.infer<typeof BarcodeFormSchema>;

export const ProductFormSchema = z.object({
  categoryId: z.string(),
  sku: z
    .string()
    .trim()
    .min(1, 'SKU is required.')
    .max(100, 'SKU must be 100 characters or fewer.'),
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required.')
    .max(200, 'Product name must be 200 characters or fewer.'),
  description: z
    .string()
    .max(2000, 'Description must be 2,000 characters or fewer.'),
  unit: ProductUnitSchema,
  reorderLevel: nonNegativeNumberOrEmpty('Reorder level'),
  unitCost: nonNegativeNumberOrEmpty('Unit cost'),
  isActive: z.boolean(),
});
export type ProductFormValues = z.infer<typeof ProductFormSchema>;

function optionalNumber(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return Number(trimmed);
}

function nullableNumber(value: string): number | null {
  const parsed = optionalNumber(value);
  return parsed === undefined ? null : parsed;
}

export function buildCreateCategoryBody(
  values: CategoryFormValues,
): CreateCategoryBody {
  const description = values.description.trim();
  return {
    name: values.name.trim(),
    ...(description ? { description } : {}),
  };
}

export function buildUpdateCategoryBody(
  values: CategoryFormValues,
): UpdateCategoryBody {
  return {
    name: values.name.trim(),
    description: values.description.trim(),
  };
}

export function buildCreateWarehouseBody(
  values: WarehouseFormValues,
): CreateWarehouseBody {
  const description = values.description.trim();
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    ...(description ? { description } : {}),
  };
}

export function buildUpdateWarehouseBody(
  values: WarehouseFormValues,
): UpdateWarehouseBody {
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    description: values.description.trim(),
  };
}

export function buildCreateBarcodeBody(
  values: BarcodeFormValues,
): { barcode: string } {
  return { barcode: values.barcode.trim() };
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

const SKU_RANDOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SKU_SUFFIX_LENGTH = 6;

export function generateSku(
  name: string,
  random: () => number = Math.random,
): string {
  const base = name
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())
    .filter(Boolean)
    .map((word) => word.slice(0, 3))
    .join('')
    .slice(0, 8);

  let suffix = '';
  for (let index = 0; index < SKU_SUFFIX_LENGTH; index += 1) {
    const randomIndex = Math.min(
      SKU_RANDOM_CHARS.length - 1,
      Math.max(0, Math.floor(random() * SKU_RANDOM_CHARS.length)),
    );
    suffix += SKU_RANDOM_CHARS[randomIndex];
  }

  return `${base || 'SKU'}-${suffix}`;
}

export function buildCreateProductBody(
  values: ProductFormValues,
): CreateProductBody {
  const description = values.description.trim();
  const reorderLevel = optionalNumber(values.reorderLevel);
  const unitCost = optionalNumber(values.unitCost);

  return {
    sku: values.sku.trim(),
    name: values.name.trim(),
    unit: values.unit,
    isActive: values.isActive,
    ...(values.categoryId ? { categoryId: values.categoryId } : {}),
    ...(description ? { description } : {}),
    ...(reorderLevel !== undefined ? { reorderLevel } : {}),
    ...(unitCost !== undefined ? { unitCost } : {}),
  };
}

export function buildUpdateProductBody(
  values: ProductFormValues,
): UpdateProductBody {
  const description = values.description.trim();
  return {
    categoryId: values.categoryId || null,
    sku: values.sku.trim(),
    name: values.name.trim(),
    description: description || null,
    unit: values.unit,
    reorderLevel: nullableNumber(values.reorderLevel),
    unitCost: nullableNumber(values.unitCost),
    isActive: values.isActive,
  };
}
