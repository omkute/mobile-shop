import type { CookieOptions, Response } from 'express';

export const SESSION_COOKIE_NAME = 'volt_session';
export const SESSION_MAX_AGE_MS = 3600 * 1000;

export function sessionCookieOptions(cookieSecure: boolean): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
    secure: cookieSecure,
  };
}

export function setSessionCookie(response: Response, token: string, cookieSecure: boolean): void {
  response.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions(cookieSecure));
}

export function clearSessionCookie(response: Response, cookieSecure: boolean): void {
  const { maxAge: _maxAge, ...options } = sessionCookieOptions(cookieSecure);
  response.clearCookie(SESSION_COOKIE_NAME, options);
}
