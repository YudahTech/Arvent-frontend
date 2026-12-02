import type {
  WaitlistAnswer,
  WaitlistAnswers,
  WaitlistQuestion,
  WaitlistRole,
} from "@/lib/types/waitlist";

export type WaitlistContext = { role: WaitlistRole; country: string };

/** Prices are asked in naira in Nigeria and in US dollars elsewhere (same rule as the API). */
export const currencyFor = (country: string): "NGN" | "USD" => (country === "NG" ? "NGN" : "USD");

/** Same rule as the API: is this question shown to this person, given their earlier answers? */
export function isVisible(q: WaitlistQuestion, ctx: WaitlistContext, answers: WaitlistAnswers): boolean {
  if (!q.roles.includes(ctx.role)) return false;

  const c = q.showIf;

  if (!c) return true;
  if ("field" in c) {
    if (c.in && !c.in.includes(ctx.country)) return false;

    return !c.notIn?.includes(ctx.country);
  }

  const v = answers[c.answer];

  return typeof v === "string" && c.in.includes(v);
}

function isEmpty(v: WaitlistAnswer | undefined) {
  return (
    v === undefined ||
    (typeof v === "string" && v.trim() === "") ||
    (Array.isArray(v) && v.length === 0) ||
    (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0)
  );
}

/** The message for one answer, or null when it is fine. Mirrors the API's checks. */
export function answerError(q: WaitlistQuestion, v: WaitlistAnswer | undefined, ctx: WaitlistContext): string | null {
  if (isEmpty(v)) return q.required ? "Please answer this question." : null;

  switch (q.type) {
    case "grid": {
      const rows = v as Record<string, string>;

      return q.required && q.rows.some((row) => !rows[row.value]) ? "Please rate every row." : null;
    }
    case "multi":
      return q.maxPicks && (v as string[]).length > q.maxPicks ? `Pick at most ${q.maxPicks}.` : null;
    case "money": {
      const max = q.max[currencyFor(ctx.country)];

      return typeof v === "number" && v >= 0 && v <= max ? null : `Enter an amount from 0 to ${max.toLocaleString()}.`;
    }
    case "text":
      return (v as string).length > q.maxLength ? `Keep it under ${q.maxLength} characters.` : null;
    default:
      return null;
  }
}

/** Only the answers to questions this person was actually shown (the API rejects the rest). */
export function visibleAnswers(
  questions: WaitlistQuestion[],
  ctx: WaitlistContext,
  answers: WaitlistAnswers,
): WaitlistAnswers {
  const out: WaitlistAnswers = {};

  for (const q of questions) {
    if (isVisible(q, ctx, out) && !isEmpty(answers[q.id])) out[q.id] = answers[q.id];
  }

  return out;
}
