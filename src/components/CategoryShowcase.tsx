import Image from "next/image";
import Link from "next/link";
import { categories } from "@/data/categories";
import { getCategoryCoverImage } from "@/lib/categoryImages";
import { Container } from "./ui/Container";
import { SectionHeading } from "./ui/SectionHeading";

export function CategoryShowcase() {
  return (
    <section className="section-padding scroll-mt-20">
      <Container>
        <SectionHeading
          eyebrow="Ассортимент"
          title="Выберите категорию"
          description="От постельного белья до столового текстиля — всё из льна и хлопка"
          action={
            <Link href="/catalog" className="text-sm link-underline">
              Весь каталог →
            </Link>
          }
        />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/catalog?category=${cat.id}`}
              className="group relative overflow-hidden rounded-2xl border border-linen-200/80 bg-white shadow-card transition-all duration-200 hover:border-sage-300 hover:shadow-lift"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-linen-100">
                <Image
                  src={getCategoryCoverImage(cat.id)}
                  alt=""
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                  sizes="(max-width: 768px) 50vw, 16vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-linen-900/75 via-linen-900/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="font-serif text-sm leading-snug text-white sm:text-base">
                    {cat.name}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
