import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="font-serif text-4xl text-linen-900">404</h1>
      <p className="mt-4 text-linen-600">Страница не найдена</p>
      <Link href="/" className="mt-6 inline-block text-sage-700 underline">
        На главную
      </Link>
    </div>
  );
}
