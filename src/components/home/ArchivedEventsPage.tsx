"use client";

import PageHeader from "@/components/ui/PageHeader";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { HOME_WRAP } from "@/components/event-dashboard/gutters";
import { useArchivedEvents } from "@/hooks/useEvents";
import { describeError } from "@/lib/http/errorMessage";
import { EventCard } from "./DashboardSections";

const CARD_GRID =
  "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

/**
 * Events that have ended. Arvent archives an event 24 hours after its date ends
 * (in the event's own timezone). Archived events are read-only: guests, RSVP
 * history and Memories are all kept, but nothing can be edited. The cards are
 * muted so they never read as upcoming plans.
 */
export default function ArchivedEventsPage() {
  const { events, isLoading, error } = useArchivedEvents();

  return (
    <div className="workspace-dashboard min-h-dvh overflow-hidden bg-dashboard">
      <PageHeader
        width="wide"
        className="relative z-10"
        title="Archived"
        description="Events that have ended. They’re kept read-only, with their guests and Memories."
      />

      <div className={`${HOME_WRAP} relative z-10 pb-8`}>
        {isLoading ? (
          <SkeletonCards count={4} className={CARD_GRID} />
        ) : error ? (
          <p role="alert" className="text-sm text-destructive">
            {describeError(error, "We couldn’t load your archived events.")}
          </p>
        ) : events.length ? (
          <ul className={CARD_GRID}>
            {events.map((event) => (
              <li
                key={event.id}
                className="opacity-60 grayscale-[60%] transition hover:opacity-90 hover:grayscale-0"
              >
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-panel bg-muted px-6 py-14 text-center">
            <p className="font-display text-base font-bold">Nothing archived yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Events move here automatically a day after they end.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
