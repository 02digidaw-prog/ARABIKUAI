/** Trims and collapses spaces in a learner name. */
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}
/** Case-insensitive key so "Ahmad" and "ahmad" count as the same name. */
export function nameKey(name: string): string {
  return normalizeName(name).toLowerCase();
}

/** Security questions a learner can pick when registering (used for self-service password reset). */
export const SECURITY_QUESTIONS = [
  "Nama hewan peliharaan pertamamu?",
  "Makanan favoritmu?",
  "Nama panggilanmu waktu kecil?",
] as const;

/** Answers are compared case- and space-insensitively. */
export function normalizeAnswer(answer: string): string {
  return answer.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Password an owner resets a learner's account to. */
export const OWNER_RESET_PASSWORD = "123456";
