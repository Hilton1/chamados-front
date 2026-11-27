# Fluxo de ponta a ponta — CondoCheck

Validado em 04/10/2026 no modo mock, navegando com cada perfil (desktop e celular). Regras de tela em [../lib/perfil.ts](../lib/perfil.ts); dados de exemplo em [../lib/mocks/store.ts](../lib/mocks/store.ts).

## 1. Quem acessa e como entra

| Quem | Como a conta nasce | O que vê ao entrar |
|---|---|---|
| **Administradora** (equipe) | Primeira pessoa vem do seed do back; as demais a administradora cadastra em **Cadastros → Pessoas** marcando "Faz parte da administradora" | Painel com tudo |
| **Síndico, fiscal, zelador** | Administradora cadastra em **Cadastros → Pessoas** (e-mail + WhatsApp + vínculos condomínio/perfil) e manda o **convite** (WhatsApp ou texto copiado). A pessoa cria a conta em `/cadastro` com o mesmo e-mail (senha ou Google) | Painel do perfil ativo |
| **Prestador — autocadastro** | Cria a conta em `/cadastro`; sem cadastro, cai em `/cadastro/prestador` (empresa, CPF/CNPJ, quem atende, **WhatsApp**, região, tipos de serviço, nota fiscal) | "Cadastro em análise" até a administradora aprovar |
| **Prestador — pela administradora** | **Prestadores → Cadastrar prestador** (mesmos dados + e-mail). Já entra aprovado; recebe o convite | Mural |

**Uma conta por pessoa.** Os vínculos guardam o perfil por condomínio (ex.: Marta é fiscal no Palmeiras e síndica no Solar do Farol). O **menu do usuário → "Atuando como"** troca o perfil ativo; menu, painel e listas mudam de escopo. A escolha fica no navegador e vai para a API no cabeçalho `X-Perfil`.

Pessoa ou prestador **desativado** vê "Acesso desativado". Pessoa sem nenhum vínculo e que não é da administradora também.

## 2. Cadastros (administradora)

| Tela | Rota | O que faz |
|---|---|---|
| Condomínios | `/admin/condominios` | Lista, cria e edita: dados, CNPJ, endereço, **localizar no mapa** (OpenStreetMap), ativo/inativo, **quem aprova as propostas** (pessoa vinculada ou a própria administradora) e lista de pessoas vinculadas com atalho "Vincular pessoa" |
| Pessoas | `/admin/pessoas` | Lista com busca e filtro por condomínio. Cria e edita: nome, e-mail, WhatsApp, "faz parte da administradora", **vínculos (condomínio + perfil, um perfil por condomínio)**, ativo (soft delete). Mostra o convite enquanto a pessoa não entrou |
| Tipos de serviço | `/admin/tipos-servico` | Cria e edita: nome, **uso interno** (só a administradora abre ordens de serviço), **zelador pode abrir**, ativo. Mostra quantos prestadores atendem cada tipo |
| Prestadores | `/prestadores` | Busca, filtro por situação (aguardando aprovação, ativos, inativos) e por tipo. Detalhe com contato (WhatsApp clicável), atuação, desempenho. Ações: **aprovar** autocadastro (exige nota fiscal), **recusar**/**desativar** com motivo e **reativar** (soft delete), **editar**, **cadastrar** |

Proteções: e-mail e CPF/CNPJ não repetem; não dá para desativar nem desvincular quem é o aprovador de um condomínio (troque o aprovador antes); o aprovador precisa ser pessoa ativa vinculada ao condomínio; condomínio novo começa com a administradora aprovando.

## 3. Ciclo da ordem de serviço

```
Abertura ─▶ Recebendo propostas ─▶ Em aprovação ─▶ Em execução ─▶ Concluída ─▶ Avaliação
                 ▲      │ (administradora transfere)     │ (prestador anexa NF, se exigida)
                 └──────┘ reprovada                       └▶ conclusão com comprovante de pagamento
Cancelada: administradora, síndico ou aprovador, em qualquer etapa antes da conclusão
```

| Etapa | Quem | Tela | Regras |
|---|---|---|---|
| Abrir ordem de serviço | Administradora, síndico, fiscal, zelador | `/ordens/nova` | **Vários tipos de serviço** por ordem de serviço (zelador só os liberados; uso interno só administradora), urgência e prazo, local, fotos (opcional), **exigir nota fiscal (sim/não)**, formulário para o prestador (opcional; não para zelador) |
| Propor | Prestador aprovado e ativo | `/mural`, `/mural/[id]` | Mural mostra ordens de serviço abertas de **qualquer** tipo que ele atende, com o selo "Exige nota fiscal". Valor, início, duração; formulário preenchido é obrigatório se a ordem de serviço tiver formulário. Editar/cancelar até a aprovação |
| Comparar e transferir | Administradora | `/ordens/[id]/comparar` | Aviso abaixo de 3 propostas. **Transferir para aprovação** de quem o condomínio definiu |
| Aprovar direto | Administradora, **quando ela é a aprovadora do condomínio** | idem | Não há transferência para si mesma: "Aprovar proposta" direto de "Recebendo propostas" |
| Aprovar / reprovar | **A pessoa definida no condomínio** (qualquer perfil) | comparar e detalhe (barra fixa no celular) | Aprovar recusa as demais de uma vez (a confirmação diz quantas). Reprovar (motivo opcional) devolve a ordem de serviço para a administradora |
| Contato | Gestores (administradora, síndico, aprovador) | detalhe | Botão do WhatsApp com mensagem pronta |
| Nota fiscal | Prestador aprovado | `/propostas/[id]` | Se a ordem de serviço exige, a conclusão fica travada até a NF ser anexada (aviso no detalhe e no painel) |
| Concluir | Gestores | detalhe | **Comprovante de pagamento obrigatório** (PDF ou foto) no próprio diálogo de conclusão |
| Avaliar | Gestores | `/ordens/[id]/avaliar` | Nota 1–5 + comentário, uma por ordem de serviço |

O prestador acompanha tudo em `/propostas` (e vê o comprovante de pagamento quando a ordem de serviço é concluída). O painel de cada perfil mostra, na coluna **Atenção**, o que espera por ele (decisão de aprovação, NF pendente, conclusão, avaliação, ordens de serviço sem propostas).

## 4. Catálogo de demonstração (mock)

No menu do usuário, **"Entrar como"** troca de pessoa sem recarregar (o que um perfil faz aparece para o outro) e **"Atuando como"** troca o perfil ativo. Recarregar a página volta tudo ao estado abaixo.

**Condomínios:** Residencial Jardim das Palmeiras (aprova: **Carlos**, síndico) e Edifício Solar do Farol (aprova: **a própria administradora**; Marta é a síndica).
**Pessoas:** Yasmin (administradora) · Carlos (síndico do Palmeiras) · Marta (fiscal no Palmeiras e síndica no Solar) · Antônio (zelador do Palmeiras) · Raimundo (prestador Eletro Silva: elétrica e infraestrutura).

| Ordem de serviço | Condomínio | Situação | O que mostra |
|---|---|---|---|
| #101 | Palmeiras | Recebendo propostas · urgente | 2 de 3 propostas (aviso de mínimo) |
| #102 | Palmeiras | Em aprovação · urgente | Carlos aprova ou reprova; proposta do Raimundo "Em aprovação" |
| #103 | Palmeiras | Recebendo | Raimundo já enviou (editar proposta); aberta pela fiscal |
| #104 | Palmeiras | Recebendo · sem propostas | **Formulário** para devolver; exige NF; Raimundo envia a primeira |
| #105 | Palmeiras | Em execução | **NF pendente**: conclusão travada; Raimundo precisa anexar |
| #108 | Palmeiras | Recebendo · 3 propostas | Aberta pelo zelador |
| #110 | Palmeiras | Recebendo | **Reprovada** pelo Carlos (motivo); admin transfere outra; Raimundo vê "não aprovada" |
| #111 | Palmeiras | Em execução | **Não exige NF**: conclui direto com o comprovante; Raimundo "não selecionada" |
| #112 | Palmeiras | Em execução | **NF anexada** pelo Raimundo: pronta para concluir |
| #113 | Palmeiras | Concluída · avaliada | NF + comprovante de pagamento + avaliação 5 |
| #114 | Palmeiras | Concluída · sem avaliação | Aberta pelo zelador; Carlos/admin avaliam |
| #115 | Palmeiras | Cancelada | Raimundo vê "Ordem de serviço cancelada" |
| #116 | Palmeiras | Recebendo · urgente | Raimundo **cancelou** a proposta e pode reenviar |
| #117 | Palmeiras | Recebendo · sem propostas | Jardinagem, aberta pelo zelador |
| #118 | Palmeiras | Em aprovação | Limpeza do zelador esperando o Carlos |
| #119 | Palmeiras | Em execução | Jardinagem do zelador, sem exigir NF |
| #120 | Palmeiras | Cancelada | Do zelador |
| #109 | Solar | Recebendo · 3 propostas | **Administradora aprova direto** (sem transferir) |
| #123 | Solar | Recebendo · sem propostas · urgente | Infraestrutura no mural do Raimundo |
| #124 | Solar | Recebendo · sem propostas | **TI (uso interno)**: só a administradora abre |
| #121 | Solar | Em execução | NF pendente |
| #125 | Solar | Em execução | NF anexada: Marta (síndica) ou admin concluem |
| #106 | Solar | Concluída · sem avaliação | NF + pagamento; serviço do Raimundo |
| #122 | Solar | Concluída · avaliada | Piscina, avaliação 4 |
| #107 | Solar | Cancelada | — |

**O que cada pessoa encontra:**

| Pessoa | Vê | Pode agir em |
|---|---|---|
| Yasmin (administradora) | Todas | Transferir (#101, #103, #104, #108, #110, #116, #117), aprovar direto (#109), concluir (#111, #112, #119, #125; #105 e #121 travadas pela NF), avaliar (#106, #114), cancelar |
| Carlos (síndico, aprova no Palmeiras) | Todas do Palmeiras | Aprovar/reprovar (#102, #118), concluir, avaliar (#114), cancelar |
| Marta como síndica (Solar) | Todas do Solar | Concluir (#125), avaliar (#106), cancelar; não aprova (quem aprova é a administradora) |
| Marta como fiscal (Palmeiras) | Todas do Palmeiras | Só acompanha e abre ordens de serviço |
| Antônio (zelador) | As 6 que abriu (#108, #114, #117–#120), uma em cada situação | Só acompanha e abre ordens de serviço de Limpeza/Jardinagem |
| Raimundo (prestador) | Mural: #103, #104, #109, #110, #116, #123 · Propostas: #102, #105, #106, #111–#113, #115, #125 | Enviar (#104 com formulário, #123), editar (#103, #109), reenviar (#116), anexar NF (#105) |

**Roteiro sugerido para a apresentação:** Yasmin aprova o autocadastro "Piscinas Azul" e transfere a #110 → Carlos aprova a #102 → Raimundo anexa a NF da #105 → Carlos conclui a #105 com o comprovante e avalia → Yasmin aprova direto a #109 → Marta alterna para fiscal e abre uma ordem de serviço.

## 5. Ainda não coberto (decidir ou fazer depois)

- **E-mail de convite automático:** hoje o convite vai por WhatsApp/texto copiado (sem serviço de e-mail na v1).
- **"Minha conta" para pessoas** (trocar nome/telefone sozinho): hoje só a administradora edita. O prestador já tem "Meu cadastro".
- **Escolher condomínio no filtro da lista de ordens de serviço** quando a pessoa atua em vários com o mesmo perfil (hoje o card mostra o nome do condomínio).
- **Paginação no servidor** dos cadastros (a lista de ordens de serviço já pagina na API desde 27/11/2026).
- **Fotos reais** (hoje hachurado "foto N" no mock).
- Premissas com a PO: prazo padrão do urgente; prestador pode anexar comprovação depois de concluída; quem avalia quando o aprovador é zelador/fiscal (hoje: gestores, incluindo o aprovador).
