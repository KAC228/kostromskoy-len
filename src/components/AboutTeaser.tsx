import Image from "next/image";
import Link from "next/link";
import { brand } from "@/data/brand";
import { Container } from "./ui/Container";
import { ButtonLink } from "./ui/Button";

const aboutImage =
  "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&q=80";

export function AboutTeaser() {
  return (
    <section className="section-padding bg-linen-100/50 border-y border-linen-200/60 scroll-mt-20">
      <Container>
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
          <div className="relative">
            <div className="absolute -inset-3 rounded-3xl border border-linen-200/80 bg-linen-50" aria-hidden />
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-image">
              <Image
                src={aboutImage}
                alt="Натуральный текстиль в интерьере"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <p className="absolute -bottom-4 left-6 rounded-full bg-white px-4 py-2 text-xs font-medium text-linen-700 shadow-card border border-linen-200/80">
              {brand.legal.city}
            </p>
          </div>
          <div>
            <p className="eyebrow">О бренде</p>
            <h2 className="mt-2 font-serif text-2xl md:text-3xl lg:text-4xl text-linen-900 leading-tight">
              Производство в Костроме
            </h2>
            <p className="mt-5 text-linen-600 leading-relaxed">{brand.about.story}</p>
            <ul className="mt-6 space-y-3">
              {brand.values.slice(0, 3).map((v) => (
                <li key={v} className="flex gap-3 text-sm text-linen-700">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sage-500" />
                  {v}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/about">Читать историю</ButtonLink>
              <Link href="/catalog" className="inline-flex items-center text-sm link-underline py-3">
                В каталог →
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
