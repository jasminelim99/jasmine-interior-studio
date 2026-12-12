// Settings read from environment variables (Vercel › Settings › Environment Variables, or .env locally).

export const MIN_PASSWORD_LENGTH = 12;

/** The admin password, or an explanation of what is missing. */
export function adminPasswordFromEnv(production: boolean): { password: string; error?: string } {
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (password.length >= MIN_PASSWORD_LENGTH) return { password };
  if (production) {
    return { password: '', error: `The site is not set up yet: ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (!password) console.warn('[jasmine] ADMIN_PASSWORD is not set: using the local demo password "jasmine-admin".');
  return { password: password || 'jasmine-admin' };
}
