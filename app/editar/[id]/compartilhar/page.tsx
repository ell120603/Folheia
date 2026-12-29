import Editor from '@/components/Editor';

/** Subtela do editor: compartilhar (rota própria, link direto e voltar do navegador funcionam). */
export default async function EditorSecao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Editor id={id} secao="compartilhar" />;
}
