/** The queue (mailbox) THIS service reads from. Other services drop events into it. */
export const USER_QUEUE = 'user_queue';

/** Event names we listen to (published by the auth-service). */
export const EVENTS = { USER_REGISTERED: 'user.registered' } as const;

export interface UserRegisteredEvent {
  userId: string;
  email: string;
  name: string;
}
