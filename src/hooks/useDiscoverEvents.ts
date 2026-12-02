"use client";

import { useQuery } from "@tanstack/react-query";
import { getPublicCities, getPublicEvents } from "@/lib/api/public";
import { eventKeys } from "@/hooks/useEvents";
import { isBrowsable } from "@/lib/utils/visibility";

// Kept so any existing imports of publicEventKeys still work.
// It now points at the shared key, which starts with "events".
export const publicEventKeys = { all: eventKeys.discover };

/** The chip that means "no city filter". */
export const ALL_CITIES = "All cities";

/**
 * Public events, optionally in one city. The city filter runs on the API (events
 * store a normalised city), so "Lagos", "lagos" and "lekki" all match, and a city
 * is never limited to whatever happened to be on the first page.
 */
export function useDiscoverEvents({ city }: { city?: string } = {}) {
  const filter = city && city !== ALL_CITIES ? city : undefined;

  return useQuery({
    queryKey: [...eventKeys.discover, filter ?? ""],
    queryFn: () => getPublicEvents({ city: filter, limit: 50 }),
    // This answer feeds Discover *and* the invitation's "Similar events" strip,
    // so the browse rule is applied here once instead of per screen.
    select: (page) => page.items.filter(isBrowsable),
  });
}

/** Cities with discoverable events right now (from the API), most events first. */
export function useDiscoverCities() {
  return useQuery({
    queryKey: [...eventKeys.discover, "cities"],
    queryFn: getPublicCities,
    staleTime: 60_000,
  });
}
