export const SCREENS = [
  "welcome", "register", "permission", "detect", "source", "src-new", "scan", "cats",
  "home", "budget", "txns", "stack", "detail", "insights", "debts",
  "flow", "leaks", "baseline", "add", "rules", "accounts", "source-detail", "goals", "goal-new", "settings", "bank-sms", "capture-setup", "profile", "privacy",
] as const;
export type Screen = typeof SCREENS[number];
export const isScreen = (value: string): value is Screen => (SCREENS as readonly string[]).includes(value);
