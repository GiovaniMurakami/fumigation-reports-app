import { useCallback, useState } from "react";

export const MIN_PASSWORD = 8;
export const AUTH_MESSAGES = {
  nome: "Informe seu nome.",
  emailRequired: "Informe o e-mail.",
  emailInvalid: "Informe um e-mail válido (ex.: nome@empresa.com).",
  passwordRequired: "Informe a senha.",
  passwordShort: "A senha precisa ter pelo menos 8 caracteres.",
  confirmRequired: "Confirme a nova senha.",
  confirmMismatch: "As senhas não coincidem.",
};

export const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

export function emailError(value) {
  if (!String(value || "").trim()) return AUTH_MESSAGES.emailRequired;
  return isValidEmail(value) ? "" : AUTH_MESSAGES.emailInvalid;
}

export function passwordError(value) {
  if (!value) return AUTH_MESSAGES.passwordRequired;
  return value.length < MIN_PASSWORD ? AUTH_MESSAGES.passwordShort : "";
}

export function confirmError(password, confirmation) {
  if (!confirmation) return AUTH_MESSAGES.confirmRequired;
  return password === confirmation ? "" : AUTH_MESSAGES.confirmMismatch;
}

/**
 * Tracks which fields were blurred (or the whole form submitted) so errors only
 * appear after the user interacted, then update live while typing.
 * @returns {{ show: (name: string, error: string) => string, touch: (name: string) => void, submit: () => void, reset: () => void }}
 */
export function useTouched() {
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const touch = useCallback((name) => setTouched((current) => (current[name] ? current : { ...current, [name]: true })), []);
  const submit = useCallback(() => setSubmitted(true), []);
  const reset = useCallback(() => {
    setTouched({});
    setSubmitted(false);
  }, []);
  const show = (name, error) => (submitted || touched[name] ? error : "");
  return { show, touch, submit, reset };
}
