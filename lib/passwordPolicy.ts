/*
  Reglas de contrasena para cuentas nuevas y cambios de contrasena.
  Las mismas reglas deben estar activas en Supabase (Authentication ->
  Providers -> Email -> Password requirements) para que no se puedan saltar.
*/

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72; // Limite de bcrypt en Supabase.

export const PASSWORD_RULES_TEXT =
  `Mínimo ${MIN_PASSWORD_LENGTH} caracteres, con al menos una letra y un número.`;

/** Devuelve el mensaje de error o null si la contrasena es valida. */
export const validatePassword = (password: string): string | null => {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `La contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`;
  }
  if (!/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(password)) {
    return 'La contraseña debe incluir al menos una letra.';
  }
  if (!/\d/.test(password)) {
    return 'La contraseña debe incluir al menos un número.';
  }
  if (/^(.)\1+$/.test(password)) {
    return 'La contraseña no puede ser un solo carácter repetido.';
  }
  return null;
};
