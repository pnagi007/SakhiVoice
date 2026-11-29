# SakhiVoice — voice-first microbusiness companion

SakhiVoice helps home-based entrepreneurs manage tailoring and homemade-food orders by speaking naturally. The prototype includes voice capture (browser Web Speech API when available), voice feedback, structured order records, missing-information prompts, payment balance tracking, reminders, customer lookup, and caption drafting.


## Quick start with Docker

```bash
docker compose up --build
```

Open http://localhost:3000. The app runs without secret keys. Data persists in `server/data.json`.

## Local development

In one terminal:
```bash
cd server && npm install && npm start
```
In a second terminal:
```bash
cd client && npm install && npm run dev
```
Open http://localhost:5173.

## Voice support
Voice input uses the browser's Web Speech API where supported (usually Chrome/Edge). Voice responses use SpeechSynthesis. Browser speech recognition may require network connectivity and has varying Tamil/Tanglish support. If recognition is unavailable, the prototype shows a text-command fallback for testing. Low-confidence or incomplete commands are not automatically treated as confirmed orders.


## Example voice commands
- "Add order for Priya, red churidar, delivery Friday, total 1200, advance 400"
- "Add food order for Meena, 5 murukku packets, tomorrow, 250 rupees paid"
- "Show pending orders"
- "Who has payments due?"
- "Write a WhatsApp status for fresh homemade murukku"
- "Remind me to collect Priya's address tomorrow"

## Stack
React + Vite, Express API, JSON persistence (prototype), browser speech recognition and speech synthesis. No paid AI service required for startup.

## Prototype scope
This is a hackathon MVP, not production software. Voice parsing supports common command patterns and demo scenarios. For real use, add authenticated profiles, secure encrypted storage, robust multilingual speech-to-text/intent parsing, backup, privacy controls, and configurable business pricing.
