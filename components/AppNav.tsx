'use client';

import Link from 'next/link';
import { IconHome, IconPlus } from '@/components/icons';

export type NavAtivo = 'inicio' | 'novo' | 'editor' | 'stats';

interface AppNavProps {
  ativo: NavAtivo;
  wide?: boolean;
  /**
   * Ação primária "+ Novo catálogo" à direita. No editor ela sai daqui:
   * a ação primária da tela é Publicar, na barra do documento.
   */
  mostrarNovo?: boolean;
  /** No editor a barra rola com a página; quem fica fixa é a do documento. */
  fixa?: boolean;
}

/**
 * Camada 1 da navegação: barra fina do app, igual em todas as telas.
 * Logo à esquerda, navegação principal enxuta (Início) e a ação
 * primária "+ Novo catálogo" à direita. O contexto de um catálogo
 * (título, Editor, Estatísticas, Ver catálogo, Publicar) mora na
 * barra do documento, logo abaixo — não compete com esta.
 */
export default function AppNav({ ativo, wide = false, mostrarNovo = true, fixa = true }: AppNavProps) {
  return (
    <header className={`app-nav${fixa ? '' : ' app-nav-solto'}`}>
      <div className={`app-nav-inner${wide ? ' wide' : ''}`}>
        <Link href="/" className="logo" aria-label="Folheia — início">Folhe<b>ia</b></Link>
        <span className="app-nav-sep" aria-hidden />
        <nav className="app-nav-links" aria-label="Navegação principal">
          <Link href="/"
            className={`app-nav-link${ativo === 'inicio' ? ' active' : ''}`}
            aria-current={ativo === 'inicio' ? 'page' : undefined}>
            <IconHome />
            <span>Início</span>
          </Link>
        </nav>
        {mostrarNovo && (
          <Link href="/novo"
            className={`btn btn-primary app-nav-novo${ativo === 'novo' ? ' active' : ''}`}
            aria-current={ativo === 'novo' ? 'page' : undefined}>
            <IconPlus />
            <span>Novo<span className="app-nav-novo-resto"> catálogo</span></span>
          </Link>
        )}
      </div>
    </header>
  );
}
