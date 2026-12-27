import React from 'react';
import Link from 'next/link';
import { assetPath } from '@/lib/paths';

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
      <img
        src={assetPath('/cats/cat-404.webp')}
        alt="Рыжий кот запутался в льняном клубке"
        className="w-36 h-auto mx-auto object-contain"
      />
      <p className="text-xs uppercase tracking-[0.2em] text-muted">Страница 404</p>
      <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink">
        Кот не нашёл эту страницу
      </h1>
      <p className="text-base text-muted max-w-md mx-auto">
        Возможно, товар переехал в другой раздел или ссылка устарела. Вернитесь на главную или
        загляните в полный каталог.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          href="/"
          className="px-6 py-3 rounded-btn bg-terracotta text-milk text-sm font-medium hover:bg-terracotta-dark transition-colors"
        >
          На главную
        </Link>
        <Link
          href="/catalog"
          className="px-6 py-3 rounded-btn bg-milk border border-sand text-ink text-sm font-medium hover:bg-oat transition-colors"
        >
          Открыть каталог
        </Link>
      </div>
    </div>
  );
}
