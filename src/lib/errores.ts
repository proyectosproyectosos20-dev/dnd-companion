// Convierte los errores de Supabase (en inglés y técnicos) en mensajes claros en español.
type ErrorSupabase = { code?: string; message?: string; status?: number } | null | undefined;

const POR_CODIGO: Record<string, string> = {
  invalid_credentials: "El correo o la contraseña no son correctos.",
  user_already_exists: "Ya existe una cuenta con ese correo. Prueba a entrar.",
  email_exists: "Ya existe una cuenta con ese correo. Prueba a entrar.",
  weak_password: "La contraseña es muy débil. Usa al menos 6 caracteres, mejor con letras y números.",
  email_address_invalid: "Ese correo no parece válido. Revísalo.",
  validation_failed: "Revisa el correo y la contraseña.",
  same_password: "La nueva contraseña debe ser distinta de la anterior.",
  over_email_send_rate_limit: "Se enviaron demasiados correos. Espera un rato y vuelve a intentarlo.",
  over_request_rate_limit: "Demasiados intentos seguidos. Espera un minuto.",
  email_not_confirmed: "Primero confirma tu correo con el enlace que te enviamos.",
  user_not_found: "No encontramos una cuenta con ese correo.",
  session_not_found: "Tu sesión venció. Vuelve a pedir el enlace.",
  flow_state_expired: "El enlace venció. Pide uno nuevo.",
  provider_disabled: "Entrar con Google aún no está activado. Usa tu correo y contraseña.",
  email_provider_disabled: "Crear cuentas con correo está desactivado por ahora.",
  flow_state_not_found: "El enlace no es válido o ya se usó. Pide uno nuevo.",
};

export function traducirError(error: ErrorSupabase, porDefecto = "Algo salió mal. Inténtalo otra vez.") {
  if (!error) return "";
  if (error.code && POR_CODIGO[error.code]) return POR_CODIGO[error.code];
  const m = (error.message ?? "").toLowerCase();
  if (m.includes("failed to fetch") || m.includes("network")) return "No hay conexión. Revisa tu internet.";
  if (m.includes("invalid login")) return POR_CODIGO.invalid_credentials;
  if (m.includes("already registered")) return POR_CODIGO.user_already_exists;
  if (m.includes("password should be")) return POR_CODIGO.weak_password;
  if (m.includes("provider is not enabled")) return POR_CODIGO.provider_disabled;
  if (m.includes("email not confirmed")) return POR_CODIGO.email_not_confirmed;
  if (m.includes("rate limit")) return POR_CODIGO.over_request_rate_limit;
  return porDefecto;
}
