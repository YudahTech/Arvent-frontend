import type { PublicSeats } from "@/lib/types/event";

/**
 * The capacity line on the invitation: "25 of 100 spots left" or "Fully booked".
 * Seats are people — each guest plus the guests they bring — as the API counts
 * them, never the number of RSVP replies. `null` = no capacity (unlimited).
 */
export function seatsFact(seats: PublicSeats | undefined): string | null {
  if (!seats || seats.capacity === null || seats.remaining === null) return null;
  if (seats.isFull || seats.remaining <= 0) return `Fully booked · ${seats.capacity} spots`;

  return `${seats.remaining} of ${seats.capacity} ${seats.capacity === 1 ? "spot" : "spots"} left`;
}
