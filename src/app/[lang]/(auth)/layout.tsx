"use client";

import Link from "@/i18n/navigation";
import Logo from "@/components/shared/Logo";
import { useDictionary } from "@/i18n/DictionaryProvider";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useDictionary();
  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-200 via-cream-50 to-brand-50">
      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
        <Link
          href="/"
          className="group mb-8 inline-block"
          aria-label={t.header.logoAria}
        >
          <Logo
            className="transition-transform duration-300 group-hover:scale-[1.04]"
            markClassName="h-20 w-auto select-none"
            wordmarkClassName="select-none text-4xl text-brown-dark"
          />
        </Link>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
