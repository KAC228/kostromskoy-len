import { CareSection } from "@/components/CareSection";
import { ValuesStrip } from "@/components/ValuesStrip";
import { brand } from "@/data/brand";
import { Container } from "@/components/ui/Container";

export const metadata = { title: "О нас" };

const storyQuote =
  brand.about.story.length > 120
    ? `${brand.about.story.slice(0, 117)}…`
    : brand.about.story;

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-linen-200/60 bg-linen-50/40">
        <Container className="py-12 md:py-16">
          <p className="eyebrow">История</p>
          <blockquote className="mt-4 max-w-3xl">
            <p className="font-serif text-2xl md:text-3xl text-linen-800 leading-snug">
              «{storyQuote}»
            </p>
          </blockquote>
          <h1 className="mt-8 font-serif text-3xl text-linen-900">О бренде</h1>
          <p className="mt-2 text-linen-600">Производство, ценности и забота о вашем доме</p>
        </Container>
      </section>

      <ValuesStrip />

      <Container className="max-w-3xl py-12 prose-linen">
        <p className="text-lg">{brand.about.story}</p>
        <p className="mt-6">{brand.about.production}</p>

        <h2>Как мы общаемся</h2>
        <p>{brand.tone.voice}</p>
        <ul>
          {brand.tone.principles.map((p) => (
            <li key={p}>• {p}</li>
          ))}
        </ul>

        <details className="mt-12 rounded-2xl border border-linen-200 bg-white/60 p-5">
          <summary className="cursor-pointer text-sm font-medium text-linen-800">
            Реквизиты
          </summary>
          <p className="mt-4 text-sm text-linen-500">
            {brand.legal.entity}, {brand.legal.city}. ИНН {brand.legal.inn}
          </p>
        </details>
      </Container>
      <CareSection />
    </>
  );
}
