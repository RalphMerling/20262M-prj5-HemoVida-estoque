
# HemoVida — MS2 Estoque

Microserviço responsável pelo gerenciamento do estoque de bolsas de sangue e das transações de movimentação do sistema HemoVida.

Projeto acadêmico desenvolvido na disciplina Projeto Integrador V do curso de Análise e Desenvolvimento de Sistemas do Senac RJ.

---

## 1. Objetivo

O MS2 Estoque tem como objetivo controlar a entrada, a saída, a disponibilidade e o histórico das bolsas de sangue armazenadas no banco de sangue.

O microserviço disponibiliza uma API REST protegida por autenticação JWT e controle de acesso baseado em perfis (RBAC).

### Principais funcionalidades

- Consulta de registros do estoque.
- Consulta individual de bolsas.
- Registro de entrada de bolsas.
- Registro de saída de bolsas.
- Atualização da disponibilidade das bolsas.
- Consulta do histórico de movimentações.
- Criação e consulta de transações.
- Cancelamento de transações.
- Adição de itens às transações.
- Remoção lógica de itens.
- Consulta dos itens de uma transação.
- Exclusão administrativa de registros sem movimentações.
- Monitoramento da disponibilidade da aplicação.

---

## 2. Arquitetura do HemoVida

O sistema HemoVida utiliza uma arquitetura baseada em microserviços.

| Microserviço | Responsabilidade |
|---|---|
| MS1 — Doações | Gerenciamento de doadores, doações e bolsas |
| MS2 — Estoque | Gerenciamento do estoque e das movimentações |
| MS3 — Solicitações | Gerenciamento das solicitações hospitalares |
| MS4 — Usuários | Gerenciamento de usuários e autenticação |

O MS2 valida localmente os tokens JWT conforme o contrato de autenticação do MS4.

A comunicação direta entre os microserviços e a utilização do RabbitMQ dependem da definição dos contratos de integração.

---

## 3. Tecnologias utilizadas

| Tecnologia | Versão | Finalidade |
|---|---|---|
| Node.js | 24.x | Ambiente de execução |
| TypeScript | 6.0.3 | Linguagem de programação |
| NestJS | 12.6.3 | Framework back-end |
| Prisma | 7.10.1 | ORM e acesso ao banco |
| MySQL | 5.7.30 | Banco de dados |
| JWT | HS256 | Autenticação |
| RBAC | — | Controle de acesso |
| Infisical | — | Gerenciamento de secrets |
| Helmet | — | Segurança HTTP |
| Class Validator | — | Validação dos dados |
| Class Transformer | — | Transformação dos dados |
| Jest | 30.5.2 | Testes automatizados |
| Docker | — | Conteinerização |
| Jenkins | — | Pipeline CI/CD |
| Git e GitHub | — | Controle de versão |

As dependências relacionadas ao RabbitMQ estão instaladas, mas a implementação da mensageria permanece pendente.

---

## 4. Estrutura do projeto

```text
src/
├── auth/
│   ├── decorators/
│   ├── dto/
│   ├── guards/
│   ├── tipos/
│   ├── auth.module.ts
│   └── auth.service.ts
│
├── common/
│   ├── decorators/
│   ├── filters/
│   ├── helpers/
│   └── validators/
│
├── config/
│   └── env.validation.ts
│
├── estoque/
│   ├── dto/
│   ├── estoque.controller.ts
│   ├── estoque.module.ts
│   └── estoque.service.ts
│
├── generated/
│   └── prisma/
│
├── health/
│   ├── health.controller.ts
│   └── health.module.ts
│
├── integration/
│   ├── estoque-http.spec.ts
│   └── transacoes-http.spec.ts
│
├── prisma/
│   ├── prisma.module.ts
│   └── prisma.service.ts
│
├── transacoes/
│   ├── dto/
│   ├── transacoes.controller.ts
│   ├── transacoes.module.ts
│   └── transacoes.service.ts
│
├── app.module.ts
└── main.ts
```

### Responsabilidades das camadas

| Camada | Responsabilidade |
|---|---|
| Controller | Receber requisições HTTP |
| Service | Executar as regras de negócio |
| DTO | Validar os dados recebidos |
| Guard | Verificar autenticação e autorização |
| Module | Organizar os componentes da aplicação |
| PrismaService | Gerenciar o acesso ao banco |
| Exception Filter | Tratar exceções do Prisma |

---

## 5. Banco de dados

O microserviço utiliza um banco MySQL compartilhado pelo projeto HemoVida.

As tabelas são preexistentes e o projeto não utiliza migrations para modificar sua estrutura.

### Tabela estoque

| Campo | Descrição |
|---|---|
| estoque_id | Identificador do registro |
| estoque_data_entrada | Data de entrada da bolsa |
| estoque_data_saida | Data de saída da bolsa |
| estoque_status | Disponibilidade da bolsa |
| bolsa_id | Identificador da bolsa |

### Tabela transacao

| Campo | Descrição |
|---|---|
| transacao_id | Identificador da transação |
| transacao_tipo | Tipo da transação |
| solicitacao_id | Identificador da solicitação |
| transacao_status | Status da transação |

### Tabela transacao_item

| Campo | Descrição |
|---|---|
| transacao_item_id | Identificador do item |
| transacao_item_destino | Destino da bolsa |
| transacao_item_data_saida | Data da saída |
| transacao_item_status | Status do item |
| transacao_id | Identificador da transação |
| bolsa_id | Identificador da bolsa |
| estoque_id | Identificador do registro de estoque |

### Relacionamentos

```text
ESTOQUE (1) ─────── (N) TRANSACAO_ITEM

TRANSACAO (1) ───── (N) TRANSACAO_ITEM
```

Não executar migrations, comandos de reset ou alterações estruturais no banco compartilhado sem autorização do grupo.

---

## 6. Configuração do ambiente

As variáveis de ambiente são gerenciadas pelo Infisical.

| Variável | Finalidade |
|---|---|
| DATABASE_URL | Conexão com o banco MySQL |
| JWT_SECRET | Chave compartilhada para validação JWT |
| JWT_EXPIRES_IN | Configuração de duração dos tokens |
| PORT | Porta da aplicação |
| MS4_BASE_URL | Endereço do microserviço de usuários |
| SERVICE_KEY | Chave destinada à comunicação interna entre serviços |

### Configurações de desenvolvimento

- Ambiente Infisical: dev.
- Porta do MS2: 7503.
- As credenciais devem ser obtidas com a equipe responsável.

A variável JWT_EXPIRES_IN não substitui a validação da expiração presente no token emitido pelo MS4.

As variáveis MS4_BASE_URL e SERVICE_KEY estão previstas para a integração entre serviços. Sua presença na configuração não significa que a comunicação HTTP direta esteja implementada.

### Segurança das credenciais

- Não versionar arquivos contendo secrets.
- Não inserir credenciais diretamente no código-fonte.
- Não compartilhar tokens reais em mensagens ou documentação.
- Não registrar senhas ou chaves secretas nos logs.
- Manter as configurações de desenvolvimento e produção no Infisical.

A aplicação valida as variáveis obrigatórias durante sua inicialização.

---

## 7. Instalação e execução

### Pré-requisitos

- Node.js 24.
- npm.
- Git.
- Acesso ao repositório.
- Acesso ao Infisical.
- Acesso autorizado ao banco de dados.

### Clonar o repositório

```bash
git clone https://github.com/RalphMerling/20262M-prj5-HemoVida-estoque.git
cd 20262M-prj5-HemoVida-estoque
```

### Instalar dependências

```bash
npm ci
```

### Gerar o Prisma Client

```bash
npx infisical run --env=dev -- npm run prisma:generate
```

O Prisma Client é gerado na pasta src/generated/prisma e não deve ser versionado.

### Executar em desenvolvimento

```bash
npm run start:dev
```

### Endereço local

```text
http://localhost:7503
```

### Verificar disponibilidade

```bash
curl -i http://localhost:7503/health
```

Resposta esperada quando a aplicação e o banco estiverem disponíveis:

```json
{
  "status": "ok",
  "database": "up"
}
```

A resposta também pode apresentar informações adicionais, como o horário da verificação.

---

## 8. Autenticação e autorização

O MS2 utiliza tokens JWT assinados com o algoritmo HS256.

A emissão dos tokens é responsabilidade do MS4 Usuários.

Os tokens devem ser enviados no cabeçalho Authorization:

```http
Authorization: Bearer SEU_TOKEN
```

### Perfis reconhecidos

| Perfil | Descrição |
|---|---|
| ADMIN | Administrador |
| RECEPCAO | Recepção |
| ENFERMAGEM | Enfermagem |
| GESTOR_ESTOQUE | Gestor de estoque |
| GESTOR_DEMANDA | Gestor de demanda |
| DOADOR | Doador |

### Permissões atuais do MS2

| Operação | ADMIN | GESTOR_ESTOQUE | Demais perfis |
|---|---|---|---|
| Consultar estoque | Sim | Sim | Não |
| Registrar entrada | Sim | Sim | Não |
| Registrar saída | Sim | Sim | Não |
| Atualizar disponibilidade | Sim | Sim | Não |
| Consultar histórico | Sim | Sim | Não |
| Excluir registro do estoque | Sim | Não | Não |
| Gerenciar transações | Sim | Sim | Não |
| Health Check | Sim | Sim | Sim |

O endpoint de Health Check é público e não exige autenticação.

As permissões apresentadas correspondem à implementação atual e poderão ser revistas conforme os requisitos de integração.

### Validações do JWT

- Assinatura do token.
- Algoritmo HS256.
- Prazo de expiração.
- Identificador numérico do usuário.
- Perfil reconhecido.
- Identificador do hospital, quando informado.

---

## 9. Endpoints da API

### Estoque

| Método | Endpoint | Descrição |
|---|---|---|
| GET | /estoque | Consultar registros |
| GET | /estoque/:id | Consultar registro por ID |
| POST | /estoque/entrada | Registrar entrada |
| POST | /estoque/saida | Registrar saída |
| PUT | /estoque/:id/status | Atualizar disponibilidade |
| DELETE | /estoque/:id | Excluir registro sem movimentações |
| GET | /estoque/:id/historico | Consultar histórico |

### Transações

| Método | Endpoint | Descrição |
|---|---|---|
| GET | /transacoes | Consultar transações |
| GET | /transacoes/:id | Consultar transação |
| POST | /transacoes | Criar transação |
| PUT | /transacoes/:id/cancelar | Cancelar transação |
| POST | /transacoes/:id/itens | Adicionar item |
| DELETE | /transacoes/:id/itens/:itemId | Remover item logicamente |
| GET | /transacoes/:id/itens | Consultar itens |

### Monitoramento

| Método | Endpoint | Descrição |
|---|---|---|
| GET | /health | Verificar aplicação e banco |

Total: 15 endpoints.

---

## 10. Exemplos de requisições

Os identificadores apresentados são fictícios.

Os exemplos de escrita devem ser utilizados somente em ambientes de teste autorizados.

### Registrar entrada

POST /estoque/entrada

```json
{
  "bolsa_id": 10
}
```

### Registrar saída

POST /estoque/saida

```json
{
  "estoque_id": 1,
  "transacao_id": 12,
  "destino": "Descarte"
}
```

### Atualizar disponibilidade

PUT /estoque/1/status

```json
{
  "estoque_status": 1
}
```

### Criar transação

POST /transacoes

```json
{
  "transacao_id": 12,
  "transacao_tipo": "SAIDA_DESCARTE"
}
```

### Criar transação vinculada a uma solicitação

POST /transacoes

```json
{
  "transacao_id": 13,
  "transacao_tipo": "SAIDA_HOSPITAL",
  "solicitacao_id": 5
}
```

Os nomes dos tipos acima são exemplos. O DTO atual aceita textos de até 45 caracteres, sem uma enumeração obrigatória de tipos.

### Adicionar item

POST /transacoes/12/itens

```json
{
  "estoque_id": 1,
  "destino": "Descarte"
}
```

### Cancelar transação

PUT /transacoes/12/cancelar

Não necessita de corpo na requisição.

---

## 11. Regras de negócio atuais

### Entrada de bolsas

- Não permite cadastrar novamente uma bolsa já registrada.
- Registra automaticamente a data de entrada.
- Inicializa a bolsa como disponível.
- Utiliza isolamento Serializable.
- Realiza até três tentativas em conflitos de concorrência tratados pelo Prisma.

### Saída de bolsas

- Exige uma transação existente.
- Não permite movimentação em transação identificada como cancelada.
- Exige que a bolsa esteja disponível.
- Não permite nova saída de uma bolsa que já possui data de saída.
- Registra a data de saída.
- Atualiza a disponibilidade da bolsa.
- Cria o item da transação dentro da mesma transação do banco.

### Disponibilidade

| Código | Significado |
|---|---|
| 0 | Indisponível |
| 1 | Disponível |

Uma bolsa que possui data de saída não pode ser disponibilizada novamente pela operação de atualização de status.

### Cancelamento de transações

- Exige uma transação existente.
- Não permite cancelar novamente uma transação cancelada.
- Não permite cancelar transações com itens associados.
- Atualiza o tipo para CANCELADA.
- Atualiza o status para 0.

### Remoção de itens

- A remoção é lógica.
- O registro permanece armazenado.
- O status do item é alterado para 0.
- A remoção não devolve automaticamente a bolsa ao estoque.

### Exclusão de registros

- Permitida somente para ADMIN.
- Não permite excluir registros com movimentações associadas.

### Histórico

O histórico apresenta o registro do estoque e seus itens de movimentação associados às respectivas transações.

---

## 12. Segurança e integridade

O projeto possui os seguintes mecanismos:

- Autenticação JWT.
- Controle de acesso RBAC.
- Guards globais.
- Rotas públicas explicitamente identificadas.
- Validação de variáveis de ambiente.
- Validação de DTOs.
- Rejeição de propriedades não autorizadas.
- Cabeçalhos de segurança HTTP com Helmet.
- Tratamento centralizado de exceções do Prisma.
- Proteção contra exposição de credenciais nos logs.
- Controle de concorrência.
- Bloqueio de registros com SELECT FOR UPDATE.
- Operações atômicas com transações do banco.
- Encerramento controlado da aplicação.

---

## 13. Códigos de resposta HTTP

| Código | Descrição |
|---|---|
| 200 | Operação realizada com sucesso |
| 201 | Registro criado com sucesso |
| 400 | Requisição inválida |
| 401 | Autenticação ausente ou inválida |
| 403 | Perfil sem autorização |
| 404 | Registro não encontrado |
| 409 | Conflito com o estado atual dos dados |
| 500 | Erro interno do servidor |
| 503 | Serviço indisponível |

---

## 14. Testes automatizados

Os testes são executados utilizando Jest e NestJS Testing.

### Executar todos os testes

```bash
npm test
```

### Executar com cobertura

```bash
npm run test:cov
```

### Executar testes em modo de acompanhamento

```bash
npm run test:watch
```

### Testes HTTP de estoque

```bash
npm test -- estoque-http.spec.ts --runInBand
```

### Testes HTTP de transações

```bash
npm test -- transacoes-http.spec.ts --runInBand
```

### Resultado da validação — 28/11/2026

| Indicador | Resultado |
|---|---|
| Testes unitários | 288 |
| Testes HTTP de estoque | 17 |
| Testes HTTP de transações | 49 |
| Total de testes aprovados | 354 |
| Suítes aprovadas | 13 |
| Testes com falha | 0 |
| Erros de compilação | 0 |
| Vulnerabilidades reportadas pelo npm audit | 0 |

### Cobertura de código

| Métrica | Cobertura |
|---|---|
| Instruções | 90,43% |
| Ramificações | 93,91% |
| Funções | 82,60% |
| Linhas | 91,04% |

### Cobertura por módulo

| Módulo | Cobertura de linhas |
|---|---|
| Autenticação | 100% |
| Guards | 100% |
| Filtro de exceções | 100% |
| Configuração | 100% |
| Estoque | 98,86% |
| Transações | 100% |
| Health Check | 100% |
| Prisma | 41,66% |

Os testes HTTP utilizam um servidor NestJS real, tokens fictícios e services simulados.

Nenhum registro é inserido, alterado ou excluído no banco compartilhado durante esses testes.

Os resultados não substituem os testes com o banco real e a integração completa entre os microserviços.

---

## 15. Compilação e auditoria

### Compilar

```bash
npm run build
```

### Executar aplicação compilada

```bash
npm run start:prod
```

As variáveis de ambiente obrigatórias devem estar disponíveis antes da execução.

### Verificar vulnerabilidades

```bash
npm audit
```

### Verificar dependências de produção

```bash
npm audit --omit=dev
```

### Verificar dependências instaladas

```bash
npm ls --depth=0
```

---

## 16. Scripts disponíveis

| Comando | Finalidade |
|---|---|
| npm ci | Instalar dependências do lockfile |
| npm run start:dev | Executar em desenvolvimento |
| npm run build | Compilar a aplicação |
| npm run start:prod | Executar aplicação compilada |
| npm run prisma:generate | Gerar Prisma Client |
| npm test | Executar todos os testes |
| npm run test:watch | Acompanhar alterações nos testes |
| npm run test:cov | Executar testes com cobertura |
| npm audit | Verificar vulnerabilidades conhecidas |

---

## 17. Docker e Jenkins

O projeto possui arquivos destinados à conteinerização e à implantação automatizada.

```text
Dockerfile
.dockerignore
docker-compose.yml
Jenkinsfile
jenkins-agent/Dockerfile
```

O Docker é utilizado para empacotar a aplicação.

O Jenkins é utilizado no processo de integração e implantação contínua.

As configurações de infraestrutura são mantidas conforme as orientações do projeto acadêmico.

A revisão e as melhorias desses arquivos deverão ser alinhadas com o professor responsável.

---

## 18. Controle de versão

Repositório oficial do MS2:

https://github.com/RalphMerling/20262M-prj5-HemoVida-estoque

O projeto utiliza Git e GitHub para controle de versão.

Antes de enviar alterações, recomenda-se executar:

```bash
npm test
npm run build
npm audit
git status -sb
```

Credenciais, dependências instaladas, arquivos compilados e arquivos gerados não devem ser incluídos nos commits.

---

## 19. Melhorias e integrações futuras

Durante a revisão técnica foram identificados os seguintes pontos para avaliação futura.

### Regras de negócio

- Padronização dos tipos e status das transações.
- Avaliação da reserva de bolsas antes da saída definitiva.
- Avaliação do tratamento de itens removidos.
- Preservação do tipo original de transações canceladas.
- Definição do fluxo de conclusão das transações.
- Validação da existência e liberação das bolsas pelo MS1.
- Validação da validade das bolsas destinadas aos hospitais.
- Aprimoramento da rastreabilidade das operações.

### Integração

- Testes com tokens reais emitidos pelo MS4.
- Validação da comunicação direta entre microserviços.
- Integração com o MS1 Doações.
- Integração com o MS3 Solicitações.
- Implementação da mensageria RabbitMQ.
- Testes integrados com o banco de dados em ambiente controlado.
- Testes reais de concorrência em banco isolado.

### Infraestrutura

- Avaliação de multi-stage build.
- Redução do tamanho da imagem Docker.
- Execução do container com usuário sem privilégios administrativos.
- Verificação automatizada de testes no Jenkins.
- Auditoria automatizada de dependências.
- Validação do Health Check após implantação.

Essas melhorias não foram implementadas nesta etapa e dependem de alinhamento com a equipe e o professor.

---

## 20. Referências técnicas

- NestJS: https://docs.nestjs.com/
- Prisma: https://www.prisma.io/docs/
- MySQL: https://dev.mysql.com/doc/
- TypeScript: https://www.typescriptlang.org/docs/
- Node.js: https://nodejs.org/docs/
- Jest: https://jestjs.io/docs/
- Infisical: https://infisical.com/docs/
- Docker: https://docs.docker.com/
- Jenkins: https://www.jenkins.io/doc/
- RabbitMQ: https://www.rabbitmq.com/docs/
- GitHub: https://docs.github.com/

---

## 21. Desenvolvimento

**Projeto:** HemoVida

**Microserviço:** MS2 — Estoque

**Desenvolvedor responsável:** Ralph Merling

**Curso:** Análise e Desenvolvimento de Sistemas

**Disciplina:** Projeto Integrador V

**Instituição:** Senac RJ

**Período:** 2026.2

---

HemoVida — Projeto acadêmico de gerenciamento de bancos de sangue.
