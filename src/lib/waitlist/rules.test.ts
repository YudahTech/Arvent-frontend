import { describe, expect, it } from "vitest";

import type { WaitlistQuestion } from "@/lib/types/waitlist";
import { answerError, isVisible, visibleAnswers } from "./rules";
import { seatsFact } from "@/components/invitation/seatsFact";

const single = (id: string, over: Partial<WaitlistQuestion> = {}) =>
  ({
    id,
    type: "single",
    label: id,
    required: true,
    roles: ["host", "planner"],
    options: [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ],
    ...over,
  }) as WaitlistQuestion;

const host = { role: "host" as const, country: "NG" };

describe("waitlist rules (same as the API's)", () => {
  it("shows questions by role, country and earlier answers", () => {
    expect(isVisible(single("q"), { role: "guest", country: "NG" }, {})).toBe(false);
    expect(isVisible(single("q", { showIf: { field: "country", in: ["NG"] } }), host, {})).toBe(true);
    expect(isVisible(single("q", { showIf: { answer: "first", in: ["a"] } }), host, { first: "b" })).toBe(false);
  });

  it("requires answers to required questions only", () => {
    expect(answerError(single("q"), undefined, host)).toMatch(/answer/);
    expect(answerError(single("q", { required: false }), undefined, host)).toBeNull();
    expect(answerError(single("q"), "a", host)).toBeNull();
  });

  it("only submits answers to questions the person was shown", () => {
    const qs = [single("first"), single("second", { showIf: { answer: "first", in: ["a"] } })];

    expect(visibleAnswers(qs, host, { first: "b", second: "a" })).toEqual({ first: "b" });
    expect(visibleAnswers(qs, host, { first: "a", second: "a" })).toEqual({ first: "a", second: "a" });
  });
});

describe("§1 remaining seats on the invitation", () => {
  it("counts people left, not RSVPs", () => {
    expect(seatsFact({ capacity: 100, taken: 75, remaining: 25, isFull: false })).toBe("25 of 100 spots left");
  });

  it("says when the event is full", () => {
    expect(seatsFact({ capacity: 10, taken: 10, remaining: 0, isFull: true })).toBe("Fully booked · 10 spots");
  });

  it("says nothing for unlimited events", () => {
    expect(seatsFact({ capacity: null, taken: null, remaining: null, isFull: false })).toBeNull();
    expect(seatsFact(undefined)).toBeNull();
  });
});
