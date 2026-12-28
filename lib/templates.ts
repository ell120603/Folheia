import { Page, Theme, THEME_PRESETS } from './types';
import { uid } from './store';

/**
 * Modelos iniciais por segmento. São só ponto de partida: tema, fonte e
 * páginas de exemplo coerentes com o negócio — tudo editável depois.
 */
export interface SegmentTemplate {
  id: string;
  name: string;
  hint: string;
  themeName: string;
  exampleTitle: string;
  exampleSubtitle: string;
  pages: () => Page[];
}

function themeByName(name: string): Theme {
  const preset = THEME_PRESETS.find((p) => p.name === name) ?? THEME_PRESETS[0];
  return { ...preset.theme };
}

export function templateTheme(t: SegmentTemplate): Theme {
  return themeByName(t.themeName);
}

const capa = (title: string, description: string): Page => ({
  id: uid(), type: 'capa', title, description, imageMode: 'contain', coverLayout: 'classica', titleSize: 'm',
});
const item = (p: Partial<Page> & { title: string }): Page => ({
  id: uid(), type: 'produto', description: '', imageMode: 'contain', ...p,
});
const contato = (description: string, ctaLabel = 'Pedir pelo WhatsApp'): Page => ({
  id: uid(), type: 'texto', title: 'Fale com a gente', description, imageMode: 'contain', ctaLabel,
});

export const SEGMENTS: SegmentTemplate[] = [
  {
    id: 'generico', name: 'Genérico', hint: 'Para qualquer negócio',
    themeName: 'Branco clean', exampleTitle: 'Meu catálogo', exampleSubtitle: 'Produtos e ofertas',
    pages: () => [
      capa('Meu catálogo', 'Produtos e ofertas para você'),
      item({ title: 'Produto em destaque', description: 'Descrição curta do produto.', priceFrom: 'R$ 100,00', price: 'R$ 79,90', badge: 'Oferta' }),
      contato('Faça seu pedido pelo WhatsApp e receba onde estiver.'),
    ],
  },
  {
    id: 'beleza', name: 'Beleza & cosméticos', hint: 'Salões, cosméticos, perfumaria',
    themeName: 'Preto & Ouro', exampleTitle: 'Catálogo de beleza', exampleSubtitle: 'Ofertas da semana',
    pages: () => [
      capa('Ofertas da semana', 'Beleza e autoestima com preço especial'),
      item({ title: 'Kit tratamento capilar', description: 'Promoção válida para pix, dinheiro ou cartão.', priceFrom: 'R$ 310,00', price: 'R$ 230,00' }),
      contato('Faça seu pedido pelo WhatsApp ou Instagram. Não cobramos taxa de entrega.'),
    ],
  },
  {
    id: 'moda', name: 'Moda & acessórios', hint: 'Roupas, calçados, bolsas',
    themeName: 'Grafite urbano', exampleTitle: 'Nova coleção', exampleSubtitle: 'Moda para todos os dias',
    pages: () => [
      capa('Nova coleção', 'Peças novas toda semana'),
      item({ title: 'Camiseta premium', description: 'Algodão penteado, modelagem confortável.', priceFrom: 'R$ 89,90', price: 'R$ 59,90', badge: 'P · M · G · GG' }),
      item({ title: 'Tênis urbano', description: 'Solado leve, várias cores.', price: 'R$ 199,90', badge: '34 ao 43' }),
      contato('Peça pelo WhatsApp e prove em casa. Troca fácil em até 7 dias.'),
    ],
  },
  {
    id: 'comida', name: 'Comida & delivery', hint: 'Restaurantes, lanchonetes, doces',
    themeName: 'Vermelho apetite', exampleTitle: 'Cardápio', exampleSubtitle: 'Peça e receba em casa',
    pages: () => [
      capa('Cardápio', 'Feito na hora, entregue rapidinho'),
      item({ title: 'Prato do dia', description: 'Acompanha arroz, feijão, salada e farofa.', price: 'R$ 24,90', badge: 'Serve 1 pessoa' }),
      item({ title: 'Combo família', description: 'Para 4 pessoas, com refrigerante 2L.', priceFrom: 'R$ 119,90', price: 'R$ 99,90', badge: 'Mais pedido' }),
      contato('Peça pelo WhatsApp. Entrega grátis no bairro em pedidos acima de R$ 50.'),
    ],
  },
  {
    id: 'joias', name: 'Joias & relógios', hint: 'Joalherias, semijoias, relojoaria',
    themeName: 'Preto & Ouro', exampleTitle: 'Coleção exclusiva', exampleSubtitle: 'Brilho que dura',
    pages: () => [
      capa('Coleção exclusiva', 'Peças selecionadas para você'),
      item({ title: 'Colar banhado a ouro 18k', description: 'Garantia de 1 ano no banho.', priceFrom: 'R$ 249,00', price: 'R$ 189,00', badge: 'Garantia 1 ano' }),
      contato('Atendimento pelo WhatsApp. Parcelamos no cartão.', 'Chamar no WhatsApp'),
    ],
  },
  {
    id: 'casa', name: 'Casa & móveis', hint: 'Móveis, decoração, utilidades',
    themeName: 'Verde natural', exampleTitle: 'Catálogo casa', exampleSubtitle: 'Sua casa do seu jeito',
    pages: () => [
      capa('Sua casa, seu jeito', 'Móveis e decoração com entrega rápida'),
      item({ title: 'Sofá 3 lugares', description: 'Tecido linho, estrutura em madeira maciça.', priceFrom: 'R$ 2.499,00', price: 'R$ 1.899,00', badge: '2,10 m de largura' }),
      contato('Peça pelo WhatsApp. Montagem inclusa na cidade.', 'Pedir orçamento'),
    ],
  },
  {
    id: 'servicos', name: 'Serviços', hint: 'Oficinas, clínicas, autônomos',
    themeName: 'Azul confiança', exampleTitle: 'Nossos serviços', exampleSubtitle: 'Qualidade e confiança',
    pages: () => [
      capa('Nossos serviços', 'Atendimento com hora marcada'),
      item({ title: 'Serviço principal', description: 'O que está incluso e quanto tempo leva. Preço sob consulta.', badge: 'Com agendamento' }),
      item({ title: 'Serviço completo', description: 'Pacote completo com garantia do serviço.', badge: 'Garantia inclusa' }),
      contato('Peça um orçamento sem compromisso pelo WhatsApp.', 'Pedir orçamento'),
    ],
  },
];
