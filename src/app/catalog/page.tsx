import { Breadcrumb } from "@/components/Breadcrumb";
import { PageHeader } from "@/components/PageHeader";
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
      <PageHeader
        eyebrow="Ассортимент"
        title={activeCategory ? activeCategory.name : "Каталог"}
        subtitle={
          activeCategory?.description ??
          "Льняной и хлопковый текстиль для дома — выберите категорию"
        }
        breadcrumbs={[
          { label: "Главная", href: "/" },
          { label: "Каталог", href: catFilter ? "/catalog" : undefined },
          ...(activeCategory ? [{ label: activeCategory.name }] : []),
        ]}
      />

      <div className="sticky top-[3.25rem] z-30 border-b border-linen-200/60 bg-linen-50/95 backdrop-blur-md shadow-[0_1px_0_rgba(71,60,50,0.04)]">
        <Container className="py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="-mx-1 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <Link
                href="/catalog"
                className={`shrink-0 rounded-full px-4 py-2.5 text-sm border transition ${
                  !catFilter
                    ? "bg-sage-600 text-white border-sage-600 shadow-card"
                    : "border-linen-200 bg-white text-linen-700 hover:border-sage-300 hover:bg-sage-50"
                }`}
              >
                Все
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/catalog?category=${c.id}`}
                  className={`shrink-0 rounded-full px-4 py-2.5 text-sm border transition ${
                    catFilter === c.id
                      ? "bg-sage-600 text-white border-sage-600 shadow-card"
                      : "border-linen-200 bg-white text-linen-700 hover:border-sage-300 hover:bg-sage-50"
                  }`}
                >
                  {c.name}
                </Link>
              ))}
            </div>
            <p className="shrink-0 text-sm font-medium text-linen-500">
              {productCountLabel(filtered.length)}
            </p>
          </div>
        </Container>
      </div>

      <Container className="py-10 md:py-14">
        {filtered.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-linen-300 bg-linen-50/80 py-20 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-linen-400 shadow-card">
              <LinenIcon className="h-8 w-8" />
            </span>
            <p className="mt-6 font-serif text-xl text-linen-800">
              В этой категории пока пусто
            </p>
            <p className="mt-2 max-w-sm text-sm text-linen-600">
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
