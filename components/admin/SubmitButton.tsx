"use client";
// A submit button that answers the tap at once: it shows it's working and can't be pressed again until the save is done.
import { useFormStatus } from "react-dom";
import type { ButtonHTMLAttributes } from "react";

export default function SubmitButton({ children, busy = "Saving…", disabled, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: string }) {
  const { pending, data } = useFormStatus();
  // in a form with two buttons, only the one pressed says so
  const mine = pending && (!rest.name || data?.get(rest.name) === rest.value);
  return (
    <button {...rest} type="submit" className={`${className}${mine ? " is-busy" : ""}`} aria-disabled={pending || undefined} disabled={disabled}
      onClick={(e) => { if (pending) e.preventDefault(); }}>
      {mine ? <><i className="spin" aria-hidden="true" />{busy}</> : children}
    </button>
  );
}
