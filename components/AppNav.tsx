'use client';

import Link from 'next/link';

export type NavAtivo = 'inicio' | 'novo' | 'editor' | 'stats';

interface AppNavProps {
  ativo: NavAtivo;
  /** Contexto de um catálogo: libera Editor / Estatísticas / Ver catálogo. */
  catalogo?: { id: string; slug: string; status: 'rascunho' | 'publicado' };
  wide?: boolean;
  children?: React.ReactNode; // ações à direita (salvo, publicar…)
}

/**
 * Menu de navegação do Folheia: barra branca fixa no topo, links reais
 * para as rotas do app. No celular os links rolam na horizontal.
 */
export default function AppNav({ ativo, catalogo, wide = false, children }: AppNavProps) {
  const item = (href: string, label: string, key: NavAtivo) => (
    <Link href={href} className={`app-nav-link${ativo === key ? ' active' : ''}`}
      aria-current={ativo === key ? 'page' : undefined}>
      {label}
    </Link>
  );
  return (
    <header className="app-nav">
      <div className={`app-nav-inner${wide ? ' wide' : ''}`}>
        <Link href="/" className="logo" aria-label="Folheia — início">Folhe<b>ia</b></Link>
        <nav className="app-nav-links" aria-label="Navegação principal">
          {item('/', 'Início', 'inicio')}
          {item('/novo', 'Novo catálogo', 'novo')}
          {catalogo && item(`/editar/${catalogo.id}/paginas`, 'Editor', 'editor')}
          {catalogo && item(`/stats/${catalogo.id}`, 'Estatísticas', 'stats')}
          {catalogo && (catalogo.status === 'publicado' ? (
            <Link href={`/c/${catalogo.slug}`} className="app-nav-link">Ver catálogo</Link>
          ) : (
            <span className="app-nav-link disabled" aria-disabled="true"
              title="Publique o catálogo para o link público funcionar">
              Ver catálogo
            </span>
          ))}
        </nav>
        {children && <div className="app-nav-actions">{children}</div>}
      </div>
    </header>
  );
}
