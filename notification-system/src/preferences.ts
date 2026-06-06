import type { Channel, Category } from "./types.js";

// Preferences are a *hard constraint* the router evaluates on every event — not a feature
// bolted on later (article §"User Preferences: The Constraint You Can't Add Later").
export interface UserPreferences {
  channels: Partial<Record<Channel, boolean>>;
  categories: Partial<Record<Category, boolean>>;
}

const GLOBAL_DEFAULTS: Record<Channel, boolean> = {
  push: true,
  email: true,
  sms: false, // SMS is expensive + regulated: opt-in only by default
  "in-app": true,
};

// Layered resolution, highest authority first:
//   1. Regulatory  — security alerts must send, overriding every user setting.
//   2. Category    — a user opt-out of a category suppresses it entirely.
//   3. Channel     — explicit per-channel override.
//   4. Global      — platform default for the channel.
export function resolveChannels(
  category: Category,
  prefs: UserPreferences,
  candidateChannels: Channel[],
): Channel[] {
  if (category === "security") return candidateChannels; // 1. regulatory must-send
  if (prefs.categories[category] === false) return []; // 2. category opt-out wins

  return candidateChannels.filter((ch) => {
    const override = prefs.channels[ch];
    return override !== undefined ? override : GLOBAL_DEFAULTS[ch]; // 3. then 4.
  });
}
