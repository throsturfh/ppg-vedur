/** Header label for the account button. Signed-out users see Innskráning. */
export function headerAccountLabel(opts: {
  signedIn: boolean;
  username?: string | null;
  displayName?: string | null;
}): string {
  if (!opts.signedIn) return 'Innskráning';
  const username = opts.username?.trim() ?? '';
  if (username) return username;
  const displayName = opts.displayName?.trim() ?? '';
  if (displayName) return displayName;
  return 'Notandi';
}
