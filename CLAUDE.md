# CLAUDE.md — Frontend (CondoCheck)

Este repositório é o **frontend**. A API (Express) vive em outro repositório (`back`); regras de negócio completas, modelo de dados e endpoints estão no `CLAUDE.md` de lá. Aqui ficam telas, UX e integração.

## 1. O que é o projeto

**CondoCheck** — plataforma para uma **administradora de condomínios** unir chamados de manutenção e marketplace de prestadores.
Ciclo: **chamado → propostas → comparação → transferência (admin) → aprovação ou reprovação (síndico) → contato via WhatsApp → conclusão (com comprovação opcional) → avaliação**.

**Vocabulário (feedback do professor, 01/10/2026):** quem atende é **prestador de serviço** (código: `Prestador`/`PRESTADOR`, rotas `/prestadores` e `/cadastro/prestador`), nunca "fornecedor". A administradora **transfere** a proposta ao síndico (`TRANSFERIDA`), não "indica".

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
- O **perfil do usuário não vem do Clerk**: vem de `GET /me`. O front usa o perfil para montar menu e telas, mas **quem autoriza é sempre a API**.
- **Mesmo design para todos os perfis** (RNF11): muda menu e permissões, não o layout.
- **Privacidade no mapa:** o front **nunca** arredonda nem esconde coordenadas — mostra o que a API entrega em `chamado.localizacao` (`precisao: EXATA | APROXIMADA`). Prestador só recebe a exata depois de aprovado.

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
- **Novo chamado:** blocos de tipo de serviço com ícone (Uber/Thumbtack), urgência em controle segmentado, 2 passos.
- **Painel:** resumo em chips clicáveis que levam à lista já filtrada (`/chamados?aba=urgentes`), fila "Precisa de você agora" e avisos; sem faixa de KPIs.

### Layout aprovado pela PO (canvas de telas)
A PO aprovou um canvas de telas ([artifact](https://claude.ai/artifact/XN8fwzJNZbvvkdsMRtrLX7), criado em 17/09, **antes da entrevista**). Adotamos o **layout** dele — cores e fontes seguem as nossas —, e o que não foi portado está registrado abaixo.

| Tela do canvas | Onde está | Como ficou |
|---|---|---|
| Chamados abertos | `/chamados` e painel `/` | **Cards** (`ChamadoCard`): urgência + local, título, "aberto há … · N propostas", **menor valor** e botão **Comparar** à direita; sem propostas = card apagado com "Sem propostas". Busca + filtro de situação + chips de categoria, **paginação de 5 em 5** (`Paginacao`). Sem tabelas e sem faixas |
| Comparar propostas | `/chamados/[id]/comparar` | Uma **coluna-cartão por prestador**: selos (Melhor custo · Mais rápido · Melhor nota · Sem histórico), nota e nº de serviços, valor, disponível, execução e botão. Melhor custo com borda grafite. Banner escuro do WhatsApp no fim. No celular vira carrossel |
| Avaliar prestador | `/chamados/[id]/avaliar` | Formulário à esquerda (5 quadrados de estrela, comentário) e **painel escuro** à direita com o **histórico do prestador** (média, serviços por categoria, prazo cumprido, último serviço) |
| Mural do prestador | `/mural` | Faixa escura de saudação com as especialidades, título "Chamados abertos · N na sua área" e cards espaçados (urgência + "há X", título, local, rodapé com propostas e "Enviar proposta ›") |
| Enviar proposta | `/mural/[id]` | **Não alterada** (a PO pediu para manter) |

Não portado do canvas, por decisão pendente: nome **"Meridiano"** (o produto se chama **CondoCheck**, definido em [lib/brand.ts](lib/brand.ts)); aviso "você recebe um aviso quando abrir um chamado" (a v1 não tem notificações); nome do condomínio e bloco no mural (o prestador só vê bairro/cidade até ser aprovado); raio "Maceió · 15 km"; "Aceitar proposta" direto pela empresa (aqui a administradora **transfere** e o síndico **aprova**); faixas de tempo de execução na proposta (fica como estava).

### Regras
- Cores **sempre por token** (`bg-accent`, `text-ink-soft`, `border-line`, `rounded-card`…), nunca `slate-*`/`indigo-*` etc.
- Ícones só em navegação e ações; metadados são texto.
- Textos específicos e coloquiais ("Vazamento na garagem do bloco B"); sem "ticket", "dashboard", "submeter".
- Não usar: gradientes, cartões idênticos em faixa, raios ≥ 16 px, sombras suaves decorativas, roxo/índigo.
- Modo escuro: **não implementado** (a direção comporta: grafite `#0B0D10`, cartões `#14171B`, limão como destaque).

## 4. Estado atual

Tudo com dados **mock** (a API ainda não existe):

| Tela | Rota | Perfis | Status |
|---|---|---|---|
| Entrar (e-mail/senha, Google, código de verificação) | `/entrar` | público | ✅ |
| Criar conta (+ código por e-mail, Google) | `/cadastro` | público | ✅ |
| Retorno do Google | `/sso-callback` | público | ✅ |
| Cadastro de prestador | `/cadastro/prestador` | usuário Clerk sem perfil | ✅ |
| Painel: chips de resumo, cards de "Precisa de você agora" e "Acompanhando", coluna **Atenção** com avisos de cada perfil (some quando vazia) | `/` | ADMIN, SINDICO, FISCAL, ZELADOR | ✅ |
| Lista de chamados em **cards**, busca, situação, categoria e **paginação** | `/chamados` | idem | ✅ |
| **Comparar propostas** (cartão por prestador) | `/chamados/[id]/comparar` | ADMIN, SINDICO | ✅ |
| **Avaliar prestador** (com histórico) | `/chamados/[id]/avaliar` | ADMIN, SINDICO | ✅ |
| Novo chamado em **2 passos** (blocos de tipo de serviço → onde, fotos e **formulário para o prestador**), mapa do condomínio | `/chamados/novo` | idem (zelador só limpeza; TI só admin) | ✅ |
| Detalhe: andamento, **mapa**, resumo das propostas (leva a Comparar), **comprovação**, **histórico** | `/chamados/[id]` | idem | ✅ |
| Mural (saudação + cards espaçados, selo "Novo") | `/mural` | PRESTADOR | ✅ |
| Detalhe do mural: enviar/editar/cancelar proposta (+ **formulário preenchido**, obrigatório se o chamado tiver formulário) + mapa **aproximado** | `/mural/[id]` | PRESTADOR | ✅ |
| Minhas propostas (em andamento / aguardando decisão / encerradas) | `/propostas` | PRESTADOR | ✅ |
| Serviço aprovado: endereço com mapa exato, Google Maps/Waze, **enviar comprovação** | `/propostas/[id]` | PRESTADOR aprovado | ✅ |
| Prestadores, Usuários, Condomínios | `/prestadores`, `/admin/*` | — | ⏳ placeholder |

Pendências conhecidas: **paginação no servidor** (hoje é feita no cliente sobre a lista já filtrada; a API deve aceitar `page`/`pageSize` e devolver `total`), **"esqueci minha senha"** (`resetPasswordEmailCode` do Clerk), login por código de e-mail (opcional), telas de administração, exibição real das fotos (hoje hachurado "foto N"; virão como URLs assinadas), tela de avaliações do prestador, modo escuro (opcional).

Ações no detalhe do chamado, por perfil e status (regra em `acoesChamado` em [lib/perfil.ts](lib/perfil.ts)):
- `ABERTO`: ADMIN **transfere** uma proposta ao síndico; ADMIN/SINDICO cancelam.
- `AGUARDANDO_APROVACAO`: SINDICO **aprova** (independe do valor; as demais propostas são recusadas de uma vez, e a confirmação diz quantas) ou **reprova** (motivo opcional; o chamado volta para `ABERTO` e a administradora transfere outra). Pela tela de Comparar ou pela barra fixa do celular (`components/chamado/decisao-sindico.tsx`).
- `EM_EXECUCAO`: **"Falar no WhatsApp"** (link `wa.me` de `GET /chamados/:id/whatsapp`; quem envia é o usuário); ADMIN/SINDICO **concluem**. O prestador aprovado pode **enviar comprovação** (opcional).
- `CONCLUIDO`: ADMIN/SINDICO **avaliam** (botão leva à tela de avaliação): **uma nota geral 1–5** + comentário.

## 5. Estrutura

```
app/
  layout.tsx                  # fonte Geist, ClerkProvider (exceto mock), QueryProvider
  (publico)/                  # entrar, cadastro, cadastro/prestador, sso-callback
  (app)/                      # shell autenticado (sidebar / bottom nav)
    page.tsx (painel), chamados/, mural/, propostas/ (+ [id]), prestadores/, admin/
proxy.ts                      # clerkMiddleware; públicas: /entrar, /cadastro, /sso-callback
components/
  ui/                         # button (accent/primary/…), field (Input/Select/Textarea/Field box), card (+PageHeader, SectionLabel), extras (ConfirmButton sheet, BarraAcao, estrelas)
  app-shell/                  # shell.tsx (sidebar, bottom nav, menu), me-gate.tsx (useMe)
  auth/                       # parts, flows (Clerk/mock), sign-in/up, cadastro prestador
  chamado/                    # badges, chamado-card (lista), mural-item, chamado-detalhe, comparar-propostas,
                              # avaliar-prestador, linha-do-tempo, comprovacoes, mural-detalhe, servico-prestador,
                              # arquivos (ListaArquivos + EscolherArquivos), decisao-sindico (aprovar/reprovar)
  mapa.tsx                    # embed OpenStreetMap (EXATA/APROXIMADA)
lib/
  use-acoes.ts                # mutações do chamado (transferir, aprovar, reprovar, concluir, cancelar, avaliar)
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
| `< md` (celular) | Barra superior + **barra inferior** com botão central "+" limão (novo chamado) e **ação principal fixa** acima dela | Cards empilhados; propostas em **carrossel**; chips de categoria com rolagem horizontal |
| `md` (tablet) | **Rail lateral só com ícones** | Card de chamado em linha (valor e botão à direita); propostas em **grade** |
| `lg+` (desktop) | **Sidebar completa** | Painel com coluna lateral de avisos; detalhe com painel de andamento fixo; comparação com até 4 colunas |

Regras: alvos de toque ≥ 44 px; campos com 16 px no celular (evita zoom do iOS); `viewport-fit=cover` + `env(safe-area-inset-*)` nas barras fixas; `min-h-dvh`; testar em 390, 820 e 1366 px de largura.

## 7. Regras de UX vindas da entrevista

- **Urgente = imediato:** selo vermelho "Urgente", borda lateral e ordenação no topo.
- **Foto é opcional**, com incentivo no passo 2 do novo chamado. Validação no cliente: JPG/PNG, até 5 MB, máx. 6.
- **Disponibilidade** obrigatória e visível na proposta e na comparação.
- **Menos de 3 propostas:** aviso no painel, no card da lista ("faltam N para o mínimo"), no detalhe e na tela de comparar.
- **Comparação** em cartões, com selos de melhor custo, mais rápido e melhor nota; prestador sem avaliações recebe o selo "Sem histórico".
- **Privacidade (LGPD):** prestador vê só bairro/cidade e região aproximada antes de ser aprovado; avaliações não mostram o condomínio avaliador.
- **Comprovação** (fotos/PDF, até 5 MB) é opcional e só existe para o prestador aprovado.
- **Formulário para o prestador** (feedback do professor): ADMIN/SINDICO/FISCAL anexam no passo 2 (PDF/DOCX/XLSX, máx. 3). O prestador baixa na caixa da proposta e **só envia a proposta com o arquivo preenchido**; a administradora e o síndico veem o arquivo devolvido em cada cartão da comparação.
- **Reprovar** só a proposta transferida; aprovar dispensa reprovar uma por uma.
- Ações irreversíveis (aprovar, reprovar, cancelar, concluir) pedem confirmação em bottom sheet (`ConfirmButton`, com `extra` para campos como o motivo).
- Português do Brasil; datas `pt-BR`; valores em BRL.

## 8. Autenticação e integração com a API

- `proxy.ts`: rotas privadas exigem sessão (`auth.protect()`); `/cadastro/prestador` **não** é pública.
- Cliente HTTP ([lib/api.ts](lib/api.ts)): `Authorization: Bearer <token da sessão>`; o token é registrado por `ApiAuthBridge`. Erros da API: `{ erro: { codigo, mensagem } }` → `ApiError`.
- `MeGate` chama `GET /me`: sucesso → `useMe()`; **404** → `/cadastro/prestador`; prestador `PENDENTE` → "cadastro em análise"; `BLOQUEADO` → bloqueio; falha de rede → "tentar novamente" (a API no Render free pode levar ~1 min para acordar).
- Guarda de rota por perfil em `rotaPermitida` (lib/perfil.ts).
- Contrato em `GET /chamados/:id`: `localizacao`, `formularios`, `comprovacoes`, `eventos`; cada proposta traz `arquivos` e `motivoRecusa` (ver `back/CLAUDE.md`). Uploads de 1 arquivo por requisição: `POST /chamados/:id/anexos` (fotos), `/formularios`, `/comprovacoes`. Proposta: `POST /chamados/:id/propostas` em `multipart/form-data` (campos + `arquivos`), que também edita. Decisão: `POST /chamados/:id/transferir`, `/aprovar`, `/reprovar` (`{ propostaId, motivo? }`).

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

- **Modo mock** (`NEXT_PUBLIC_MOCK=true`, padrão do `.env.example`): sem Clerk nem API. Qualquer login entra; o **menu do usuário** troca o perfil. Dados em memória, reiniciam ao recarregar. **Ignorado em build de produção** (`lib/env.ts`).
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

1. Prazo padrão de propostas em chamado **urgente** (a tela oferece 1/2/4/8 h, padrão 2 h).
2. Avaliador: síndico **ou** admin em nome do condomínio.
3. Síndico pode aprovar direto de `ABERTO`, sem transferência da admin? (hoje: não.)
4. Comprovação depois da conclusão: hoje o prestador ainda pode enviar em `CONCLUIDO`. Manter?

@AGENTS.md
