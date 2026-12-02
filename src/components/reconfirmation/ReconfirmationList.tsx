"use client";

import { useReconfirmation } from "@/hooks/useReconfirmation";
import type { RosterGroup, RosterGuest } from "@/lib/types/reconfirmation";
import { Avatar } from "@/components/ui/Avatar";
import { SkeletonRows } from "@/components/ui/Skeleton";

const GROUPS: { id: RosterGroup; title: string; empty: string }[] = [
  { id: "confirmed", title: "Still coming", empty: "No one has reconfirmed yet." },
  { id: "declined", title: "Can no longer attend", empty: "No one has dropped out." },
  { id: "waiting", title: "Waiting for an answer", empty: "Everyone asked has answered." },
  { id: "notAsked", title: "Not asked yet", empty: "Everyone going has been asked." },
];

const RSVP_LABEL: Record<string, string> = {
  going: "Going",
  maybe: "Maybe",
  not_going: "Can’t go",
  pending_approval: "Pending",
  waitlisted: "Waitlist",
};

const ARRIVAL_LABEL: Record<string, string> = {
  on_the_way: "On the way",
  running_late: "Running late",
};

/** The email this round, in words a host can act on. */
function deliveryLabel(guest: RosterGuest): { text: string; failed: boolean } | null {
  const d = guest.emailDelivery;

  if (!d) return guest.reconfirmationStatus === "not_asked" ? null : { text: "Not emailed", failed: false };
  if (d.status === "sent") return { text: "Email sent", failed: false };
  if (d.status === "failed") return { text: "Email failed", failed: true };

  return { text: "Email sending…", failed: false };
}

function Row({ guest }: { guest: RosterGuest }) {
  const original = guest.originalRsvpStatus ? RSVP_LABEL[guest.originalRsvpStatus] : null;
  const delivery = deliveryLabel(guest);
  const details = [
    original && `RSVP: ${original}`,
    guest.additionalGuestCount > 0 && `+${guest.additionalGuestCount} · ${guest.partySize} people`,
    guest.arrival.status && ARRIVAL_LABEL[guest.arrival.status],
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Avatar name={guest.name} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{guest.name}</p>
        <p className="truncate text-xs text-muted-foreground">{details.join(" · ")}</p>
      </div>
      {delivery && (
        <span
          title={delivery.failed ? (guest.emailDelivery?.error ?? undefined) : undefined}
          className={[
            "shrink-0 text-2xs font-semibold",
            delivery.failed ? "text-destructive" : "text-muted-foreground",
          ].join(" ")}
        >
          {delivery.text}
        </span>
      )}
    </li>
  );
}

/**
 * Who said what, guest by guest. The counts in each heading are the lengths of
 * the lists under them, so the summary and the rows can never disagree.
 */
export function ReconfirmationList({ eventId }: { eventId: string }) {
  const { roster, isLoadingRoster, rosterError } = useReconfirmation(eventId);

  if (isLoadingRoster) return <SkeletonRows count={3} className="py-2" />;
  if (rosterError || !roster) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {rosterError ?? "We couldn’t load the guests’ answers."}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {GROUPS.map((group) => {
        const guests = roster.groups[group.id] ?? [];

        return (
          <section key={group.id} aria-label={group.title}>
            <h3 className="flex items-baseline justify-between text-sm font-semibold">
              {group.title}
              <span className="text-muted-foreground">{guests.length}</span>
            </h3>
            {guests.length ? (
              <ul className="mt-2 divide-y divide-border rounded-panel border border-border bg-surface">
                {guests.map((guest) => (
                  <Row key={guest.guestId} guest={guest} />
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">{group.empty}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
