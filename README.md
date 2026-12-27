# NEXORA AI

**NEXORA AI — By Sarvesh** is a responsive AI assistant and an early business-chatbot pilot.

## Personal assistant
- Responsive chat interface for desktop and mobile
- Server-side Gemini API proxy; API key stays in the hosting environment
- Text conversations and image/PDF attachments passed to the configured Gemini model
- Optional Google Search grounding and source links when returned by Gemini
- Local chat history and personal notes stored in the current browser
- Browser speech recognition where supported, plus speech playback
- Installable Progressive Web App shell

## NEXORA Business Studio (pilot)
- Create a business profile with a name, description, FAQs and public contact details
- Preview a customer-facing assistant
- Generate an iframe snippet that can be embedded on a business website
- Business questions are answered using the supplied business information; the assistant is instructed not to invent missing details

## Important pilot limitations
- Business profiles are stored in the owner's browser and encoded into the public widget URL. Anyone with that URL can read the business information. Only enter information intended for customers.
- This is not yet a multi-tenant SaaS: no business login, cloud profile storage, roles, admin console, analytics, subscription billing or payment processing.
- The business-chat endpoint has basic IP-based rate limiting, but production use needs stronger abuse controls, monitoring and per-customer usage limits.
- Do not put customer records, private student information, passwords, payment details or other sensitive information into business FAQs.
- Before charging customers, add durable database storage, authentication, tenant isolation, privacy/retention controls, support processes and tested billing.
- Free hosting may sleep while idle; the first request after inactivity can be slower.
- AI responses depend on the configured Gemini model and available API quota.

## Run locally
1. Install Node.js 18 or later.
2. Set `GEMINI_API_KEY` in your environment.
3. Run `npm install` and `npm start`.
4. Open `http://localhost:3000`.
5. Run `npm test` for JavaScript syntax checks.

Never commit a real API key. Set it privately in your hosting dashboard.
