import { Breadcrumb, type BreadcrumbItem } from "./Breadcrumb";
import { Container } from "./ui/Container";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  breadcrumbs,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  children?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <Container className="relative py-10 md:py-14">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumb items={breadcrumbs} />
        )}
        {eyebrow && (
          <p className={`eyebrow ${breadcrumbs ? "mt-5" : ""}`}>{eyebrow}</p>
        )}
        <div className="mt-3 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-serif text-3xl md:text-4xl lg:text-headline text-linen-900 leading-tight text-balance">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-4 text-lg text-linen-600 leading-relaxed">{subtitle}</p>
            )}
          </div>
          {children && <div className="shrink-0">{children}</div>}
        </div>
        <div className="mt-8 h-px w-16 bg-sage-400 rounded-full" aria-hidden />
      </Container>
    </div>
  );
}
