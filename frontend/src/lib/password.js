// Genera una contraseña aleatoria que cumple la política del backend (≥8, letras y números)
const LETTERS = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'; // sin l/I/O para evitar confusiones
const DIGITS = '23456789';
const SYMBOLS = '!@#$%*?';

const pick = (chars, n) => {
  const values = crypto.getRandomValues(new Uint32Array(n));
  return Array.from(values, (v) => chars[v % chars.length]);
};

export function generatePassword(length = 12) {
  const chars = [...pick(LETTERS, length - 3), ...pick(DIGITS, 2), ...pick(SYMBOLS, 1)];
  // Mezcla (Fisher–Yates) con aleatoriedad criptográfica
  const order = crypto.getRandomValues(new Uint32Array(chars.length));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = order[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

// Misma regla que el backend; devuelve el mensaje de error o null
export function passwordError(value) {
  if (value.length < 8) return 'Mínimo 8 caracteres';
  if (!/[A-Za-z]/.test(value)) return 'Debe contener al menos una letra';
  if (!/\d/.test(value)) return 'Debe contener al menos un número';
  return null;
}
