# 💇‍♀️ Bella Vitta — Salon Booking n8n Agent

Sistema inteligente de automação de agendamentos, atendimento via e-mail e controle financeiro para o salão de beleza **Bella Vitta**, utilizando **n8n** como orquestrador e backend, integrado ao **Google Gemini**, **Gmail**, **Google Calendar**, **Google Sheets** e uma interface web dedicada.

> 📚 **Contexto acadêmico:** Este repositório compõe o **Trabalho de Conclusão da Disciplina de Workflow Low-code e No-code** (Prof. João Paulo Nogueira Cavalcante — Dezembro/2026).

---

## 🎯 Objetivo do Projeto

Automatizar de ponta a ponta o gerenciamento de agendamentos do salão **Bella Vitta**, permitindo que clientes interajam via **e-mail** (e também por uma **interface web** conectada aos webhooks do n8n) para:

1. **Consultar o catálogo de serviços e valores**
2. **Realizar novos agendamentos** com validação automática de regras de negócio e disponibilidade no calendário
3. **Consultar agendamentos existentes** a partir do e-mail da cliente
4. **Cancelar agendamentos**, removendo o evento do calendário e o registro financeiro correspondente

---

## 🕒 Regras de Funcionamento do Salão

| Regra | Definição |
|---|---|
| **Dias de atendimento** | Segunda-feira a Sábado (domingo fechado) |
| **Horário (segunda a sexta)** | `08:00` às `20:00` |
| **Horário (sábado)** | `08:00` às `14:00` |
| **Duração de cada agendamento** | `30 minutos` |

---

## 📋 Catálogo de Serviços

| Serviço | Valor |
|---|---|
| Corte de Cabelo Feminino | R$ 85,00 |
| Escova Progressiva | R$ 220,00 |
| Coloração | R$ 150,00 |
| Manicure | R$ 40,00 |
| Pedicure | R$ 40,00 |
| Design de Sobrancelha | R$ 40,00 |

---

## 💰 Controle Financeiro (Google Sheets)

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

## 🏗️ Arquitetura e Tecnologias

- **Orquestração e Backend:** [n8n](https://n8n.io/) (Docker)
- **Inteligência Artificial:** Google Gemini (interpretação de linguagem natural e chamada de ferramentas)
- **Canal de Comunicação:** Gmail (recebimento e envio automático de respostas)
- **Agenda:** Google Calendar (verificação de disponibilidade, criação, consulta e exclusão de eventos de 30 min)
- **Controle Financeiro:** Google Sheets (registro e remoção por `id_agendamento`)
- **Interface Web:** Frontend integrado ao n8n via Webhooks *(em desenvolvimento)*

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- [Docker](https://www.docker.com/) e Docker Compose instalados
- Conta Google com credenciais OAuth2 configuradas no Google Cloud Console (Gmail, Google Calendar e Google Sheets)
- Chave de API do Google Gemini (Google AI Studio)

### Subindo o n8n

```bash
docker compose up -d
```

Acesse a interface do n8n em:

```
http://localhost:5678
```

Para parar os containers (mantendo os dados persistidos no volume `n8n_data`):

```bash
docker compose down
```

---

## 📁 Estrutura do Repositório

```text
.
├── docker-compose.yml   # Ambiente local do n8n (timezone America/Sao_Paulo)
├── workflows/           # Exportações JSON dos workflows do n8n (em breve)
├── frontend/            # Interface web usando n8n como backend (em breve)
├── LICENSE
└── README.md
```

---

## 📄 Licença

Este projeto está sob a licença [MIT](LICENSE).
