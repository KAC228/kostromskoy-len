import { PageHeader } from "./PageHeader";

/** @deprecated Prefer PageHeader — kept for existing pages */
export function PageHero({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return <PageHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />;
}
