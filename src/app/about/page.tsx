import React from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { assetPath } from '@/lib/paths';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <div className="space-y-4 max-w-3xl">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">О бренде</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink leading-tight">
          «Дом да Лён»: честный костромской лён и тепло семейного дела
        </h1>
        <p className="text-base sm:text-lg text-muted leading-relaxed">
          Кострома веками славится льняным ткачеством. Мы продолжаем эту традицию без
          компромиссов по составу: в наших изделиях используется настоящий лён, а не дешёвые
          смесовые имитации под его видом.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center rounded-card bg-milk border border-sand p-6 sm:p-8">
        <div className="aspect-[4/3] rounded-btn overflow-hidden bg-oat">
          <img
            src={assetPath('/store/quilts.webp')}
            alt="Льняные одеяла и пледы Дом да Лён"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="space-y-4">
          <h2 className="font-serif text-3xl font-medium text-ink">Как мы работаем</h2>
          <ul className="space-y-3 text-sm text-ink/90">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-sage shrink-0 mt-0.5" />
              <span>
                <strong>Собственные линейки для сна:</strong> наши одеяла, подушки и ключевые
                комплекты постельного белья отшиваются специально для нас по проверенным лекалам.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-sage shrink-0 mt-0.5" />
              <span>
                <strong>Тщательный отбор для зала:</strong> скатерти, полотенца, пледы и домашний
                текстиль отбираем лично, проверяя плотность нити, швы и аккуратность отделки.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-sage shrink-0 mt-0.5" />
              <span>
                <strong>Прямые цены и своя упаковка:</strong> заказываете напрямую у бренда, а
                каждый заказ уезжает в нашей фирменной упаковке.
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="rounded-card bg-oat/60 border border-sand p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
        <img
          src={assetPath('/cats/cat-about.webp')}
          alt="Рыжий кот Дом да Лён с рулоном натурального льна"
          className="w-32 sm:w-36 h-auto object-contain shrink-0"
        />
        <div className="space-y-2">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink">
            Почему на логотипе рыжий кот
          </h2>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Коты — тихая философия нашей семьи и бренда. Они не терпят синтетики, сразу чувствуют
            натуральное тепло и всегда устраиваются на самом мягком льняном одеяле. Поэтому именно
            рыжий кот с цветком льна стал нашим символом уюта.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/catalog" className="px-6 py-3 rounded-btn bg-terracotta text-milk text-sm font-medium">
          Перейти в каталог
        </Link>
        <Link href="/store" className="px-6 py-3 rounded-btn bg-milk border border-sand text-ink text-sm font-medium">
          Адрес магазина в Костроме
        </Link>
      </div>
    </div>
  );
}
