import { Container } from "./ui/Container";

export function PageHero({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="border-b border-linen-200/70 bg-white/40 backdrop-blur-sm">
      <Container className="py-12 md:py-14">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1
          className={`font-serif text-3xl md:text-4xl lg:text-[2.75rem] text-linen-900 leading-tight text-balance ${
            eyebrow ? "mt-2" : ""
          }`}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 max-w-2xl text-lg text-linen-600 leading-relaxed">
            {subtitle}
          </p>
        )}
      </Container>
    </div>
  );
}
