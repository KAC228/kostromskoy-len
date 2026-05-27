"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { trackOutbound, type OutboundChannel } from "@/lib/analytics";

type Props = ComponentProps<typeof Link> & {
  channel: OutboundChannel;
  trackLabel?: string;
};

export function TrackedLink({
  channel,
  trackLabel,
  onClick,
  href,
  ...rest
}: Props) {
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        trackOutbound(channel, trackLabel ?? String(href));
        onClick?.(e);
      }}
    />
  );
}

type AnchorProps = ComponentProps<"a"> & {
  channel: OutboundChannel;
  trackLabel?: string;
};

export function TrackedAnchor({
  channel,
  trackLabel,
  onClick,
  href,
  ...rest
}: AnchorProps) {
  return (
    <a
      href={href}
      {...rest}
      onClick={(e) => {
        trackOutbound(channel, trackLabel ?? href);
        onClick?.(e);
      }}
    />
  );
}
