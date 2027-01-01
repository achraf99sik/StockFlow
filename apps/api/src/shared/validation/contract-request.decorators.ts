import { Body, Param, Query } from '@nestjs/common';
import type { ZodSchema } from '@stockflow/contracts';
import { ContractValidationPipe } from './contract-validation.pipe.js';
import { ParseContractUuidPipe } from './parse-contract-uuid.pipe.js';

export const ContractBody = <T extends ZodSchema>(
  schema: T,
): ParameterDecorator => Body(new ContractValidationPipe(schema));

export const ContractQuery = <T extends ZodSchema>(
  schema: T,
): ParameterDecorator => Query(new ContractValidationPipe(schema));

export const ContractUuidParam = (
  param: string,
  label: string,
): ParameterDecorator =>
  Param(param, new ParseContractUuidPipe(label, param));
