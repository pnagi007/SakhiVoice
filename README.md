# SakhiVoice — Voice-first business companion

SakhiVoice helps women running home-based tailoring and homemade-food businesses manage customers, orders, payments, reminders, and promotion through natural speech.

## Run with Docker
Prerequisites: Docker Desktop or Docker Engine with Compose.

```bash
docker compose up --build
```
Then open **http://localhost:3000**. No paid API keys are required. Local data is saved to `data.json`.

## Local development
```bash
npm install
npm run dev
```
Frontend Vite runs on port 5173 and proxies API calls to the Express server at port 3000. To run separately, use `npm start` for the API and `npm run dev` for Vite.

## Voice
Voice input uses the browser Web Speech API where supported (Chrome/Edge recommended); voice replies use speech synthesis. Recognition can vary by browser, microphone permission, accents, Tamil/Tanglish and network. A text-command fallback is provided for testing. Confirm important order details before saving.

## Example commands
- “Add order for Priya, red churidar, delivery Friday, total 1200, advance 400”
- “Add food order for Meena, 5 murukku packets, tomorrow, 250 paid”
- “Show pending orders”
- “Who has payments due?”
- “Write a WhatsApp status for fresh homemade murukku”

## Stack
React, Vite, Express, JSON-file persistence, Web Speech API and SpeechSynthesis. This is a hackathon prototype, not production software.

## Limitations and next steps
No authentication or encrypted cloud storage yet. The voice parser handles a limited set of intents and speech patterns. For real deployment, add user accounts, privacy and backup controls, robust multilingual ASR/intent parsing, and configurable pricing.
