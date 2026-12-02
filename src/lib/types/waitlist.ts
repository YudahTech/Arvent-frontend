/**
 * The waitlist questionnaire, exactly as `GET /public/waitlist/questions` serves
 * it (backend `src/modules/waitlist/waitlist.questions.ts`). The API owns the
 * questions; this app renders them and never keeps its own copy.
 */
export type WaitlistRole = "host" | "planner" | "guest";

export type WaitlistOption = { value: string; label: string; exclusive?: boolean };

export type WaitlistShowIf =
  | { field: "country"; in?: string[]; notIn?: string[] }
  | { answer: string; in: string[] };

type Base = {
  id: string;
  label: string;
  help?: string;
  required: boolean;
  roles: WaitlistRole[];
  showIf?: WaitlistShowIf;
};

export type WaitlistQuestion =
  | (Base & { type: "single"; options: WaitlistOption[] })
  | (Base & { type: "multi"; options: WaitlistOption[]; maxPicks?: number })
  | (Base & { type: "scale"; min: number; max: number; minLabel: string; maxLabel: string })
  | (Base & { type: "money"; max: Record<"NGN" | "USD", number> })
  | (Base & { type: "text"; maxLength: number; placeholder?: string })
  | (Base & { type: "grid"; rows: WaitlistOption[]; columns: WaitlistOption[] });

export type WaitlistStep = {
  id: string;
  title: string;
  intro?: string;
  questions: WaitlistQuestion[];
};

export type WaitlistConfig = {
  countries: { value: string; label: string }[];
  steps: WaitlistStep[];
};

export type WaitlistAnswer = string | number | string[] | Record<string, string>;
export type WaitlistAnswers = Record<string, WaitlistAnswer>;

/** `JoinWaitlistDto`. */
export type JoinWaitlistInput = {
  name: string;
  email: string;
  phone?: string;
  country: string;
  city: string;
  role: WaitlistRole;
  answers: WaitlistAnswers;
  consent: true;
  ref?: string;
  utm?: { source?: string; medium?: string; campaign?: string };
};

/** `201 { position, referralCode, alreadyJoined: false }` or `200 { position, alreadyJoined: true }`. */
export type JoinWaitlistResult = {
  position: number;
  referralCode?: string;
  alreadyJoined: boolean;
};
