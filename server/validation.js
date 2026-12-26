// Checks data sent by the user.
export const SHELF_LIMIT = 240; // the most packs one rack can hold

export function validateCredentials({ email, password } = {}) {
  const errors = {};
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'A valid email is required';
  if (typeof password !== 'string' || password.length < 8) errors.password = 'Password must be at least 8 characters';
  return errors; // empty means everything is fine
}

export function isValidQuantity(quantity) {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= SHELF_LIMIT;
}
