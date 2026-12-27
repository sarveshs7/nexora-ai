# NEXORA AI

**NEXORA AI — By Sarvesh** is a responsive AI assistant web app with a dark-purple interface.

## Current features
- Responsive chat interface for desktop and mobile
- Server-side Gemini API proxy; API key remains in the hosting environment
- Text conversations and image/PDF attachments passed to the configured Gemini model
- Optional Google Search grounding when enabled in the chat composer
- Source links when Gemini returns grounding metadata
- Local chat history and personal notes stored in the current browser
- Browser speech recognition where supported, plus speech playback
- Installable Progressive Web App shell

## Run locally
1. Install Node.js 18 or later.
2. Set `GEMINI_API_KEY` in your environment.
3. Run `npm start`.
4. Open `http://localhost:3000`.

Never commit a real API key. The server reads it from the environment.

## Deployment
The current Render web service is configured to deploy the `feat/mobile-chat-foundation` branch. Its API key is configured privately in Render.

## Important limitations
- This is currently a single-user assistant prototype, not yet a multi-tenant business SaaS.
- Conversations and personal notes are stored in each browser, not a shared server database.
- There is no customer login, business workspace isolation, subscription billing, payment processing, admin console, or usage metering yet.
- A production business version needs durable database storage, authentication, tenant isolation, abuse controls, privacy and retention policies, and tested billing integration.
- Free hosting may sleep while idle; the first request after inactivity can be slower.
- AI responses depend on the configured Gemini API model and available API quota.

Do not sell the current prototype as a finished business chatbot platform until the missing production features and security checks are implemented.
