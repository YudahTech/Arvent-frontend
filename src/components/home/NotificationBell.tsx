"use client";

import Link from "next/link";
import { Bell } from "lucide-react";

import { useUnreadCount } from "@/hooks/useInbox";

/** The organiser's bell: unread count badge, opens /notifications. */
export function NotificationBell({ label = false }: { label?: boolean }) {
  const { data: unread = 0 } = useUnreadCount();
  const badge = unread > 99 ? "99+" : String(unread);

  return (
    <Link
      href="/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative inline-flex h-11 items-center gap-3 rounded-field px-2.5 text-sm font-semibold text-foreground transition hover:bg-muted"
    >
      <span className="relative">
        <Bell aria-hidden className="size-6" strokeWidth={1.8} />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-[18px] text-brand-foreground">
            {badge}
          </span>
        )}
      </span>
      {label && <span>Notifications</span>}
    </Link>
  );
}
