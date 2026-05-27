import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  primary:
    "bg-sage-600 text-white hover:bg-sage-700 border border-transparent",
  secondary:
    "bg-white/80 text-sage-800 border border-sage-200 hover:bg-sage-50 backdrop-blur-sm",
  ghost: "bg-transparent text-sage-700 border border-transparent hover:bg-linen-100",
  vk: "bg-[#0077FF] text-white hover:bg-[#0066dd] border border-transparent",
} as const;

type Variant = keyof typeof variants;

type BaseProps = {
  variant?: Variant;
  className?: string;
  children: React.ReactNode;
};

function classes(variant: Variant, className: string) {
  return [
    "inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-medium transition-all duration-200 ease-out active:scale-[0.98]",
    variants[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function ButtonLink({
  variant = "primary",
  className = "",
  href,
  ...props
}: BaseProps & ComponentProps<typeof Link>) {
  return (
    <Link href={href} className={classes(variant, className)} {...props} />
  );
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: BaseProps & ComponentProps<"button">) {
  return <button type="button" className={classes(variant, className)} {...props} />;
}
