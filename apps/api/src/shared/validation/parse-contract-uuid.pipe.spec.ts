import { BadRequestException } from '@nestjs/common';
import { ParseContractUuidPipe } from './parse-contract-uuid.pipe.js';

describe('ParseContractUuidPipe', () => {
  const pipe = new ParseContractUuidPipe('Session');

  it('accepts identifiers valid in the shared contract', () => {
    expect(pipe.transform('123e4567-e89b-42d3-a456-426614174000')).toBe(
      '123e4567-e89b-42d3-a456-426614174000',
    );
  });

  it('rejects invalid identifiers with a user-facing message', () => {
    expect(() => pipe.transform('not-a-uuid')).toThrow(BadRequestException);

    try {
      pipe.transform('not-a-uuid');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      const response = (error as BadRequestException).getResponse();
      expect(response).toMatchObject({
        message: ['Session must be a valid identifier.'],
      });
    }
  });
});
