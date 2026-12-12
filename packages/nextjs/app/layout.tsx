import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "./styles.css";
import { AppShell } from "~~/components/AppShell";

export const metadata = {
  title: "HashStorage · Реестр документов",
  description: "Проверка и регистрация SHA-256 в блокчейне Ethereum",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
