# SITE_DESIGN.md: padrão visual oficial do site FSKATE GAMES

> **Aviso para o Anti-Gravity e outros agentes:** este é o padrão visual oficial do site. Ele foi aprovado pelo Matheus em 06/12/2026.
> **Não altere a aparência do site** (cores, fontes, layout, imagens, espaçamentos, ordem das seções) sem aprovação explícita do Matheus.
> A aparência é responsabilidade do Claude (tema "Site FSKATEGAMES"). O Anti-Gravity continua cuidando de todo o resto: deploy, conteúdo dinâmico, integrações e funcionalidades. Se uma funcionalidade nova precisar de mudança visual, siga este padrão e peça aprovação ao Matheus antes.

## Arquivos que seguem este padrão
- `app/page.tsx`: página inicial
- `app/efootball/page.tsx`: página FSKATE eFootball
- `components/fskate/Shell.tsx`: header, rodapé e fontes usados pela home e pela página do eFootball
- `components/fskate/Reveal.tsx`: animação de entrada ao rolar a página
- `components/fskate/HeroCarousel.tsx`: carrossel do hero
- `components/fskate/fskate-home.css`: todo o CSS da home, isolado dentro de `.fsk`, então não afeta as outras páginas
- `public/fskate/*.webp`: logo, recortes dos personagens e capas dos vídeos
- `components/fskate/Cards.tsx`: cards de vídeo e de publicação
- Páginas internas no mesmo padrão (dez/2026): `/videos`, `/tutoriais`, `/promocoes`, `/noticias`, `/categoria/*`, `/post/*`, `/busca`, `/coop`, `/sobre`, `/contato`, `/termos`, `/privacidade` e o widget `/widget/coop`
- Painel `/admin-fskate` e `/admin-login`: `app/admin-fskate/admin.css` (classe `.adm`), mesmas cores, fontes e botões

Refactor de 06/12/2026 (pedido do Matheus): admin, Co-op, vídeos e tutoriais foram refeitos neste padrão. Toda escrita no banco passa por rotas de servidor (`/api/admin/*`, `/api/coop`), nunca direto do navegador.

## Direção
Minimalista, com fundo carvão neutro. O vermelho é só destaque. As imagens ficam sempre nas cores originais, sem duotone e sem filtro vermelho.

## Cores
| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#121212` | Fundo principal |
| `--bg2` | `#171717` | Faixas alternadas |
| `--card` | `#1e1e1e` | Cards e links |
| `--red` | `#d1262e` | **Somente** círculo do hero, botões primários e barra do carrossel |
| `--red2` | `#e5393f` | Hover do vermelho |
| `--soft` | `#cfcfcf` | Texto secundário |
| `--mut` | `#9c9c9c` | Texto apagado |

## Tipografia
- Títulos: **Bebas Neue**
- Texto: **Montserrat**
- Não usar outras fontes.

## Componentes
- Raio de borda: 16px
- Botões em pílula com altura de 48px: primário vermelho, secundário com contorno
- Espaçamentos em múltiplos de 8px
- Logo oficial: skatista neon em cima de um controle, recolorido em vermelho

## Estrutura (nesta ordem)
1. Header fixo: logo, "FSKATE GAMES", nav (Sobre, Vídeos, Tutoriais, Promoções, Notícias, eFootball, Co-op) e botão "Inscreva-se"
2. Hero em carrossel com 4 slides. Cada slide tem um círculo vermelho e um recorte PNG em cor original:
   - 01: FSKATE GAMES (avatar no skate)
   - 02: RE clássico em HD (Claire)
   - 03: Lives de terror (Wesker)
   - 04: eFootball ao vivo (avatar)
3. Sobre: logo e frase de apresentação, mais "✝ Jesus te ama!"
4. Vídeos: 3 destaques automáticos do canal (recomendados escolhidos no admin primeiro, depois os mais novos) e o botão "Ver todos" (`/videos`)
5. **FSKATE eFootball**: categoria integrada ao FSKATE GAMES, com link para o TikTok @fskategames. **Obrigatória e nunca remover.**
6. Comunidade: botão LivePix e links para YouTube, TikTok (@fskategames), Twitch, Discord, Spotify e Downloads. Sem botão flutuante de WhatsApp no site; única exceção aprovada pelo Matheus em 14/12/2026: link do **Grupo de Promoções Gamer no WhatsApp** (`https://chat.whatsapp.com/HnAF7ZhnXpo1JzDxIvlRs3`) dentro da página dedicada `/promocoes`.
7. Rodapé

## Animações
- Hero: o texto sobe, o círculo aparece e o personagem flutua devagar
- Seções: entram suavemente ao rolar (classe `.rv`)
- Hover: botões e cards sobem 2 a 4px
- Se o aparelho estiver com "reduzir movimento" ligado, as animações são desligadas

## Conteúdo
- Vídeos: feed RSS público do canal (channelId `UChfZu49uB7Nf8PnzxkSXoXg`), atualizado a cada 30 min. Título com "tutorial" vai para Tutoriais.
- Publicações têm dois tipos: notícia e tutorial. Tutorial = post com a tag `tutorial`; o link do YouTube fica em `source_url` e aparece embutido no topo.

## O que não fazer
- Fundo vermelho em blocos grandes
- Fotos em duotone ou filtradas de vermelho
- Cards ou escudo grande do eFootball
- Fontes, cores ou estilos de botão novos fora deste padrão
