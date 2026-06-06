export type Channel = "push" | "email" | "sms" | "in-app";
export type Category = "marketing" | "order-updates" | "security";

// An ingested event is a *fact* about something that happened — not an instruction to send.
// The router decides what (if anything) to do with it. `id` doubles as the idempotency key.
export interface NotificationEvent {
  id: string;
  userId: string;
  category: Category;
  payload: Record<string, unknown>;
}

// What the router emits per chosen channel and the worker delivers. Pinned to the event id
// so a channel worker can dedup redeliveries (at-least-once brokers deliver twice eventually).
export interface DeliveryJob {
  eventId: string;
  userId: string;
  channel: Channel;
  category: Category;
}
