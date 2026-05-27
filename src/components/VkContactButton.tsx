"use client";

import { brand } from "@/data/brand";
import { TrackedAnchor } from "./TrackedLink";

type Props = {
  label?: string;
  trackLabel?: string;
  className?: string;
  variant?: "primary" | "secondary";
};

export function VkContactButton({
  label = "Написать в сообщество VK",
  trackLabel,
  className = "",
  variant = "primary",
}: Props) {
  const base =
    variant === "primary"
      ? "bg-[#0077FF] text-white hover:opacity-90"
      : "border border-[#0077FF] text-[#0077FF] bg-white hover:bg-blue-50";

  return (
    <TrackedAnchor
      channel="vk"
      trackLabel={trackLabel}
      href={brand.links.vk}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex justify-center items-center rounded-full px-6 py-3 text-sm font-medium transition ${base} ${className}`}
    >
      {label}
    </TrackedAnchor>
  );
}
