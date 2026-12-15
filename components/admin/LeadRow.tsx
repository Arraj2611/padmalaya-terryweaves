import Link from "next/link";
import type { Due, Lead } from "@/lib/admin/leads-model";
import Avatar from "./Avatar";
import { IChevron } from "./icons";
import LinkBusy from "./LinkBusy";
import { DueBadge, HotBadge } from "./ui";

/** One tappable lead line: avatar, name, who and where, when it's due. */
export default function LeadRow({ l, due, href }: { l: Lead; due: Due; href?: string }) {
  const name = l.company || l.contact || "(no name)";
  return (
    <li>
      <Link className={`lrow ${l.flag ? "is-flag" : ""}`} href={href || `/admin/leads/${l.id}`}>
        <Avatar name={name} />
        <span className="lrow-txt">
          <b>{name}</b>
          <small>{[l.company ? l.contact : "", l.city].filter(Boolean).join(" · ") || l.segment}</small>
        </span>
        <span className="lrow-tags">
          <HotBadge l={l} />
          <DueBadge due={due} date={l.nextFollowUp} />
        </span>
        <LinkBusy />
        <IChevron className="lrow-go" size={18} />
      </Link>
    </li>
  );
}
