'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Catalog } from '@/lib/types';

/**
 * Compartilhar o catálogo: QR Code do link público (gerado no cliente,
 * baixar PNG), compartilhar no WhatsApp com texto pronto e copiar link.
 */
export default function ShareQr({ catalog }: { catalog: Catalog }) {
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined'
    ? `${window.location.origin}/c/${catalog.slug}` : `/c/${catalog.slug}`;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    QRCode.toDataURL(url, { width: 640, margin: 2 })
      .then((data) => { if (alive) setQr(data); })
      .catch(() => { if (alive) setQr(''); });
    return () => { alive = false; };
  }, [open, url]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copie o link do catálogo:', url);
    }
  }

  const shareText = `Confira o catálogo ${catalog.title}: ${url}`;

  return (
    <>
      <button type="button" className="btn btn-small" onClick={() => setOpen(true)}>
        QR Code / compartilhar
      </button>
      {open && (
        <div className="popup-backdrop" onClick={() => setOpen(false)}>
          <div className="popup-janela popup-cartao popup-tam-m share-box"
            role="dialog" aria-modal="true" aria-label={`Compartilhar ${catalog.title}`}
            onClick={(e) => e.stopPropagation()}>
            <button type="button" className="popup-fechar" aria-label="Fechar"
              title="Fechar" onClick={() => setOpen(false)}>×</button>
            <h3>{catalog.title}</h3>
            {qr
              // eslint-disable-next-line @next/next/no-img-element
              ? <img className="share-qr" src={qr} alt={`QR Code de ${url}`} />
              : <p className="hint">Gerando QR Code…</p>}
            <code className="share-url">{url}</code>
            {catalog.status !== 'publicado' && (
              <p className="hint">Este catálogo está em rascunho: publique para o link funcionar para o cliente.</p>
            )}
            <div className="share-actions">
              {qr && (
                <a className="btn btn-small btn-primary" href={qr}
                  download={`qrcode-${catalog.slug}.png`}>
                  Baixar QR (PNG)
                </a>
              )}
              <a className="btn btn-small" target="_blank" rel="noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}>
                Compartilhar no WhatsApp
              </a>
              <button type="button" className="btn btn-small" onClick={copyLink}>
                {copied ? 'Copiado ✓' : 'Copiar link'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
