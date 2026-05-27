import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <Container className="flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-serif text-8xl text-linen-200 leading-none">404</p>
      <h1 className="mt-4 font-serif text-3xl text-linen-900">Страница не найдена</h1>
      <p className="mt-3 max-w-md text-linen-600">
        Возможно, ссылка устарела. Перейдите в каталог или на главную.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">На главную</ButtonLink>
        <ButtonLink href="/catalog" variant="secondary">
          Каталог
        </ButtonLink>
      </div>
      <Link href="/contacts" className="mt-6 text-sm link-underline">
        Нужна помощь? Контакты →
      </Link>
    </Container>
  );
}
