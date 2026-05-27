import { Breadcrumb } from "@/components/Breadcrumb";
import { ProductCard } from "@/components/ProductCard";
import { LinenIcon } from "@/components/icons/LinenIcon";
import { categories } from "@/data/categories";
import { products } from "@/data/products";
import Link from "next/link";
import { Container } from "@/components/ui/Container";

type Props = {
  searchParams: Promise<{ category?: string }>;
};

export const metadata = {
  title: "Каталог",
};

function productCountLabel(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} товар`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} товара`;
  return `${n} товаров`;
}

export default async function CatalogPage({ searchParams }: Props) {
  const { category: catFilter } = await searchParams;
  const filtered = catFilter
    ? products.filter((p) => p.category === catFilter)
    : products;
  const activeCategory = categories.find((c) => c.id === catFilter);

  return (
    <>
      <div className="border-b border-linen-200/60 bg-linen-50/40">
        <Container className="py-6 md:py-8">
          <Breadcrumb
            items={[
              { label: "Главная", href: "/" },
              { label: "Каталог" },
            ]}
          />
          <h1 className="mt-4 font-serif text-3xl md:text-4xl text-linen-900">Каталог</h1>
          <p className="mt-2 max-w-prose text-linen-600">
            Льняной и хлопковый текстиль для дома — выберите категорию или смотрите весь ассортимент
          </p>
        </Container>
      </div>

      <div className="sticky top-[3.25rem] z-30 border-b border-linen-200/60 bg-linen-50/95 backdrop-blur-sm">
        <Container className="py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="-mx-1 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <Link
                href="/catalog"
                className={`shrink-0 rounded-full px-4 py-2 text-sm border transition ${
                  !catFilter
                    ? "bg-sage-600 text-white border-sage-600 shadow-card"
                    : "border-linen-200 bg-white/70 text-linen-700 hover:border-sage-300"
                }`}
              >
                Все
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/catalog?category=${c.id}`}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm border transition ${
                    catFilter === c.id
                      ? "bg-sage-600 text-white border-sage-600 shadow-card"
                      : "border-linen-200 bg-white/70 text-linen-700 hover:border-sage-300"
                  }`}
                >
                  {c.name}
                </Link>
              ))}
            </div>
            <p className="shrink-0 text-sm text-linen-500">{productCountLabel(filtered.length)}</p>
          </div>
        </Container>
      </div>

      <Container className="py-10">
        {activeCategory && (
          <p className="mb-8 max-w-prose text-base text-linen-600 leading-relaxed">
            {activeCategory.description}
          </p>
        )}

        {filtered.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-linen-100 text-linen-400">
              <LinenIcon className="h-8 w-8" />
            </span>
            <p className="mt-6 font-serif text-xl text-linen-800">
              В этой категории пока пусто
            </p>
            <p className="mt-2 text-sm text-linen-600">
              Посмотрите другие разделы или весь каталог
            </p>
            <Link href="/catalog" className="mt-6 text-sm link-underline">
              Смотреть все товары →
            </Link>
          </div>
        )}
      </Container>
    </>
  );
}
