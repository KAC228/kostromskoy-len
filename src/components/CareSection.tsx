import { brand } from "@/data/brand";
import { Container } from "./ui/Container";
import { SectionHeading } from "./ui/SectionHeading";

const icons = ["01", "02", "03"];

export function CareSection() {
  return (
    <section className="section-padding scroll-mt-20">
      <Container>
        <SectionHeading
          eyebrow="Материалы"
          title="Уход за изделиями"
          description="Натуральный лён и хлопок служат долго при простом уходе"
          align="center"
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {brand.care.map((item, i) => (
            <article
              key={item.title}
              className="relative overflow-hidden rounded-2xl border border-linen-200 bg-white p-6 md:p-7 shadow-card transition hover:border-sage-200 hover:shadow-lift"
            >
              <span className="font-serif text-3xl text-linen-200">{icons[i]}</span>
              <h3 className="mt-2 font-serif text-xl text-sage-800">{item.title}</h3>
              <p className="mt-3 text-sm text-linen-600 leading-relaxed">{item.text}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
