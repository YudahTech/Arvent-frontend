"use client";

import type { ArrivalStatus, Guest } from "@/lib/types/guest";
import Button from "@/components/ui/Button";
import { ArrivalUpdate } from "./ArrivalUpdate";

const LABELS: Record<NonNullable<Guest["rsvpStatus"]>, string> = {
  going: "You’re going",
  maybe: "You’re undecided",
  not_going: "You can’t make it",
  pending_approval: "Your request is waiting for approval",
  waitlisted: "You’re on the waitlist",
};

/**
 * The guest's saved answer, read from the API on every load (so it survives a
 * reload), plus the two follow-ups that only make sense once they've replied:
 * the host's reconfirmation question and the arrival update.
 */
export function RSVPStatus({
  guest,
  onReconfirm,
  onArrival,
  busy = false,
}: {
  guest: Guest;
  /** `true` = still coming, `false` = can no longer attend. */
  onReconfirm: (attending: boolean) => Promise<unknown>;
  onArrival: (status: ArrivalStatus | null) => Promise<unknown>;
  busy?: boolean;
}) {
  // `null` = the host added this guest but they have not answered yet.
  const label = guest.rsvpStatus ? LABELS[guest.rsvpStatus] : "The host is expecting you";
  const asked = guest.reconfirmationStatus === "asked";
  const extra = guest.additionalGuestCount;

  return (
    <div className="mt-4 rounded-panel bg-muted p-4">
      <p className="font-semibold">{label}</p>
      {guest.rsvpStatus === "going" && (
        <p className="mt-1 text-sm text-muted-foreground">
          {extra > 0
            ? `You + ${extra} ${extra === 1 ? "guest" : "guests"} · party of ${1 + extra}`
            : "Just you"}
        </p>
      )}

      {asked && guest.rsvpStatus !== "not_going" && (
        <div className="mt-3">
          <p className="text-sm">The host asked: will you still be attending?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={busy} onClick={() => void onReconfirm(true)}>
              Yes, I’ll be there
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void onReconfirm(false)}
            >
              I can no longer attend
            </Button>
          </div>
        </div>
      )}

      {guest.reconfirmationStatus === "confirmed" && (
        <p className="mt-2 text-sm text-muted-foreground">You reconfirmed. Thank you!</p>
      )}

      <ArrivalUpdate guest={guest} busy={busy} onChange={onArrival} />
    </div>
  );
}
