# Campus Partnership Intelligence Agent

A local web app that helps you research engineering colleges, spot their placement and training needs, prepare partnership proposals, send approved emails and track follow-ups.

## Demo video

[Watch the demo video](https://drive.google.com/file/d/1tJmzw-GmAiheX08kUHAT6nHpRL--GlVg/view?usp=vids_web)

## Features

- College profiles with placement figures, sources and verification status
- AI analysis (Google Gemini, with local Ollama as backup)
- Opportunity score calculated by the app from the AI's factor ratings
- Editable proposals with PDF download
- Email drafts that need your approval and a verified contact before sending
- Follow-up tracking (stage, owner, notes, next date)
- **Run agent**: one request that shortlists, analyzes, scores and drafts

**Built with:** React + Vite, Node.js + Express, MongoDB, Python FastAPI.

## Setup (once)

**Install:** Node.js, Python 3.11+, MongoDB Community Server and [Ollama](https://ollama.com).

Run these in PowerShell:

```powershell
cd C:\Users\karth\OneDrive\Desktop\projects\S2C-project
ollama pull llama3.2:3b
npm.cmd install --prefix backend
npm.cmd install --prefix frontend
python -m pip install -r ai-service\requirements.txt
```

Create the settings files. **Skip this if they already exist**, because it overwrites them.

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item ai-service\.env.example ai-service\.env
```

**`backend\.env`**

| Setting | Value |
|---|---|
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Your sign-in details (change the example ones) |
| `JWT_SECRET` | A long random text |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | For Gmail: `smtp.gmail.com`, `587`, `false` |
| `SMTP_USER`, `SMTP_FROM` | Your email address (only needed to send) |
| `SMTP_PASS` | A Gmail **app password**, not your normal password |

**`ai-service\.env`**

| Setting | Value |
|---|---|
| `GEMINI_API_KEY` | Optional key from Google AI Studio. Empty means Ollama only |
| `GEMINI_MODEL` | Default `gemini-3.1-flash-lite` |
| `OLLAMA_MODEL` | Default `llama3.2:3b` |

Never share or commit `.env` files.

## Load data

With MongoDB running, first add the demo records and training programs:

```powershell
npm.cmd run seed --prefix backend
```

**Optional: switch to real Kurnool colleges** (8 colleges, collected 6 December 2026):

```powershell
cd backend
node scripts/replaceWithKurnoolData.js              # preview only
node scripts/replaceWithKurnoolData.js --confirm    # apply
cd ..
```


## Start the app every time

You only need the setup above once. Each time you want to use the app:

**1. Start MongoDB and Ollama.** Both usually start with Windows. If not, start **MongoDB Server** in Windows Services and open the Ollama app.

**2. Open three PowerShell windows** and run one block in each. Keep all three open.

Window 1 (backend):

```powershell
cd C:\Users\karth\OneDrive\Desktop\projects\S2C-project
npm.cmd run dev --prefix backend
```

Window 2 (AI service):

```powershell
cd C:\Users\karth\OneDrive\Desktop\projects\S2C-project
python -m uvicorn app.main:app --port 8000 --app-dir ai-service
```

Window 3 (website):

```powershell
cd C:\Users\karth\OneDrive\Desktop\projects\S2C-project
npm.cmd run dev --prefix frontend -- --port 5173
```

**3. Open `http://localhost:5173`** and sign in with your admin email and password.

**To stop:** press `Ctrl+C` in each window.

## How to use

1. **Colleges:** add or open a college. Add placement records and a contact.
2. **Analyze**, then **Calculate score**.
3. **Generate proposal**, edit it and download the PDF.
4. **Proposal and email** tab: generate the email, replace the sender placeholders, save, approve, send.
5. **Follow-up** tab: record the stage and next follow-up date.

Score weights are under **Scoring** in the sidebar.

**Run agent:** try `Find 5 engineering colleges in Kurnool with CSE programs.` It searches only saved colleges, handles up to 5 per run and never sends anything by itself.

## Troubleshooting

| Problem | What to do |
|---|---|
| Website says API is unavailable | Check Terminal 1 and open `http://127.0.0.1:5000/api/health` |
| MongoDB is disconnected | Start **MongoDB Server** in Windows Services |
| AI analysis fails | Open `http://127.0.0.1:8000/health`; check Ollama is running (`ollama list`) |
| Gemini is not being used | Restart Terminal 2 and look for the line ending `using Ollama instead` |
| Email will not send | The contact must be **verified** and the draft **approved**; check the SMTP settings and restart Terminal 1 |
| `EADDRINUSE` | That service is already running in another terminal |

## Privacy and data rules

- Gemini receives college details, placement figures and training programs. Contacts, private notes and source links are not sent.
- On Gemini's free tier, Google may use submitted content to improve its products.
- AI recommendations are suggestions, not facts or confirmed offers.
- Do not make up contacts or placement figures. Keep unchecked information unverified.

## External services and costs

| Service | Needed for | Cost for a local demo |
|---|---|---|
| MongoDB (local) | Storing data | Free |
| Ollama (local) | AI analysis without Gemini | Free |
| Gemini API (optional) | Faster AI analysis | Free tier, with limits; paid use is billed per token |
| SMTP, such as Gmail | Sending email | Normally free within daily limits |
| Google Fonts | Typeface (works offline without it) | Free |

You pay only for your computer, power and internet. Hosting online is not priced here.

## Known limitations

- No automatic collection from college websites.
- One administrator account, no separate roles.
- Email only; call scripts and WhatsApp drafts are not included.
- Replies are recorded by hand.
- No single page listing all emails.
- AI output can be wrong, so review everything before sending.
- A server restart fails any agent run in progress.
- No automatic data-retention schedule.

## More

Tests: `npm.cmd test --prefix backend` · Build: `npm.cmd run build --prefix frontend`

[API](docs/api.md) · [Architecture](docs/architecture.md) · [Local setup](docs/local-setup.md) · [Demo script](docs/demo-script.md)

To remove old phone fields from earlier data, run `npm.cmd run migrate:remove-phones --prefix backend` (needs MongoDB Database Tools; it backs up first).
