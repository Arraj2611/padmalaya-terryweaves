"use client";
import { useLinkStatus } from "next/link";

/** Inside a Link: a small spinner from the tap until the new page is on screen. */
export default function LinkBusy() {
  const { pending } = useLinkStatus();
  return <i className={`link-busy${pending ? " on" : ""}`} aria-hidden="true" />;
}
