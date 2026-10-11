// Client-side checks for the onboarding Log In / Sign Up forms. Accounts are username +
// password only — no email or other contact details are collected.
// TODO: real auth — replace with server-side validation once accounts exist.

export const MIN_PASSWORD_LENGTH = 6;

export const USERNAME_MAX_LENGTH = 8;
const USERNAME_SHAPE = /^[A-Za-z0-9._-]{3,8}$/;

export function usernameError(username: string): string | null {
  const value = username.trim();
  if (!value) return 'Pick a username';
  return USERNAME_SHAPE.test(value) ? null : 'Usernames are 3–8 letters or numbers (no spaces)';
}

export function passwordError(password: string): string | null {
  return password.length >= MIN_PASSWORD_LENGTH ? null : `Password needs ${MIN_PASSWORD_LENGTH}+ characters`;
}
