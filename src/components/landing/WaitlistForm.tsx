"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";

import { Chip } from "@/components/ui/Chip";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { getWaitlistQuestions, joinWaitlist } from "@/lib/api/waitlist";
import { describeError } from "@/lib/http/errorMessage";
import type { JoinWaitlistResult, WaitlistAnswer, WaitlistAnswers, WaitlistRole } from "@/lib/types/waitlist";
import { answerError, isVisible, visibleAnswers } from "@/lib/waitlist/rules";
import { WaitlistQuestion } from "./WaitlistQuestion";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9][0-9 ()-]{6,24}$/;

const ROLES: { value: WaitlistRole; label: string }[] = [
  { value: "host", label: "I host my own events" },
  { value: "planner", label: "I plan events for clients" },
  { value: "guest", label: "I mostly attend events" },
];

type Basics = { name: string; email: string; phone: string; country: string; city: string; role: WaitlistRole | "" };

/** Drop one key from an errors/answers record. */
function without<T extends Record<string, unknown>>(record: T, key: string): T {
  const copy = { ...record };
  delete copy[key];
  return copy;
}

/** `?ref=CODE` and `utm_*` from the page address, sent with the sign-up. */
function attribution() {
  if (typeof window === "undefined") return {};
  const p = new URLSearchParams(window.location.search);
  const utm = {
    source: p.get("utm_source") ?? undefined,
    medium: p.get("utm_medium") ?? undefined,
    campaign: p.get("utm_campaign") ?? undefined,
  };
  const ref = p.get("ref");

  return {
    ...(ref ? { ref } : {}),
    ...(utm.source || utm.medium || utm.campaign ? { utm } : {}),
  };
}

/**
 * The waitlist sign-up, connected to `POST /public/waitlist`.
 *
 * The questions come from the API (`GET /public/waitlist/questions`) and are
 * answered in the API's own format, so the form can never drift from what the
 * backend validates. Each step is checked before moving on; nothing is sent twice.
 */
export default function WaitlistForm() {
  const config = useQuery({ queryKey: ["waitlist-questions"], queryFn: getWaitlistQuestions, staleTime: 300_000 });
  const [basics, setBasics] = useState<Basics>({ name: "", email: "", phone: "", country: "NG", city: "", role: "" });
  const [answers, setAnswers] = useState<WaitlistAnswers>({});
  const [consent, setConsent] = useState(false);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<JoinWaitlistResult | null>(null);

  const ctx = useMemo(
    () => ({ role: (basics.role || "guest") as WaitlistRole, country: basics.country }),
    [basics.role, basics.country],
  );

  // Step 0 is "About you"; then only the steps that have a question for this person.
  const steps = useMemo(
    () =>
      (config.data?.steps ?? [])
        .map((s) => ({ ...s, questions: s.questions.filter((q) => isVisible(q, ctx, answers)) }))
        .filter((s) => s.questions.length > 0),
    [config.data, ctx, answers],
  );
  const total = steps.length + 1;
  const isLast = step === total - 1;

  if (result) {
    return (
      <div role="status" className="rounded-sheet border border-border bg-muted p-6 text-center sm:p-8">
        <p className="font-display text-xl font-bold">
          {result.alreadyJoined ? "You’re already on the list." : "You’re on the list."}
        </p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          You’re number {result.position}. We’ll email you the moment your batch opens.
        </p>
      </div>
    );
  }

  if (config.isLoading) {
    return <div className="h-64 animate-pulse rounded-sheet border border-border bg-muted" aria-busy="true" />;
  }

  if (config.error || !config.data) {
    return (
      <div role="alert" className="rounded-sheet border border-border bg-muted p-6 text-sm sm:p-8">
        <p className="text-destructive">{describeError(config.error, "We couldn’t load the waitlist right now.")}</p>
        <Button size="sm" className="mt-3" onClick={() => void config.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const data = config.data;

  const setBasic = (key: keyof Basics, value: string) => {
    setBasics((b) => ({ ...b, [key]: value }));
    setErrors((e) => without(e, key));
  };

  const setAnswer = (id: string, value: WaitlistAnswer | undefined) => {
    setAnswers((a) => (value === undefined ? without(a, id) : { ...a, [id]: value }));
    setErrors((e) => without(e, id));
  };

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};

    if (step === 0) {
      if (!basics.name.trim()) e.name = "Tell us your name.";
      if (!EMAIL.test(basics.email.trim())) e.email = "Enter an email address we can reach you on.";
      if (basics.phone.trim() && !PHONE.test(basics.phone.trim())) e.phone = "Enter a phone number like +2348031234567.";
      if (!basics.city.trim()) e.city = "Which city are you in?";
      if (!basics.role) e.role = "Pick the one that fits you best.";

      return e;
    }

    for (const q of steps[step - 1].questions) {
      const message = answerError(q, answers[q.id], ctx);
      if (message) e[q.id] = message;
    }
    if (isLast && !consent) e.consent = "Please agree so we can save your answers.";

    return e;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;

    const found = validate();
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;
    if (!isLast) {
      setStep((s) => s + 1);
      return;
    }

    setSending(true);
    try {
      const all = data.steps.flatMap((s) => s.questions);
      setResult(
        await joinWaitlist({
          name: basics.name.trim(),
          email: basics.email.trim(),
          ...(basics.phone.trim() ? { phone: basics.phone.trim() } : {}),
          country: basics.country,
          city: basics.city.trim(),
          role: ctx.role,
          answers: visibleAnswers(all, ctx, answers),
          consent: true,
          ...attribution(),
        }),
      );
    } catch (cause) {
      setFormError(describeError(cause, "We couldn’t save that just now. Your answers are still here, so try again."));
    } finally {
      setSending(false);
    }
  };

  const current = step > 0 ? steps[step - 1] : null;

  return (
    <form onSubmit={submit} noValidate className="rounded-sheet border border-border bg-muted p-6 sm:p-8">
      <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Step {step + 1} of {total}
      </p>
      <h2 className="mt-1 font-display text-xl font-bold">{current ? current.title : "About you"}</h2>
      {current?.intro && <p className="mt-1 text-sm text-muted-foreground">{current.intro}</p>}

      <div className="mt-5 space-y-5">
        {current ? (
          current.questions.map((q) => (
            <WaitlistQuestion
              key={q.id}
              question={q}
              value={answers[q.id]}
              country={basics.country}
              error={errors[q.id]}
              onChange={(value) => setAnswer(q.id, value)}
            />
          ))
        ) : (
          <>
            <Input label="Your name" autoComplete="name" value={basics.name} error={errors.name} onChange={(e) => setBasic("name", e.target.value)} />
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={basics.email}
              error={errors.email}
              onChange={(e) => setBasic("email", e.target.value)}
            />
            <Input
              label="WhatsApp number (optional)"
              type="tel"
              autoComplete="tel"
              placeholder="+2348031234567"
              value={basics.phone}
              error={errors.phone}
              onChange={(e) => setBasic("phone", e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Country" value={basics.country} onChange={(e) => setBasic("country", e.target.value)}>
                {data.countries.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
              <Input
                label="City"
                autoComplete="address-level2"
                placeholder="Lagos"
                value={basics.city}
                error={errors.city}
                onChange={(e) => setBasic("city", e.target.value)}
              />
            </div>
            <fieldset>
              <legend className="text-sm font-semibold">Which sounds most like you?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {ROLES.map((r) => (
                  <Chip key={r.value} selected={basics.role === r.value} onClick={() => setBasic("role", r.value)}>
                    {r.label}
                  </Chip>
                ))}
              </div>
              {errors.role && (
                <p role="alert" className="mt-1.5 text-xs text-destructive">
                  {errors.role}
                </p>
              )}
            </fieldset>
          </>
        )}

        {isLast && (
          <label className="flex items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                setErrors((errs) => without(errs, "consent"));
              }}
            />
            <span>
              Save my answers and email me about the Arvent waitlist.
              {errors.consent && (
                <span role="alert" className="mt-1 block text-xs text-destructive">
                  {errors.consent}
                </span>
              )}
            </span>
          </label>
        )}
      </div>

      {formError && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {formError}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        {step > 0 && (
          <Button type="button" variant="outline" size="lg" disabled={sending} onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
        )}
        <Button type="submit" size="lg" fullWidth disabled={sending}>
          {sending ? "Joining…" : isLast ? "Join the waitlist" : "Continue"}
        </Button>
      </div>
    </form>
  );
}
