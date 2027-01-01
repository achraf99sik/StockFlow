import { describe, expect, it } from 'vitest';
import {
  deserializeCacheValue,
  serializeCacheValue,
} from './cache.serializer.js';

describe('cache serializer', () => {
  it('round-trips nested dates without altering plain strings', () => {
    const value = {
      items: [
        {
          id: 'item-id',
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          nested: { deletedAt: null, note: '2026-01-01T00:00:00.000Z' },
        },
      ],
      total: 1,
    };

    const restored = deserializeCacheValue<typeof value>(
      serializeCacheValue(value),
    );

    expect(restored.items[0].createdAt).toBeInstanceOf(Date);
    expect(restored.items[0].createdAt.toISOString()).toBe(
      '2026-01-01T00:00:00.000Z',
    );
    expect(restored.items[0].nested.deletedAt).toBeNull();
    expect(restored.items[0].nested.note).toBe('2026-01-01T00:00:00.000Z');
  });
});
