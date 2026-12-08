/** Queues (mailboxes) we send events to. Every queue belongs to the service that READS it. */
export const USER_QUEUE = 'user_queue';
export const NOTIFICATION_QUEUE = 'notification_queue';

/** DI tokens for the two RabbitMQ clients. */
export const USER_QUEUE_CLIENT = 'USER_QUEUE_CLIENT';
export const NOTIFICATION_QUEUE_CLIENT = 'NOTIFICATION_QUEUE_CLIENT';

/** Event names this service publishes. */
export const EVENTS = { USER_REGISTERED: 'user.registered' } as const;

/** Shape of the `user.registered` event. */
export interface UserRegisteredEvent {
  userId: string;
  email: string;
  name: string;
}
