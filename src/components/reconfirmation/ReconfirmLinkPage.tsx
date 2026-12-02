"use client";

import { useEffect, useState } from "react";

import {
  previewReconfirmLink,
  respondReconfirmLink,
  type ReconfirmLinkAnswer,
  type ReconfirmLinkPreview,
} from "@/lib/api/public";
import { ApiError } from "@/lib/http/errors";
import { describeError } from "@/lib/http/errorMessage";
import Button from "@/components/ui/Button";
import NoticeScreen from "@/components/ui/NoticeScreen";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

type State =
  | { kind: "loading" }
  | { kind: "invalid"; message: string }
  | { kind: "ask"; token: string; preview: ReconfirmLinkPreview; attending: boolean }
  | { kind: "done"; answer: ReconfirmLinkAnswer };

/**
 * The page behind "Yes, I'll be there" / "I can no longer attend" in the
 * reconfirmation email. No account, no login: the `arc_…` token in the link is
 * the guest's own, and it can only answer this one question.
 *
 * It never answers on load. Mail scanners open links before people do, so the
 * guest confirms with one tap; the answer from the email is pre-selected.
 */
export function ReconfirmLinkPage() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const token = fragment.get("token") ?? "";
    const attending = fragment.get("answer") !== "no";

    // The token is a credential: drop it from the address bar and history.
    window.history.replaceState(null, "", window.location.pathname);

    if (!token.startsWith("arc_")) {
      // Decided a tick later, as PassLinkRedirect does: the first paint stays the
      // spinner, and the answer only exists in the browser's copy of the address.
      const id = window.setTimeout(
        () => setState({ kind: "invalid", message: "This link is incomplete. Open it again from your email." }),
        0,
      );
      return () => window.clearTimeout(id);
    }

    previewReconfirmLink(token)
      .then((preview) =>
        setState({
          kind: "ask",
          token,
          preview,
          attending: preview.answered && preview.attending !== null ? preview.attending : attending,
        }),
      )
      .catch((cause) =>
        setState({
          kind: "invalid",
          message: describeError(cause, "This link is invalid or has been replaced by a newer request."),
        }),
      );
  }, []);

  if (state.kind === "loading") return <LoadingScreen />;

  if (state.kind === "invalid") {
    return (
      <NoticeScreen
        eyebrow="Reconfirmation"
        title="This link can’t be used"
        description={state.message}
        actions={<Button href="/">Go to Arvent</Button>}
      />
    );
  }

  if (state.kind === "done") {
    const { answer } = state;

    return (
      <NoticeScreen
        eyebrow={answer.event.name}
        title={answer.attending ? "See you there!" : "Thanks for letting the host know"}
        description={
          answer.attending
            ? answer.rsvpStatus === "going"
              ? "You’ve reconfirmed. The host can see you’re still coming."
              : "The event is full right now, so you’re on the waitlist. The host will let you know."
            : "Your RSVP is now “can’t go”. If your plans change, open the event page to reply again."
        }
        actions={
          <Button href={`/e/${answer.event.slug}`} variant="outline">
            View the event
          </Button>
        }
      />
    );
  }

  const { preview, token, attending } = state;

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      setState({ kind: "done", answer: await respondReconfirmLink(token, attending) });
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.code === "RECONFIRMATION_ALREADY_ANSWERED"
          ? "You already answered differently. To change it, open the event page and verify your email."
          : describeError(cause, "We couldn’t save your answer. Please try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  const choose = (value: boolean) => setState({ ...state, attending: value });
  const extra = preview.guest.additionalGuestCount;

  return (
    <NoticeScreen
      eyebrow={preview.event.name}
      title={`${preview.guest.firstName}, will you still be attending?`}
      description={
        <>
          {[preview.event.when, preview.event.location].filter(Boolean).join(" · ")}
          {extra > 0 && (
            <span className="mt-1 block">
              Your RSVP: you + {extra} {extra === 1 ? "guest" : "guests"}
            </span>
          )}
        </>
      }
      actions={
        <div className="flex w-full flex-col items-center gap-3">
          <div role="radiogroup" aria-label="Your answer" className="flex flex-wrap justify-center gap-2">
            <Button
              role="radio"
              aria-checked={attending}
              variant={attending ? "primary" : "outline"}
              onClick={() => choose(true)}
            >
              Yes, I’ll be there
            </Button>
            <Button
              role="radio"
              aria-checked={!attending}
              variant={!attending ? "primary" : "outline"}
              onClick={() => choose(false)}
            >
              I can no longer attend
            </Button>
          </div>
          <Button variant="secondary" disabled={busy} onClick={() => void send()}>
            {busy ? "Saving…" : "Send my answer"}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      }
      note={preview.answered ? "You already answered this request; sending the same answer again is fine." : undefined}
    />
  );
}
