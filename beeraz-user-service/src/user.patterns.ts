/** TCP message patterns served by this service (the gateway keeps its own copy of these strings). */
export const USER_PATTERNS = {
  FIND_ONE: 'user.find_one',
  UPDATE: 'user.update',
} as const;
