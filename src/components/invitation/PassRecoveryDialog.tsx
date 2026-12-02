"use client";

import { useId, useState, type FormEvent } from "react";

import { requestPassRecoveryCode, verifyPassRecoveryCode } from "@/lib/api/public";
import { describeError } from "@/lib/http/errorMessage";
import type { Guest } from "@/lib/types/guest";
import { rememberGuestSlug } from "@/lib/utils/guestSlug";
import { Icon } from "@/components/ui/Icon";

/**
 * "Access my guest pass" on a new phone or browser.
 *
 * 1. The guest types the reference printed on their pass (`K7M2-P9QX`).
 * 2. The API emails a 6-digit code to the address on their RSVP — never to one
 *    typed here, and the answer is the same whether or not the reference exists.
 * 3. The code signs this device in; the invitation then shows their saved RSVP,
 *    pass, reconfirmation and arrival buttons like on the original device.
 */
export function PassRecoveryDialog({
  slug,
  open,
  onClose,
  onRecovered,
}: {
  slug: string;
  open: boolean;
  onClose: () => void;
  onRecovered: (guest: Guest) => void;
}) {
  const refId = useId();
  const codeId = useId();
  const [step, setStep] = useState<"reference" | "code">("reference");
  const [reference, setReference] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const close = () => {
    setStep("reference");
    setCode("");
    setError("");
    onClose();
  };

  const requestCode = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await requestPassRecoveryCode(slug, reference.trim());
      setStep("code");
    } catch (cause) {
      setError(describeError(cause, "We couldn’t send a code. Try again in a minute."));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const guest = await verifyPassRecoveryCode(slug, reference.trim(), code.trim());
      rememberGuestSlug(slug);
      onRecovered(guest);
      close();
    } catch (cause) {
      setError(describeError(cause, "That code didn’t work. Check it and try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Access my guest pass"
        className="ev-panel w-full max-w-md rounded-panel px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="ev-faint text-2xs font-semibold uppercase tracking-[0.16em]">
              Already replied?
            </p>
            <h2 className="mt-1 font-display text-xl font-bold">Access my guest pass</h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="ev-muted -mr-1 grid size-9 shrink-0 place-items-center rounded-full transition hover:bg-[color:var(--ev-surface)] hover:text-[color:var(--ink)]"
          >
            <Icon name="close" />
          </button>
        </div>

        {step === "reference" ? (
          <form className="mt-4 flex flex-col gap-3" onSubmit={requestCode}>
            <p className="ev-muted text-sm">
              Enter the reference on your guest pass. We’ll email a code to the address you
              RSVP’d with.
            </p>
            <div className="flex flex-col gap-0.5">
              <label htmlFor={refId} className="ev-rsvp-label">
                Pass reference
              </label>
              <input
                id={refId}
                className="ev-field uppercase tracking-[0.12em]"
                placeholder="K7M2-P9QX"
                autoComplete="off"
                required
                pattern="[0-9A-Za-z]{4}-?[0-9A-Za-z]{4}"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
            <Footer busy={busy} error={error} label="Email me a code" />
          </form>
        ) : (
          <form className="mt-4 flex flex-col gap-3" onSubmit={verify}>
            <p className="ev-muted text-sm">
              If that reference is on the guest list, a 6-digit code is on its way to the email
              on the RSVP. It expires in 10 minutes.
            </p>
            <div className="flex flex-col gap-0.5">
              <label htmlFor={codeId} className="ev-rsvp-label">
                Code
              </label>
              <input
                id={codeId}
                className="ev-field tracking-[0.3em]"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <Footer busy={busy} error={error} label="Open my pass" />
            <button
              type="button"
              className="ev-muted text-xs underline underline-offset-2"
              onClick={() => setStep("reference")}
            >
              Use a different reference
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Footer({ busy, error, label }: { busy: boolean; error: string; label: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="ev-accent flex h-11 w-full items-center justify-center rounded-full px-6 text-xs font-semibold uppercase tracking-[0.16em] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "Please wait…" : label}
      </button>
    </>
  );
}
