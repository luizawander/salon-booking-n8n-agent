# Guia de Setup — Fase 1 (Credenciais e Recursos Base)

Este guia documenta a configuração inicial do ambiente do projeto **Bella Vitta — Salon Booking n8n Agent**.

> **Segurança:** Nenhum token, API key ou OAuth Client Secret deve ser colocado em `.env` ou em workflows. Todas as chaves ficam criptografadas no cofre de **Credentials** do n8n (volume Docker `n8n_data`).

---

## 1. Data Tables criadas no n8n

As tabelas internas abaixo já foram criadas na instância local (`http://localhost:5678` → **Data tables**):

1. **`salon_services`** — Catálogo oficial de serviços (já populado com os 6 serviços do Bella Vitta):
   - `serviceCode` (`string`), `name` (`string`), `price` (`number`), `durationMinutes` (`number`), `active` (`boolean`)
2. **`appointments_logs`** — Histórico e status de agendamentos (`confirmado`, `cancelado`, `concluido`) para auditoria e dashboard:
   - `idAgendamento` (`string`), `calendarEventId` (`string`), `status` (`string`), `dataAgendamento` (`string`), `horaAgendamento` (`string`), `nomeCliente` (`string`), `emailCliente` (`string`), `nomeServico` (`string`), `valorServico` (`number`), `source` (`string`)

---

## 2. Criar a planilha de Controle Financeiro (Google Sheets)

1. Acesse o [Google Sheets](https://sheets.google.com) e crie uma nova planilha chamada **`Bella Vitta - Controle Financeiro`**.
2. Renomeie a aba inicial para **`Agendamentos`**.
3. Na **linha 1** (cabeçalho), preencha exatamente estas 7 colunas (A1 até G1):

| A | B | C | D | E | F | G |
|---|---|---|---|---|---|---|
| `id_agendamento` | `data_agendamento` | `hora_agendamento` | `nome_cliente` | `email_cliente` | `nome_servico` | `valor_servico` |

4. Copie o **ID da planilha** na URL:
   `https://docs.google.com/spreadsheets/d/<GOOGLE_SHEET_ID>/edit`

---

## 3. Configurar as 4 credenciais no n8n

No n8n (`http://localhost:5678`), vá em **Credentials → Add Credential** e crie as 4 credenciais abaixo:

### 3.1. Google Gemini (IA)
- **Tipo no n8n:** `Google Gemini(PaLM) Api`
- **Como obter:** Gere uma API Key no [Google AI Studio](https://aistudio.google.com/apikey) e cole no campo **API Key**.

### 3.2. Google Cloud (OAuth2 único para Gmail, Calendar e Sheets)
No [Google Cloud Console](https://console.cloud.google.com/):
1. Crie um projeto (ex.: `bella-vitta-n8n`).
2. Em **APIs & Services → Library**, ative as 3 APIs:
   - **Gmail API**
   - **Google Calendar API**
   - **Google Sheets API**
3. Em **APIs & Services → OAuth consent screen**:
   - Configure como **External** (ou Internal, se Workspace) e adicione o seu e-mail do Gmail em **Test users**.
4. Em **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized redirect URI:
     `http://localhost:5678/rest/oauth2-credential/callback`
   - Copie o **Client ID** e o **Client Secret**.

Agora, no n8n (**Credentials → Add Credential**), crie as 3 credenciais usando o mesmo Client ID e Client Secret e clique em **Sign in with Google** em cada uma:
- **`Gmail OAuth2 API`**
- **`Google Calendar OAuth2 API`**
- **`Google Sheets OAuth2 API`**

---

## 4. Configurar o arquivo `.env` local

Copie o template para `.env` (este arquivo está no `.gitignore` e nunca sobe para o GitHub):

```bash
cp .env.example .env
```

Preencha os 4 campos não-secretos no `.env`:
- `SALON_EMAIL`: e-mail Gmail usado pelo salão (evita loop de auto-resposta)
- `GOOGLE_CALENDAR_ID`: `primary` (ou o ID de um calendário dedicado "Bella Vitta")
- `GOOGLE_SHEET_ID`: ID da planilha criada no passo 2
- `GOOGLE_SHEET_TAB`: `Agendamentos`

Depois de criar/editar o `.env`, recarregue o container para carregar as variáveis:

```bash
docker compose up -d
```
