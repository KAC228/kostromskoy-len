import Link from "next/link";
import { brand } from "@/data/brand";
import { ClockIcon, PinIcon } from "./icons/LinenIcon";
import { TrackedAnchor } from "./TrackedLink";
import { Container } from "./ui/Container";
import { ButtonLink } from "./ui/Button";

function StoreMapPlaceholder() {
  return (
    <div
      className="relative h-48 w-full overflow-hidden rounded-2xl bg-linen-200 lg:h-full lg:min-h-[220px]"
      aria-hidden
    >
      <div className="absolute inset-0 bg-gradient-to-br from-sage-100/80 to-linen-200" />
      <svg
        className="absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 200 120"
        preserveAspectRatio="none"
      >
        <path d="M0 80 Q50 60 100 70 T200 65 L200 120 L0 120 Z" fill="#c9d7c9" />
        <path d="M0 90 Q80 75 200 85 L200 120 L0 120 Z" fill="#e4ebe4" />
      </svg>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sage-600 text-white shadow-lift">
          <PinIcon className="h-5 w-5" />
        </span>
        <span className="mt-1 block whitespace-nowrap rounded bg-white/90 px-2 py-0.5 text-[10px] font-medium text-linen-700 shadow-card">
          Красные ряды, 1
        </span>
      </div>
    </div>
  );
}

export function StoreBlock({ compact = false }: { compact?: boolean }) {
  const { store, links } = brand;

  const inner = (
    <div className="grid gap-8 lg:grid-cols-[1fr_280px] lg:items-stretch">
      <div className="max-w-xl">
        <p className="eyebrow">Офлайн в Костроме</p>
        <h2 className="mt-2 font-serif text-2xl md:text-3xl text-linen-900">
          Магазин «{store.name}»
        </h2>
        <p className="mt-4 flex gap-2.5 text-linen-700 leading-relaxed">
          <PinIcon className="mt-0.5 h-5 w-5 shrink-0 text-sage-600" />
          <span>{store.address}</span>
        </p>
        <p className="mt-2 flex gap-2.5 text-sm text-linen-600">
          <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-sage-600" />
          <span>{store.hours}</span>
        </p>
        <p className="mt-3 text-linen-700">
          Телефон:{" "}
          <TrackedAnchor
            channel="phone"
            href={links.phone}
            className="font-medium text-sage-700 hover:underline"
          >
            {links.phoneDisplay}
          </TrackedAnchor>
          {store.contactName && (
            <span className="text-linen-500"> · {store.contactName}</span>
          )}
        </p>
        {!compact && (
          <ul className="mt-6 space-y-2.5 text-sm text-linen-600">
            {store.highlights.map((h) => (
              <li key={h} className="flex gap-2.5">
                <span className="text-sage-600 mt-0.5" aria-hidden>
                  ✓
                </span>
                {h}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex flex-col gap-3 lg:hidden">
          <TrackedAnchor
            channel="yandex_map"
            href={store.mapYandex}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center rounded-full bg-sage-600 px-6 py-3 text-white text-sm font-medium hover:bg-sage-700 transition active:scale-[0.98]"
          >
            Маршрут в Яндекс.Картах
          </TrackedAnchor>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <StoreMapPlaceholder />
        <div className="hidden lg:flex flex-col gap-3">
          <TrackedAnchor
            channel="yandex_map"
            href={store.mapYandex}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-sage-600 px-6 py-3 text-white text-sm font-medium hover:bg-sage-700 transition active:scale-[0.98]"
          >
            Маршрут в Яндекс.Картах
          </TrackedAnchor>
          <TrackedAnchor
            channel="google_map"
            href={store.mapGoogle}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full border border-sage-200 bg-white/90 px-6 py-3 text-sage-800 text-sm font-medium hover:bg-sage-50 transition active:scale-[0.98]"
          >
            Google Maps
          </TrackedAnchor>
          {!compact && (
            <ButtonLink href="/store" variant="ghost" className="!rounded-full">
              Подробнее о магазине
            </ButtonLink>
          )}
          {compact && (
            <Link href="/store" className="text-center text-sm link-underline py-1">
              Подробнее о магазине →
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  if (compact) {
    return (
      <div className="surface-frosted p-6 md:p-8 border-sage-200/50">{inner}</div>
    );
  }

  return (
    <section className="py-14 md:py-16 border-y border-sage-200/50 bg-sage-50/60 scroll-mt-20">
      <Container>{inner}</Container>
    </section>
  );
}
