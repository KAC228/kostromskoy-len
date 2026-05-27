import { brand } from "@/data/brand";
import { Container } from "./ui/Container";
import { SectionHeading } from "./ui/SectionHeading";

export function CareSection() {
  return (
    <section className="py-14 md:py-16">
      <Container>
        <SectionHeading
          eyebrow="Материалы"
          title="Уход за изделиями"
          description="Натуральный лён и хлопок служат долго при простом уходе"
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {brand.care.map((item) => (
            <div key={item.title} className="surface-card p-5">
              <h3 className="font-serif text-lg text-sage-800">{item.title}</h3>
              <p className="mt-2 text-sm text-linen-600 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
