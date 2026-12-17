# Bella Vitta — Salon Booking n8n Agent

Sistema inteligente de automação de agendamentos, atendimento via e-mail e controle financeiro para o salão de beleza **Bella Vitta**, utilizando **n8n** como orquestrador e backend, integrado ao **Google Gemini**, **Gmail**, **Google Calendar**, **Google Sheets** e uma interface web dedicada.

> **Contexto acadêmico:** Este repositório compõe o **Trabalho de Conclusão da Disciplina de Workflow Low-code e No-code**

---

## Objetivo do Projeto

Automatizar de ponta a ponta o gerenciamento de agendamentos do salão **Bella Vitta**, permitindo que clientes interajam via **e-mail** (e também por uma **interface web** conectada aos webhooks do n8n) para:

1. **Consultar o catálogo de serviços e valores**
2. **Realizar novos agendamentos** com validação automática de regras de negócio e disponibilidade no calendário
3. **Consultar agendamentos existentes** a partir do e-mail da cliente
4. **Cancelar agendamentos**, removendo o evento do calendário e o registro financeiro correspondente

---

## Regras de Funcionamento do Salão

| Regra | Definição |
|---|---|
| **Dias de atendimento** | Segunda-feira a Sábado (domingo fechado) |
| **Horário (segunda a sexta)** | `08:00` às `20:00` |
| **Horário (sábado)** | `08:00` às `14:00` |
| **Duração de cada agendamento** | `30 minutos` |

---

## Catálogo de Serviços

| Serviço | Valor |
|---|---|
| Corte de Cabelo Feminino | R$ 85,00 |
| Escova Progressiva | R$ 220,00 |
| Coloração | R$ 150,00 |
| Manicure | R$ 40,00 |
| Pedicure | R$ 40,00 |
| Design de Sobrancelha | R$ 40,00 |

---

## Controle Financeiro (Google Sheets)

Cada agendamento confirmado é registrado automaticamente na planilha de controle financeiro no Google Drive com os seguintes campos:

| Campo | Descrição |
|---|---|
| `id_agendamento` | ID único do agendamento (chave para exclusão) |
| `data_agendamento` | Data do agendamento (`DD/MM/AAAA`) |
| `hora_agendamento` | Horário do agendamento (`HH:MM`) |
| `nome_cliente` | Nome completo da cliente |
| `email_cliente` | E-mail da cliente |
| `nome_servico` | Nome do serviço escolhido |
| `valor_servico` | Valor do serviço em reais |

---

## Arquitetura e Tecnologias

- **Orquestração e Backend:** [n8n](https://n8n.io/) (Docker)
- **Inteligência Artificial:** Google Gemini (interpretação de linguagem natural e chamada de ferramentas)
- **Canal de Comunicação:** Gmail (recebimento e envio automático de respostas)
- **Agenda:** Google Calendar (verificação de disponibilidade, criação, consulta e exclusão de eventos de 30 min)
- **Controle Financeiro:** Google Sheets (registro e remoção por `id_agendamento`)
- **Interface Web:** Frontend em HTML/CSS/JS puro (`frontend/`) conectado ao n8n via Webhook (`POST /webhook/bella-vitta-api`), com exportação de evidências JSON por categoria da avaliação e consolidado.

---

## Como Executar Localmente

### Pré-requisitos
- [Docker](https://www.docker.com/) e Docker Compose instalados
- Python 3 (apenas para servir a interface estática em `frontend/`)
- Conta Google com credenciais OAuth2 no Google Cloud Console (Gmail API, Google Calendar API e Google Sheets API)
- Chave de API do Google Gemini (Google AI Studio)

### 1. Clonar e subir o n8n

```bash
git clone https://github.com/luizawander/salon-booking-n8n-agent.git
cd salon-booking-n8n-agent
cp .env.example .env
docker compose up -d
```

Acesse o n8n em `http://localhost:5678` e crie sua conta local.

### 2. Criar as 3 Data Tables no n8n (aba *Data tables*)

- **`salon_services`**: colunas `serviceCode` (string), `name` (string), `price` (number), `durationMinutes` (number), `active` (boolean) — popular com os 6 serviços da tabela acima.
- **`appointments_logs`**: colunas `idAgendamento` (string), `calendarEventId` (string), `status` (string), `dataAgendamento` (string), `horaAgendamento` (string), `nomeCliente` (string), `emailCliente` (string), `nomeServico` (string), `valorServico` (number), `source` (string).
- **`action_logs`**: colunas `category` (string), `source` (string), `status` (string), `idAgendamento` (string), `emailCliente` (string), `input_object` (string), `output_object` (string).

### 3. Configurar planilha e credenciais

Siga o guia detalhado em [docs/setup.md](docs/setup.md) para:
1. Criar a planilha de controle financeiro no Google Sheets com as 7 colunas exatas.
2. Cadastrar no n8n (**Credentials → Create Credential**) as 4 credenciais:
   - `Google Gemini(PaLM) Api`
   - `Gmail OAuth2 API`
   - `Google Calendar OAuth2 API`
   - `Google Sheets OAuth2 API`

### 4. Importar e publicar os workflows

No n8n (**Workflows → Import from File**), importe os 6 arquivos da pasta `workflows/` nesta ordem:
1. `workflows/list-salon-services.json`
2. `workflows/create-salon-appointment.json`
3. `workflows/list-client-appointments.json`
4. `workflows/cancel-salon-appointment.json`
5. `workflows/handle-bella-vitta-email-requests.json`
6. `workflows/expose-bella-vitta-web-api.json`

Em cada workflow importado, selecione suas credenciais, sua planilha, as Data Tables criadas no passo 2 e, nos workflows 5 e 6, vincule os 4 sub-workflows recém-importados. Em seguida, clique em **Publish** em todos.

> **Filtro de segurança no e-mail:** o gatilho do Gmail no workflow principal está configurado para responder apenas e-mails recebidos contendo **`Bella Vitta`** no assunto (evitando responder e-mails pessoais da caixa de entrada).

### 5. Subir a Interface Web (opcional)

```bash
python3 -m http.server 8080 --bind 127.0.0.1 -d frontend
```

Acesse **`http://127.0.0.1:8080`** no navegador para testar todas as funcionalidades e exportar os JSONs de evidência.

Para parar o n8n mantendo os dados persistidos no volume `n8n_data`:

```bash
docker compose down
```

---

## Evidências de Saída (JSON)

A pasta `json_resultados/` contém as saídas reais sanitizadas de todas as **7 categorias avaliadas** (100% da rubrica):

1. `1. bella-vitta-criacao_agendamento.json` — Criação de agendamentos (20%)
2. `2. bella-vitta-catalogo_servicos.json` — Consulta ao catálogo de serviços (15%)
3. `3. bella-vitta-consulta_agendamentos.json` — Consulta de agendamentos (15%)
4. `4. bella-vitta-recebimento_email.json` — Recebimento de e-mail (10%)
5. `5. bella-vitta-envio_email.json` — Envio de e-mail (10%)
6. `6. bella-vitta-exclusao_agendamento.json` — Exclusão de agendamentos (15%)
7. `7. bella-vitta-controle_financeiro.json` — Controle financeiro dos agendamentos (15%)

---

## Estrutura do Repositório

```text
.
├── docker-compose.yml   # Ambiente local do n8n (timezone America/Sao_Paulo)
├── .env.example         # Template de variáveis não-secretas
├── docs/
│   └── setup.md         # Passo a passo de credenciais Google/Gemini e planilha
├── workflows/           # 6 workflows exportados e sanitizados do n8n
├── frontend/            # Interface web (HTML/CSS/JS puro) conectada via Webhook
├── json_resultados/     # Evidências JSON sanitizadas das 7 categorias avaliadas
├── LICENSE
└── README.md
```

---

## Licença

Este projeto está sob a licença [MIT](LICENSE).
