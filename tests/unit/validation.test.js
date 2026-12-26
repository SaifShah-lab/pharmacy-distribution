import { expect, it } from 'vitest';
import { isValidQuantity, validateCredentials } from '../../server/validation.js';

it('accepts valid credentials', () => {
  expect(validateCredentials({ email: 'a@b.co', password: '12345678' })).toEqual({});
});
it('rejects a bad email and a 7-character password', () => {
  expect(Object.keys(validateCredentials({ email: 'a@b', password: '1234567' }))).toEqual(['email', 'password']);
});
it('handles a missing body', () => {
  expect(Object.keys(validateCredentials())).toEqual(['email', 'password']);
});
it.each([1, 240])('accepts the quantity %s', (quantity) => expect(isValidQuantity(quantity)).toBe(true));
it.each([0, -5, 2.5, 241, '20', undefined])('rejects the quantity %s', (quantity) => expect(isValidQuantity(quantity)).toBe(false));
