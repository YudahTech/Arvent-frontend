import { http } from "@/lib/http/client";
import { endpoints } from "@/lib/api/endpoints";
import type { JoinWaitlistInput, JoinWaitlistResult, WaitlistConfig } from "@/lib/types/waitlist";

/** The questionnaire the API validates against. Cached by the API for 5 minutes. */
export function getWaitlistQuestions() {
  return http.get<WaitlistConfig>(`${endpoints.public.waitlist}/questions`);
}

/** Public waitlist sign-up. No account, no token. */
export function joinWaitlist(data: JoinWaitlistInput) {
  return http.post<JoinWaitlistResult>(endpoints.public.waitlist, data);
}
