import { redirect } from 'next/navigation';

/** Entrada do editor: cai na subtela Páginas. */
export default async function EditorEntrada({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/editar/${id}/paginas`);
}
