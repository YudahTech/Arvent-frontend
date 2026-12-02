import type { Metadata } from "next";

import { ReconfirmLinkPage } from "@/components/reconfirmation/ReconfirmLinkPage";

/**
 * `/reconfirm#token=arc_…&answer=yes|no` — the two buttons in the
 * reconfirmation email. The token is a guest-specific credential in the
 * fragment, so the page is kept out of search and referrers.
 */
export const metadata: Metadata = {
  title: { absolute: "Are you still coming? | Arvent" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <ReconfirmLinkPage />;
}
