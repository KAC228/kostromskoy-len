export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "default",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  align?: "default" | "center";
}) {
  const centered = align === "center";

  return (
    <div
      className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${
        centered ? "sm:flex-col sm:items-center sm:text-center" : ""
      }`}
    >
      <div className={`max-w-2xl ${centered ? "mx-auto" : ""}`}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2
          className={`font-serif text-2xl md:text-3xl lg:text-4xl text-linen-900 text-balance ${
            eyebrow ? "mt-2" : ""
          }`}
        >
          {title}
        </h2>
        {description && (
          <p className="mt-3 text-linen-600 leading-relaxed md:text-lg">{description}</p>
        )}
        <div
          className={`mt-4 h-0.5 w-12 rounded-full bg-sage-400/80 ${
            centered ? "mx-auto" : ""
          }`}
          aria-hidden
        />
      </div>
      {action && <div className={`shrink-0 ${centered ? "mt-2" : ""}`}>{action}</div>}
    </div>
  );
}
