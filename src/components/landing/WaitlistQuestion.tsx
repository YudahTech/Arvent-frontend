"use client";

import { Chip } from "@/components/ui/Chip";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import type { WaitlistAnswer, WaitlistQuestion as Question } from "@/lib/types/waitlist";
import { currencyFor } from "@/lib/waitlist/rules";

type Props = {
  question: Question;
  value: WaitlistAnswer | undefined;
  country: string;
  error?: string;
  onChange: (value: WaitlistAnswer | undefined) => void;
};

/** One questionnaire question, drawn from the API's definition. */
export function WaitlistQuestion({ question: q, value, country, error, onChange }: Props) {
  return (
    <fieldset className="space-y-2.5">
      <legend className="text-sm font-semibold text-foreground">
        {q.label}
        {!q.required && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </legend>
      {q.help && <p className="text-xs text-muted-foreground">{q.help}</p>}
      <Control q={q} value={value} country={country} onChange={onChange} />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Control({ q, value, country, onChange }: Omit<Props, "question" | "error"> & { q: Question }) {
  switch (q.type) {
    case "single":
      return (
        <div className="flex flex-wrap gap-2">
          {q.options.map((o) => (
            <Chip key={o.value} selected={value === o.value} onClick={() => onChange(o.value)}>
              {o.label}
            </Chip>
          ))}
        </div>
      );

    case "multi": {
      const picks = Array.isArray(value) ? value : [];
      const toggle = (option: (typeof q.options)[number]) => {
        if (picks.includes(option.value)) return onChange(picks.filter((p) => p !== option.value));
        // "None of these" clears the rest; picking anything else clears it.
        if (option.exclusive) return onChange([option.value]);
        const rest = picks.filter((p) => !q.options.find((o) => o.value === p)?.exclusive);

        onChange([...rest, option.value]);
      };

      return (
        <div className="flex flex-wrap gap-2">
          {q.options.map((o) => (
            <Chip
              key={o.value}
              selected={picks.includes(o.value)}
              disabled={!!q.maxPicks && picks.length >= q.maxPicks && !picks.includes(o.value)}
              onClick={() => toggle(o)}
            >
              {o.label}
            </Chip>
          ))}
        </div>
      );
    }

    case "scale": {
      const steps = Array.from({ length: q.max - q.min + 1 }, (_, i) => q.min + i);

      return (
        <div>
          <div className="flex flex-wrap gap-2">
            {steps.map((n) => (
              <Chip key={n} selected={value === n} onClick={() => onChange(n)}>
                {n}
              </Chip>
            ))}
          </div>
          <p className="mt-1.5 flex justify-between text-2xs text-muted-foreground">
            <span>{q.minLabel}</span>
            <span>{q.maxLabel}</span>
          </p>
        </div>
      );
    }

    case "money":
      return (
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={q.max[currencyFor(country)]}
          placeholder={currencyFor(country) === "NGN" ? "Amount in ₦" : "Amount in $"}
          value={typeof value === "number" ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        />
      );

    case "text":
      return (
        <Textarea
          rows={3}
          maxLength={q.maxLength}
          placeholder={q.placeholder}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "grid": {
      const rows = value && typeof value === "object" && !Array.isArray(value) ? value : {};

      return (
        <div className="space-y-3">
          {q.rows.map((row) => (
            <div key={row.value}>
              <p className="text-sm text-foreground">{row.label}</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {q.columns.map((col) => (
                  <Chip
                    key={col.value}
                    selected={rows[row.value] === col.value}
                    onClick={() => onChange({ ...rows, [row.value]: col.value })}
                  >
                    {col.label}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }
  }
}
