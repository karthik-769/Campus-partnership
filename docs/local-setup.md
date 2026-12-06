# Local setup

## Required services

- MongoDB Server on `mongodb://127.0.0.1:27017`
- Ollama on `http://127.0.0.1:11434`
- Model `llama3.2:3b`

## Environment files

`backend/.env` contains MongoDB, AI-service, frontend-origin, and optional SMTP settings.

`ai-service/.env` contains the Ollama URL, model name, and timeout.

Do not commit either file.

## Service order

Start MongoDB and Ollama first, then Express, FastAPI, and React.

## Seed data

The seed command is idempotent for colleges, placement metrics, and training programs. Demo records are clearly labelled. Do not use synthetic records as live research.
