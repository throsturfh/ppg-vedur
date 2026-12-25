/** Header label for the account button. Signed-out users see Innskráning. */
export function headerAccountLabel(opts: {
  signedIn: boolean;
  username?: string | null;
  displayName?: string | null;
  lang?: 'is' | 'en';
}): string {
  if (!opts.signedIn) return opts.lang === 'en' ? 'Sign in' : 'Innskráning';
  const username = opts.username?.trim() ?? '';
  if (username) return username;
  const displayName = opts.displayName?.trim() ?? '';
  if (displayName) return displayName;
  return opts.lang === 'en' ? 'User' : 'Notandi';
}
