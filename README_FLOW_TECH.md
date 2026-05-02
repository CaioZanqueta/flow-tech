# Flow Tech

Flow Tech é um web app de CRM para automação de propostas de clientes, com funil comercial, propostas, automações e um portal separado para o cliente acompanhar o projeto após o aceite.

A versão atual usa **PostgreSQL** como banco de dados (via Drizzle ORM + `pg`) e pode ser executada totalmente em containers com **Docker Compose**.

## Como usar cada seção

### Dashboard

Use o Dashboard como a tela principal de acompanhamento. Ele reúne os principais indicadores do CRM, mostra o status geral do funil, destaca propostas importantes e exibe alertas que merecem atenção.

Na prática, comece por aqui todos os dias para entender o volume de propostas, oportunidades em andamento, gargalos e prioridades comerciais.

### Clientes

Use a seção Clientes para consultar a base comercial. Cada cliente reúne dados como empresa, contato, segmento, responsável, status e próximo passo.

Na prática, esta tela serve para organizar quem está sendo atendido, qual é a situação atual de cada conta e qual ação deve acontecer em seguida.

### Pipeline

Use o Pipeline para acompanhar as oportunidades por etapa comercial. Ele funciona como uma visão de funil, mostrando onde cada negociação está e qual valor está associado a cada fase.

Na prática, mova mentalmente o negócio por etapas como descoberta, proposta, negociação, aceite e implantação. Isso ajuda a enxergar onde existem travas e onde o time precisa agir.

### Propostas

Use a seção Propostas para gerenciar as propostas comerciais. Ela mostra valor, status, margem, probabilidade, cliente, responsável e detalhes da proposta.

Na prática, acompanhe aqui o ciclo da proposta desde a criação até o aceite. Quando uma proposta é aceita, ela pode ser conectada ao fluxo de projeto.

### Projetos

Use a seção Projetos para acompanhar o pós-venda. Esta área mostra os projetos derivados de propostas aceitas, com responsável, equipe designada, etapa atual, progresso, SLA, entregáveis, marcos e histórico de atualizações.

Na prática, entre em um projeto para ver tudo que está acontecendo depois do aceite: quem está cuidando, em que fase está, o que já foi entregue e quais são os próximos passos.

### Automações

Use a seção Automações para acompanhar regras e gatilhos do CRM. Ela centraliza ações automáticas como follow-ups, alertas, lembretes e atualizações relacionadas ao fluxo comercial.

Na prática, esta área ajuda a evitar esquecimentos e padroniza ações recorrentes do processo comercial.

### Portal do Cliente

O Portal do Cliente é uma área separada do CRM interno. Ele foi feito para o cliente acompanhar o projeto depois que a proposta for aceita.

Na prática, o cliente pode acessar um link público para ver o status do projeto, etapa atual, responsável, equipe designada, entregáveis, próximos marcos, timeline de atualizações e notificações.

## Fluxo recomendado de uso

1. Cadastre e acompanhe clientes na seção Clientes.
2. Acompanhe oportunidades no Pipeline.
3. Gerencie propostas na seção Propostas.
4. Quando uma proposta for aceita, acompanhe a execução em Projetos.
5. Compartilhe o Portal do Cliente para ele acompanhar a evolução do projeto.
6. Use Automações para manter follow-ups, lembretes e alertas do processo.

---

## Como rodar com Docker (recomendado)

Pré-requisitos: Docker e Docker Compose instalados.

1. Copie o arquivo `.env.example` para `.env` (opcional — os defaults do `docker-compose.yml` já funcionam):

   ```bash
   cp .env.example .env
   ```

2. Suba app + banco com um único comando:

   ```bash
   docker compose up --build
   ```

   - O serviço `db` (Postgres 16) é iniciado primeiro e expõe a porta `5432`.
   - O serviço `app` aguarda o healthcheck do banco (`pg_isready`) antes de subir.
   - O app se conecta ao banco pelo host interno `flowtech-db` dentro da rede Docker `flowtech-network`.
   - Os dados ficam persistidos no volume `flowtech_pgdata` (sobrevive ao `docker compose down`).

3. Acesse o app em **http://localhost:5000**.

4. Para parar:

   ```bash
   docker compose down
   ```

   Para apagar também os dados do banco:

   ```bash
   docker compose down -v
   ```

### Variáveis de ambiente do compose

Podem ser customizadas via `.env` ou exportadas no shell:

| Variável            | Default    | Descrição                                       |
| ------------------- | ---------- | ----------------------------------------------- |
| `POSTGRES_USER`     | `flowtech` | Usuário do Postgres                             |
| `POSTGRES_PASSWORD` | `flowtech` | Senha do Postgres                               |
| `POSTGRES_DB`       | `flowtech` | Nome do banco                                   |
| `POSTGRES_PORT`     | `5432`     | Porta exposta do Postgres no host               |
| `PORT`              | `5000`     | Porta exposta do app no host (e dentro do app)  |

O serviço `app` recebe automaticamente uma `DATABASE_URL` apontando para o serviço `flowtech-db` na rede do Compose. Fora do Docker, use `localhost`.

### Se o app ficar carregando infinito

Abra esta URL no navegador:

```text
http://localhost:5000/api/workspace
```

Se aparecer erro com `getaddrinfo ENOTFOUND db`, você está com uma versão antiga do `docker-compose.yml` ou containers antigos ainda rodando. Rode:

```bash
docker compose down -v
docker compose up --build --force-recreate
```

Depois acesse novamente:

```text
http://localhost:5000
```

Para ver logs detalhados:

```bash
docker compose logs app --tail=200
docker compose logs db --tail=200
```

---

## Como rodar localmente (sem Docker)

Pré-requisitos: Node.js 20+ e um Postgres acessível (pode ser o container `db` rodando isoladamente: `docker compose up db`).

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Crie um arquivo `.env` com sua `DATABASE_URL`:

   ```bash
   cp .env.example .env
   # ajuste DATABASE_URL conforme seu Postgres
   ```

3. (Opcional) Sincronize o schema com o banco:

   ```bash
   npm run db:push
   ```

   O app também cria as tabelas automaticamente no primeiro boot via `CREATE TABLE IF NOT EXISTS` e popula os dados de demonstração quando as tabelas estão vazias.

4. Rode em desenvolvimento:

   ```bash
   npm run dev
   ```

5. Para produção:

   ```bash
   npm run build
   npm start
   ```

O app escuta na porta definida em `PORT` (default `5000`).

---

## Configurando `DATABASE_URL`

O formato esperado é:

```
postgres://USUARIO:SENHA@HOST:PORTA/BANCO
```

Exemplos:

- Postgres local na máquina: `postgres://flowtech:flowtech@localhost:5432/flowtech`
- Postgres rodando via Compose, acessado pelo app no host: `postgres://flowtech:flowtech@localhost:5432/flowtech`
- App dentro do Compose acessando o banco: `postgres://flowtech:flowtech@flowtech-db:5432/flowtech` (já injetado automaticamente pelo `docker-compose.yml`)
- Postgres gerenciado em produção: use a connection string fornecida pelo provedor (Neon, Supabase, RDS, etc.).

---

## Banco de dados e seed

- ORM: **Drizzle ORM** (`drizzle-orm/node-postgres`).
- Driver: **`pg`** (node-postgres) com pool de conexões.
- Schema: `shared/schema.ts` — todas as tabelas usam `pgTable`, IDs `serial`, valores monetários `double precision` e o campo `read` em notificações é `boolean`.
- Seed automático: quando as tabelas `clients` ou `projects` estão vazias, o servidor popula clientes, propostas, serviços, automações, atividades, projetos, atualizações e notificações de demonstração no primeiro boot.
- Migrations gerenciadas: `npm run db:push` (sincroniza schema), `npm run db:generate` (gera SQL de migração), `npm run db:studio` (abre o Drizzle Studio).

---

## Validação

Após mudanças no schema ou storage, rode:

```bash
npm install
npm run check   # type check com tsc
npm run build   # build do client + bundle do server
```
