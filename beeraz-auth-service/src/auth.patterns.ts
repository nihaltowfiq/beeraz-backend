/** TCP message patterns served by this service (the gateway keeps its own copy of these strings). */
export const AUTH_PATTERNS = {
  REGISTER: 'auth.register',
  LOGIN: 'auth.login',
} as const;
