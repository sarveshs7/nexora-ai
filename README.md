# NEXORA AI

**NEXORA AI — By Sarvesh** is a premium dark-purple AI assistant web app designed for desktop and mobile.

## Features in this version
- Responsive chat interface with a premium purple theme
- Gemini 2.5 Flash text responses through a server-side API proxy
- Image attachment and image understanding
- Browser speech-to-text where supported
- Installable Progressive Web App shell
- Server-side API key handling (the key is never placed in frontend code)

## Run locally
1. Install Node.js 18 or later.
2. Set the environment variable `GEMINI_API_KEY` to your Google AI Studio API key.
3. Run `npm start`.
4. Open `http://localhost:3000`.

Do not commit your real API key. The `.env.example` file is only a template; this project does not load .env automatically. Set environment variables in your shell or hosting dashboard.

## Deploy on Render
1. Create a new **Web Service** and connect this GitHub repository.
2. Use **Node** as the runtime, `npm install` as the build command, and `npm start` as the start command.
3. Add `GEMINI_API_KEY` as a private environment variable in the Render dashboard.
4. Deploy and open the URL Render gives you.

A `render.yaml` blueprint is included as a starting point. The API key must be entered privately in the hosting dashboard.

## Current limitations
- AI replies require a valid Gemini API key and a running deployed Node server.
- Voice input depends on browser speech-recognition support.
- No voice output, PDF/document extraction, or live web-search grounding yet.
- Chat history is currently kept only in the active browser session.
- Offline caching covers the app shell; AI requests require internet access.

**Deployment is not complete until the service is deployed and the private API key is configured.**