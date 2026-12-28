import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Folheia — catálogos folheáveis para o seu negócio',
  description: 'Crie, personalize e compartilhe catálogos digitais folheáveis com link próprio e estatísticas de visualização. Para qualquer negócio.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
