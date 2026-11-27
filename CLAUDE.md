# CLAUDE.md — Frontend (CondoCheck)

Este repositório é o **frontend**. A API (Express) vive em outro repositório (`back`); regras de negócio completas, modelo de dados e endpoints estão no `CLAUDE.md` de lá. Aqui ficam telas, UX e integração.

## 1. O que é o projeto

**CondoCheck** — plataforma para uma **administradora de condomínios** unir ordens de serviço de manutenção e marketplace de prestadores.
Ciclo: **ordem de serviço → propostas → comparação → transferência (admin) → aprovação ou reprovação (aprovador do condomínio) → WhatsApp → nota fiscal (se exigida) → conclusão com comprovante de pagamento → avaliação**.

**Fluxo completo por perfil, cadastros e roteiro de teste: [docs/fluxo.md](docs/fluxo.md).**

**Vocabulário (feedback do professor, 01 e 04/10/2026):**
- **Ordem de serviço** por extenso em toda a interface (**nunca a sigla "OS"**; feminino: "a ordem de serviço foi concluída"), nunca "chamado". Só a barra inferior do celular usa o rótulo curto "Ordens". Código: `Ordem`, `listOrdens`, rotas `/ordens`, `/ordens/nova`.
- **Prestador de serviço**, nunca "fornecedor". Código: `Prestador`/`PRESTADOR`.
- A administradora **transfere para aprovação** (`TRANSFERIDA`, selo "Em aprovação"), não "indica".
- **Tipos de serviço** (Elétrica, Piscina…) são cadastrados pela administradora; no código continuam `Categoria`.

## 2. Stack e decisões

| Camada | Escolha |
|---|---|
| Framework | **Next.js 16** (App Router) + React 19 + TypeScript `strict` |
| Estilo | **Tailwind CSS v4** com tokens semânticos em `app/globals.css` + componentes próprios em `components/ui` (`cva` + `tailwind-merge`); fonte **Geist** |
| Autenticação | **Clerk** (`@clerk/nextjs` v7): e-mail + senha **e Google**, com **telas próprias** |
| Dados | `lib/services.ts` (mock ⇄ API) + TanStack Query |
| Formulários | react-hook-form + Zod 4 |
| Mapa | Embed do **OpenStreetMap** (sem chave de API) |
| Deploy | **Vercel**, disparado pelo **GitHub Actions** |

Decisões importantes:
- **Next 16:** `middleware.ts` virou **`proxy.ts`**. Antes de mexer em APIs do Next, leia `node_modules/next/dist/docs/` (ver `AGENTS.md`); `PageProps`/`LayoutProps` são tipos globais gerados (`npx next typegen`).
- **Login próprio, sem `<SignIn />` do Clerk.** Usa a API "future" do Clerk (`signIn.password()`, `signIn.sso()`, `finalize()`). Toda a integração está em [components/auth/flows.ts](components/auth/flows.ts).
- Login por **celular/SMS não existe** (plano Pro do Clerk + tarifa por SMS). O celular é só dado de contato do prestador (WhatsApp). Alternativa gratuita avaliada: **código por e-mail** (ver `back/CLAUDE.md`, seção 6) — não implementada.
- O **perfil do usuário não vem do Clerk**: vem de `GET /me` (`MeApi`: `administradora`, `vinculos[{ condominio, perfil }]`, `prestador`). **Uma conta por pessoa** com perfil **por condomínio**; o front escolhe o **perfil ativo** ([lib/contexto.ts](lib/contexto.ts), menu "Atuando como") e manda no cabeçalho `X-Perfil`. `useMe()` devolve `Me` com `perfil` e `condominios` do perfil ativo. **Quem autoriza é sempre a API**.
- **Quem aprova** as propostas é definido **por condomínio** (`condominio.aprovador`: uma pessoa vinculada, de qualquer perfil, ou `null` = a própria administradora). Regra única em `ehAprovador`/`acoesOrdem` ([lib/perfil.ts](lib/perfil.ts)).
- **Mesmo design para todos os perfis** (RNF11): muda menu e permissões, não o layout.
- **Privacidade no mapa:** o front **nunca** arredonda nem esconde coordenadas — mostra o que a API entrega em `ordem.localizacao` (`precisao: EXATA | APROXIMADA`). Prestador só recebe a exata depois de aprovado.

## 3. Direção visual — "Grafite + limão"

Escolhida após 3 rodadas (a versão bege/serifada foi reprovada por parecer antiga). Base: pesquisa com screenshots reais de Linear, Vercel, Attio, Catalyst, Geist, QuintoAndar, Airbnb, Nubank, Cora e outros (as capturas ficam em `docs/referencias/`, fora do Git). Tokens em [app/globals.css](app/globals.css); capturas atuais em [docs/previas/](docs/previas/).

| Item | Definição |
|---|---|
| Fonte | **Geist** (texto e títulos, peso 600, espaçamento −0,02em) + Geist Mono só no protocolo (`#101`). Valores e datas em Geist com `tabular-nums` (classe `font-num`); a Mono quebra "R$" em colunas estreitas |
| Neutros | Fundo `#F5F6F7`, superfície `#FFFFFF`, borda `#E2E5E9`, tinta `#0E1116`, texto secundário `#59616B` |
| Marca | **Grafite** `#0E1116` nos botões e no logo |
| Destaque | **Limão `#C8F31D`**, **sempre preenchimento com texto grafite**, nunca como cor de texto. Usado no botão principal da tela (`variant="accent"`), no "+" do celular, no selo do melhor critério e no segmento atual do andamento |
| Alerta | Vermelho `#C7322B` **só** para urgente e erro. É a única peça sólida em cor de alerta |
| Situações | Aberto `#1B5FD1`, aguardando `#9A5B00`, em execução `#087680`, concluído `#177A3C`, cancelado `#5B636E` |
| Formas | Botões e campos 10 px, cartões 12 px; **pílulas** só em filtros, selo de situação, chips e controle segmentado; sem sombra decorativa, bordas de 1 px |

### Padrões de interface (origem entre parênteses)
- **Situação:** ponto colorido + texto nas listas; pílula translúcida no detalhe (Untitled UI, Geist).
- **Filtros e urgência:** pílulas e controle segmentado (QuintoAndar, Uber). Nada de abas sublinhadas.
- **Formulários no celular:** campo em caixa, rótulo pequeno em cima e valor grande embaixo (`<Field box>`, QuintoAndar).
- **Ação principal fixa no rodapé** no celular (`<BarraAcao>`), acima da barra de navegação: "Aprovar · R$ …", "Enviar proposta", "Continuar", "Falar no WhatsApp" (QuintoAndar).
- **Confirmações em bottom sheet** no celular e janela centralizada no desktop (`<ConfirmButton>` sobre `<dialog>` nativo; Airbnb).
- **Nova ordem de serviço:** blocos de tipo de serviço com ícone, **seleção múltipla** (Uber/Thumbtack), urgência em controle segmentado, 2 passos.
- **Cadastros:** linhas dentro de um cartão (`Linhas`, sem tabela), selo de situação (`Selo`), filtros em pílula (`Chip`), formulários em cartões com a coluna de ações à direita; edição curta em janela (`Dialogo`).
- **Painel:** resumo em chips clicáveis que levam à lista já filtrada (`/ordens?aba=urgentes`), fila "Precisa de você agora" e avisos; sem faixa de KPIs.

### Layout aprovado pela PO (canvas de telas)
A PO aprovou um canvas de telas ([artifact](https://claude.ai/artifact/XN8fwzJNZbvvkdsMRtrLX7), criado em 17/09, **antes da entrevista**). Adotamos o **layout** dele — cores e fontes seguem as nossas —, e o que não foi portado está registrado abaixo.

| Tela do canvas | Onde está | Como ficou |
|---|---|---|
| Chamados abertos (hoje "Ordens de serviço") | `/ordens` e painel `/` | **Cards** (`OrdemCard`): urgência + local, título, "aberto há … · N propostas", **menor valor** e botão **Comparar** à direita; sem propostas = card apagado com "Sem propostas". Busca + filtro de situação + chips de categoria, **paginação de 5 em 5** (`Paginacao`). Sem tabelas e sem faixas |
| Comparar propostas | `/ordens/[id]/comparar` | Uma **coluna-cartão por prestador**: selos (Melhor custo · Mais rápido · Melhor nota · Sem histórico), nota e nº de serviços, valor, disponível, execução e botão. Melhor custo com borda grafite. Banner escuro do WhatsApp no fim. No celular vira carrossel |
| Avaliar prestador | `/ordens/[id]/avaliar` | Formulário à esquerda (5 quadrados de estrela, comentário) e **painel escuro** à direita com o **histórico do prestador** (média, serviços por categoria, prazo cumprido, último serviço) |
| Mural do prestador | `/mural` | Faixa escura de saudação com as especialidades, título "Ordens de serviço abertas · N na sua área" e cards espaçados (urgência + "há X", título, local, rodapé com propostas e "Enviar proposta ›") |
| Enviar proposta | `/mural/[id]` | **Não alterada** (a PO pediu para manter) |

Não portado do canvas, por decisão pendente: nome **"Meridiano"** (o produto se chama **CondoCheck**, definido em [lib/brand.ts](lib/brand.ts)); aviso "você recebe um aviso quando abrir um chamado" (a v1 não tem notificações); nome do condomínio e bloco no mural (o prestador só vê bairro/cidade até ser aprovado); raio "Maceió · 15 km"; "Aceitar proposta" direto pela empresa (aqui a administradora **transfere** e o síndico **aprova**); faixas de tempo de execução na proposta (fica como estava).

### Regras
- Cores **sempre por token** (`bg-accent`, `text-ink-soft`, `border-line`, `rounded-card`…), nunca `slate-*`/`indigo-*` etc.
- Ícones só em navegação e ações; metadados são texto.
- Textos específicos e coloquiais ("Vazamento na garagem do bloco B"); sem "ticket", "dashboard", "submeter".
- Não usar: gradientes, cartões idênticos em faixa, raios ≥ 16 px, sombras suaves decorativas, roxo/índigo.
- Modo escuro: **não implementado** (a direção comporta: grafite `#0B0D10`, cartões `#14171B`, limão como destaque).

## 4. Estado atual

Tudo com dados **mock** (a API ainda não existe). Fluxo validado de ponta a ponta em 04/10/2026 ([docs/fluxo.md](docs/fluxo.md)).

| Tela | Rota | Perfis |
|---|---|---|
| Entrar / Criar conta / Esqueci minha senha / Retorno do Google | `/entrar`, `/cadastro`, `/entrar/esqueci-senha`, `/sso-callback` | público |
| Autocadastro do prestador | `/cadastro/prestador` | conta Clerk sem cadastro (quem já tem cadastro volta para o início) |
| Painel (chips de resumo, "Precisa de você agora"/"Esperando sua aprovação", coluna **Atenção** por perfil) | `/` | ADMIN, SINDICO, FISCAL, ZELADOR (prestador é redirecionado ao mural) |
| Lista de ordens de serviço (cards, busca, situação, tipo, paginação na API) | `/ordens` | idem |
| Nova ordem de serviço (2 passos; vários tipos; exigir NF; fotos; formulário) | `/ordens/nova` | idem (zelador: só tipos liberados; uso interno: só ADMIN) |
| Detalhe da ordem de serviço (andamento, aprovador, mapa, propostas, **nota fiscal**, **pagamento**, comprovação, histórico) | `/ordens/[id]` | idem |
| Comparar propostas (transferir / aprovar direto / aprovar e reprovar) | `/ordens/[id]/comparar` | ADMIN, SINDICO, aprovador |
| Avaliar prestador | `/ordens/[id]/avaliar` | ADMIN, SINDICO, aprovador |
| Mural, detalhe e proposta | `/mural`, `/mural/[id]` | PRESTADOR |
| Minhas propostas e serviço aprovado (**anexar NF**, comprovação, ver pagamento) | `/propostas`, `/propostas/[id]` | PRESTADOR |
| Meu cadastro | `/meu-cadastro` | PRESTADOR |
| Prestadores (lista, detalhe, aprovar, desativar/reativar, cadastrar, editar) | `/prestadores`, `/prestadores/novo`, `/prestadores/[id]`, `/prestadores/[id]/editar` | ADMIN (SINDICO só consulta) |
| Cadastros: condomínios, pessoas, tipos de serviço | `/admin/condominios`, `/admin/pessoas`, `/admin/tipos-servico` | ADMIN |

Pendências conhecidas: ver [docs/fluxo.md §5](docs/fluxo.md#5-ainda-não-coberto-decidir-ou-fazer-depois).

Ações na ordem de serviço (regra em `acoesOrdem`, [lib/perfil.ts](lib/perfil.ts)). "Gestor" = ADMIN, SINDICO do condomínio ou o aprovador:
- `ABERTO`: ADMIN **transfere para aprovação**; se a aprovadora do condomínio é a própria administradora, ADMIN **aprova direto**. Gestores cancelam.
- `AGUARDANDO_APROVACAO`: o **aprovador** aprova (as demais propostas são recusadas de uma vez) ou **reprova** (motivo opcional; volta para `ABERTO`).
- `EM_EXECUCAO`: WhatsApp; prestador anexa **nota fiscal** (obrigatória se `exigeNotaFiscal`); gestores **concluem anexando o comprovante de pagamento** (travado enquanto faltar a NF exigida).
- `CONCLUIDO`: gestores avaliam (nota 1–5 + comentário).

## 5. Estrutura

```
app/
  layout.tsx                  # fonte Geist, ClerkProvider (exceto mock), QueryProvider
  (publico)/                  # entrar, cadastro, cadastro/prestador, sso-callback
  (app)/                      # shell autenticado (sidebar / bottom nav)
    page.tsx (painel), ordens/, mural/, propostas/ (+ [id]), meu-cadastro/, prestadores/,
    admin/ (layout com abas: condominios/, pessoas/, tipos-servico/)
proxy.ts                      # clerkMiddleware; públicas: /entrar, /cadastro, /sso-callback
components/
  ui/                         # button, field, card, extras (ConfirmButton com `extra`/`confirmDisabled`, BarraAcao, estrelas),
                              # escolha (ChipsMulti, SimNao, Alternar), lista (Chip, Selo, Busca, Linhas), dialogo, convite
  app-shell/                  # shell.tsx (sidebar, bottom nav, menu), me-gate.tsx (useMe)
  auth/                       # parts, flows (Clerk/mock), sign-in/up, cadastro prestador
  ordem/                      # badges, ordem-card, mural-item, ordem-detalhe, comparar-propostas, avaliar-prestador,
                              # linha-do-tempo, comprovacoes (comprovação e NF), mural-detalhe, servico-prestador,
                              # arquivos (ListaArquivos + EscolherArquivos), decisao-aprovacao, concluir-ordem
  prestador/                  # prestador-form (autocadastro, administradora, meu cadastro), detalhe, selo, salvar
  admin/                      # condominio-form, pessoa-form (+ páginas de edição)
  mapa.tsx                    # embed OpenStreetMap (EXATA/APROXIMADA)
lib/
  use-acoes.ts                # mutações da ordem de serviço (transferir, aprovar, reprovar, concluir, cancelar, avaliar)
  contexto.ts                 # perfil ativo (uma conta, vários perfis) + header X-Perfil
  convite.ts                  # texto e link de WhatsApp do convite
  arquivos.ts                 # tipos/tamanho aceitos por tipo de anexo (espelha o CHECK do banco)
  services.ts                 # ÚNICO ponto de acesso a dados (mock ⇄ API)
  api.ts · mocks/store.ts · perfil.ts · queries.ts · format.ts · env.ts · brand.ts · utils.ts
types/index.ts                # tipos espelhando a API
docs/previas/                 # capturas atuais das telas
docs/referencias/             # referências baixadas (fora do Git)
```

Convenções: telas só falam com `lib/services.ts` (nunca `fetch` direto); domínio em português, infra em inglês; commits em Conventional Commits. Nome do produto: **CondoCheck**; nome e tagline em [lib/brand.ts](lib/brand.ts).

## 6. Responsividade

Mobile-first. Prestadores e fiscais usam o celular; a administradora usa o computador; há tablets.

| Largura | Navegação | Conteúdo |
|---|---|---|
| `< md` (celular) | Barra superior + **barra inferior** com botão central "+" limão (nova ordem de serviço) e **ação principal fixa** acima dela | Cards empilhados; propostas em **carrossel**; chips de categoria com rolagem horizontal |
| `md` (tablet) | **Rail lateral só com ícones** | Card da ordem de serviço em linha (valor e botão à direita); propostas em **grade** |
| `lg+` (desktop) | **Sidebar completa** | Painel com coluna lateral de avisos; detalhe com painel de andamento fixo; comparação com até 4 colunas |

Regras: alvos de toque ≥ 44 px; campos com 16 px no celular (evita zoom do iOS); `viewport-fit=cover` + `env(safe-area-inset-*)` nas barras fixas; `min-h-dvh`; testar em 390, 820 e 1366 px de largura.

## 7. Regras de UX vindas da entrevista

- **Urgente = imediato:** selo vermelho "Urgente", borda lateral e ordenação no topo.
- **Foto é opcional**, com incentivo no passo 2 da nova ordem de serviço. Validação no cliente: JPG/PNG, até 5 MB, máx. 6. Fotos grandes são **reduzidas no navegador** antes do envio (JPEG, até 1920 px, [lib/imagem.ts](lib/imagem.ts)), em todo upload de imagem.
- **Disponibilidade** obrigatória e visível na proposta e na comparação.
- **Menos de 3 propostas:** aviso no painel, no card da lista ("faltam N para o mínimo"), no detalhe e na tela de comparar.
- **Comparação** em cartões, com selos de melhor custo, mais rápido e melhor nota; prestador sem avaliações recebe o selo "Sem histórico".
- **Privacidade (LGPD):** prestador vê só bairro/cidade e região aproximada antes de ser aprovado; avaliações não mostram o condomínio avaliador.
- **Comprovação** (fotos/PDF, até 5 MB) é opcional e só existe para o prestador aprovado.
- **Formulário para o prestador** (feedback do professor): ADMIN/SINDICO/FISCAL anexam no passo 2 (PDF/DOCX/XLSX, máx. 3). O prestador baixa na caixa da proposta e **só envia a proposta com o arquivo preenchido**; a administradora e o síndico veem o arquivo devolvido em cada cartão da comparação.
- **Reprovar** só a proposta transferida; aprovar dispensa reprovar uma por uma.
- **Nota fiscal:** quem abre decide se a ordem de serviço exige. Mural mostra o selo "Exige nota fiscal"; o prestador aprovado anexa em `/propostas/[id]`; a conclusão trava até lá.
- **Comprovante de pagamento** é obrigatório para concluir (anexado no diálogo de conclusão) e fica visível para o prestador.
- **Soft delete** em tudo: pessoa, prestador, condomínio e tipo de serviço são desativados, nunca apagados.
- Ações irreversíveis (aprovar, reprovar, cancelar, concluir) pedem confirmação em bottom sheet (`ConfirmButton`, com `extra` para campos como o motivo).
- Português do Brasil; datas `pt-BR`; valores em BRL.

## 8. Autenticação e integração com a API

- `proxy.ts`: rotas privadas exigem sessão (`auth.protect()`); `/cadastro/prestador` **não** é pública.
- Cliente HTTP ([lib/api.ts](lib/api.ts)): `Authorization: Bearer <token da sessão>`; o token é registrado por `ApiAuthBridge`. Erros da API: `{ erro: { codigo, mensagem } }` → `ApiError`.
- `MeGate` chama `GET /me`: sucesso → `useMe()` com perfil ativo; **404** → `/cadastro/prestador`; prestador `PENDENTE` → "cadastro em análise"; **403** ou cadastro inativo → "acesso desativado"; falha de rede → "tentar novamente" (a API no Render free pode levar ~1 min para acordar).
- Guarda de rota por perfil em `rotaPermitida` (lib/perfil.ts).
- Contrato esperado da API: as funções de [lib/services.ts](lib/services.ts) são a especificação (rota, corpo e resposta tipados por `types/index.ts`). Principais: `GET /ordens/:id` (com `categorias[]`, `exigeNotaFiscal`, `notasFiscais`, `comprovantesPagamento`, `condominio.aprovador`); uploads de 1 arquivo por requisição em `/ordens/:id/anexos`, `/formularios`, `/comprovacoes`, `/notas-fiscais`; `PATCH /ordens/:id/concluir` em multipart com `comprovantes`; `POST /ordens/:id/transferir|aprovar|reprovar`; cadastros em `/categorias`, `/condominios`, `/pessoas`, `/prestadores` (+ `/aprovar`, `/desativar`, `/reativar`, `/me`).

### Configurar o Clerk (dashboard)
1. Criar aplicação; em **User & Authentication**: habilitar **Email address** + **Password**; **desligar** Phone number.
2. **Social connections → Google** (o plano Hobby inclui até 3 conexões sociais; em desenvolvimento o Clerk fornece credenciais de teste).
3. Copiar as chaves para `.env.local`.
4. **Paths:** `/entrar`, `/cadastro` (já no `.env.example`).
5. Manter a proteção anti-bot ativa (o formulário inclui `<div id="clerk-captcha" />`).

## 9. Ambiente local

```bash
cp .env.example .env.local
npm install
npm run dev                      # http://localhost:3000 (use -p 3100 se a porta estiver ocupada)
```

- **Modo mock** (`NEXT_PUBLIC_MOCK=true`, padrão do `.env.example`): sem Clerk nem API. Qualquer login entra; o **menu do usuário** tem "Entrar como" (troca a pessoa **sem recarregar**, para seguir o fluxo entre perfis) e "Atuando como" (perfil ativo). Dados em memória, reiniciam ao recarregar a página. **Ignorado em build de produção** (`lib/env.ts`).
- **Demonstração publicada** (`NEXT_PUBLIC_DEMO=true`): a única forma de ligar o mock em **produção**, para mostrar as telas à PO (ex.: Vercel) sem Clerk nem API. Aparece a faixa "Modo demonstração" e qualquer um com o link entra sem login, então só com dados fictícios. Na Vercel: defina apenas `NEXT_PUBLIC_DEMO=true` (não precisa das chaves do Clerk nem da API) e **remova** `NEXT_PUBLIC_MOCK`. Trocar para o modo real depois = apagar `NEXT_PUBLIC_DEMO`, cadastrar as chaves do Clerk e **fazer um novo deploy**.
- **Modo real:** `NEXT_PUBLIC_MOCK=false`, chaves do Clerk e API do `back` no ar.
- O mapa precisa de internet (embed do OpenStreetMap), inclusive no mock.
- Comandos: `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## 10. Deploy e CI/CD

- **Vercel** (front). Variáveis do `.env.example` (sem `NEXT_PUBLIC_MOCK`). `NEXT_PUBLIC_API_URL` aponta para a API (Render).
- **GitHub Actions**: PR → `npm ci`, lint, typecheck, build. Push na `main` → mesmos passos + deploy com a Vercel CLI (`vercel pull` / `vercel build --prod` / `vercel deploy --prebuilt --prod`). Secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
- No backend, `FRONTEND_URL` precisa ser a URL da Vercel (CORS).

## 11. Fora de escopo (v1)

Notificações push/e-mail/SMS, login por celular, **fila offline**, "pedir ajuste" na proposta, acesso de moradores, API oficial do WhatsApp.

## 12. Premissas a confirmar com a PO

1. Prazo padrão de propostas em ordem de serviço **urgente** (a tela oferece 1/2/4/8 h, padrão 2 h).
2. Avaliador: síndico **ou** admin em nome do condomínio.
3. Aprovador pode aprovar direto de `ABERTO`, sem transferência da admin? (hoje: só quando a aprovadora é a própria administradora.)
4. Comprovação depois da conclusão: hoje o prestador ainda pode enviar em `CONCLUIDO`. Manter?

@AGENTS.md
