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
| Tipos de serviço | `/admin/tipos-servico` | Cria e edita: nome, **uso interno** (só a administradora abre OS), **zelador pode abrir**, ativo. Mostra quantos prestadores atendem cada tipo |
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
| Abrir OS | Administradora, síndico, fiscal, zelador | `/ordens/nova` | **Vários tipos de serviço** por OS (zelador só os liberados; uso interno só administradora), urgência e prazo, local, fotos (opcional), **exigir nota fiscal (sim/não)**, formulário para o prestador (opcional; não para zelador) |
| Propor | Prestador aprovado e ativo | `/mural`, `/mural/[id]` | Mural mostra OS abertas de **qualquer** tipo que ele atende, com o selo "Exige nota fiscal". Valor, início, duração; formulário preenchido é obrigatório se a OS tiver formulário. Editar/cancelar até a aprovação |
| Comparar e transferir | Administradora | `/ordens/[id]/comparar` | Aviso abaixo de 3 propostas. **Transferir para aprovação** de quem o condomínio definiu |
| Aprovar direto | Administradora, **quando ela é a aprovadora do condomínio** | idem | Não há transferência para si mesma: "Aprovar proposta" direto de "Recebendo propostas" |
| Aprovar / reprovar | **A pessoa definida no condomínio** (qualquer perfil) | comparar e detalhe (barra fixa no celular) | Aprovar recusa as demais de uma vez (a confirmação diz quantas). Reprovar (motivo opcional) devolve a OS para a administradora |
| Contato | Gestores (administradora, síndico, aprovador) | detalhe | Botão do WhatsApp com mensagem pronta |
| Nota fiscal | Prestador aprovado | `/propostas/[id]` | Se a OS exige, a conclusão fica travada até a NF ser anexada (aviso no detalhe e no painel) |
| Concluir | Gestores | detalhe | **Comprovante de pagamento obrigatório** (PDF ou foto) no próprio diálogo de conclusão |
| Avaliar | Gestores | `/ordens/[id]/avaliar` | Nota 1–5 + comentário, uma por OS |

O prestador acompanha tudo em `/propostas` (e vê o comprovante de pagamento quando a OS é concluída). O painel de cada perfil mostra, na coluna **Atenção**, o que espera por ele (decisão de aprovação, NF pendente, conclusão, avaliação, OS sem propostas).

## 4. Roteiro de teste no mock

No menu do usuário, "Entrar como" troca de conta **sem recarregar**, então o que um perfil faz aparece para o outro.

1. **Yasmin (administradora):** Cadastros → Tipos de serviço → criar "Elevador"; Pessoas → nova pessoa com dois vínculos; Prestadores → aprovar "Piscinas Azul"; cadastrar um prestador; OS #109 (Solar do Farol, aprovadora = administradora) → aprovar direto.
2. **Antônio (zelador):** Nova OS mostra só Limpeza e Jardinagem.
3. **Marta:** "Atuando como" alterna entre síndica (Solar do Farol) e fiscal (Palmeiras).
4. **Carlos (aprovador do Palmeiras):** OS #102 → reprovar com motivo.
5. **Yasmin:** OS #102 → transferir outra proposta. **Carlos:** aprovar.
6. **Carlos:** OS #105 → "Marcar como concluída" travado (falta NF).
7. **Raimundo (prestador):** Propostas → #105 → anexar nota fiscal.
8. **Carlos:** OS #105 → concluir anexando o comprovante de pagamento → avaliar.

## 5. Ainda não coberto (decidir ou fazer depois)

- **E-mail de convite automático:** hoje o convite vai por WhatsApp/texto copiado (sem serviço de e-mail na v1).
- **"Minha conta" para pessoas** (trocar nome/telefone sozinho): hoje só a administradora edita. O prestador já tem "Meu cadastro".
- **"Esqueci minha senha"** (Clerk `resetPasswordEmailCode`).
- **Escolher condomínio no filtro da lista de OS** quando a pessoa atua em vários com o mesmo perfil (hoje o card mostra o nome do condomínio).
- **Paginação no servidor** da lista de OS e de cadastros.
- **Fotos reais** (hoje hachurado "foto N" no mock).
- Premissas com a PO: prazo padrão do urgente; prestador pode anexar comprovação depois de concluída; quem avalia quando o aprovador é zelador/fiscal (hoje: gestores, incluindo o aprovador).
