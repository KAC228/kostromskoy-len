import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ProductCard } from "@/components/ProductCard";
import { ProductPageActions } from "@/components/ProductPageActions";
import { categories } from "@/data/categories";
import { getProductBySlug, getProductsByCategory, products } from "@/data/products";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

type Props = { params: Promise<{ slug: string }> };

const BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiBmaWxsPSIjZjNmZWY4Ii8+PC9zdmc+";

export async function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Товар не найден" };
  return {
    title: product.name,
    description: product.shortDescription,
  };
}

type SpecRow = { label: string; value: string };

function buildSpecs(product: NonNullable<ReturnType<typeof getProductBySlug>>): SpecRow[] {
  const rows: SpecRow[] = [];
  if (product.composition) rows.push({ label: "Состав", value: product.composition });
  if (product.sizes?.length) rows.push({ label: "Размеры", value: product.sizes.join(", ") });
  if (product.colors?.length) rows.push({ label: "Цвета", value: product.colors.join(", ") });
  if (product.care) rows.push({ label: "Уход", value: product.care });
  return rows;
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const category = categories.find((c) => c.id === product.category);
  const related = getProductsByCategory(product.category)
    .filter((p) => p.slug !== product.slug)
    .slice(0, 3);
  const specs = buildSpecs(product);

  const breadcrumbItems = [
    { label: "Главная", href: "/" },
    { label: "Каталог", href: "/catalog" },
    ...(category
      ? [{ label: category.name, href: `/catalog?category=${category.id}` }]
      : []),
    { label: product.name },
  ];

  return (
    <>
      <div className="border-b border-linen-200/60">
        <Container className="py-4">
          <Breadcrumb items={breadcrumbItems} />
        </Container>
      </div>

      <Container className="py-10">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-linen-100 shadow-image">
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover"
                priority
                placeholder="blur"
                blurDataURL={BLUR_DATA_URL}
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>

          <div>
            {category && (
              <Link
                href={`/catalog?category=${category.id}`}
                className="text-sm text-sage-700 hover:underline"
              >
                {category.name}
              </Link>
            )}
            <h1 className="mt-2 font-serif text-3xl md:text-4xl text-linen-900 text-balance">
              {product.name}
            </h1>
            <p className="price-tag mt-4">
              от {product.priceFrom.toLocaleString("ru-RU")} ₽
            </p>
            {product.priceNote && (
              <p className="mt-1 text-sm text-linen-500">{product.priceNote}</p>
            )}
            <p className="mt-6 text-linen-700 leading-relaxed">{product.description}</p>

            {specs.length > 0 && (
              <dl className="mt-8 overflow-hidden rounded-2xl border border-linen-200">
                {specs.map((row, i) => (
                  <div
                    key={row.label}
                    className={`grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 px-5 py-3.5 text-sm ${
                      i % 2 === 0 ? "bg-linen-50" : "bg-white"
                    }`}
                  >
                    <dt className="text-linen-500">{row.label}</dt>
                    <dd className="text-linen-900">{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-8 pt-8 border-t border-linen-200">
              <ProductPageActions product={product} />
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-16 pt-12 linen-divider scroll-mt-20">
            <SectionHeading title="Похожие товары" />
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
