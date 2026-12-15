// Keep the one-click sign-ins in sync with migrations/0001_seed.sql.
export const DEMO_PASSWORD = "ajaia-demo";

export const DEMO_ACCOUNTS = [
  { email: "alice@example.com", name: "Alice Nguyen", note: "Owns the welcome document" },
  { email: "bob@example.com", name: "Bob Okafor", note: "Can edit the welcome document" },
  { email: "carol@example.com", name: "Carol Diaz", note: "Can only view the welcome document" },
] as const;
