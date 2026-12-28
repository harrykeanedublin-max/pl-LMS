import type { ComponentProps } from "react";

export default function Field({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-ink">{label}</span>
      <input
        required
        {...input}
        className="rounded-md border border-line px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-forest"
      />
      {hint && <span className="text-xs text-sub">{hint}</span>}
    </label>
  );
}

export function SubmitButton({ pending, busy, children }: { pending: boolean; busy: string; children: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 rounded-md bg-forest text-cream py-2 text-sm font-medium hover:bg-forest-dark disabled:opacity-50"
    >
      {pending ? busy : children}
    </button>
  );
}
