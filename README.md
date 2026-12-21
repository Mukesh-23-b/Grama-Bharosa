# Grama Bharosa

A voice-assisted craft marketplace for rural India. Buyers can browse, save, chat, request custom work, negotiate and track orders. Artisans can create listings, answer requests and manage fulfilment. Oryn is the shopping and listing assistant.

This is an independent rebuild from the project guide. The original source archive was unavailable. The bundled demo uses fictional people, illustrative prices, sample ratings and generated craft photography. No accounts, source tokens, merchant credentials or private project data are bundled.

## Run locally

Use Node.js 22.12 or newer and npm in this directory.

```sh
npm ci
npm run dev
```

Open the Local URL printed by Vite. Run `npm test` to check the business rules. Run `npm run build` for a single-file build in `dist/index.html`. With no environment variables, that file opens directly in a modern browser. Hash routes keep navigation working from disk or a subdirectory. A localhost or HTTPS origin is preferable for microphone and location permissions. Speech support, voices and recognition services depend on the browser and device. Map tiles, optional Indian web fonts, external directions and Google delivery maps need internet access.

## A quick tour

1. Open **Ask Oryn** and enter “show me 2 vases under 1800”. Select the matching Jaipur vase, change quantity or save it. The demo searches the catalog locally.
2. Select **Sign in**, then **Buyer**. Place a COD order with fictional delivery details. On the tracking page use **Make offer** to offer a total for the whole order.
3. Open the account menu, choose **Artisan** for Meera Devi and open **Orders**. Accept or counter the offer. Switch back to Buyer to accept a counter. As the artisan, confirm COD or request an advance.
4. For a demo advance, enter any unused twelve digits. The demo QR contains text only. Switch back to the artisan, confirm the simulated receipt, then advance the status through delivery. The customer's order timeline shows each step.
5. The same account menu includes the other makers and a demo admin. Use **Custom order** on a product to trigger its maker's request inbox. Try chatting with the seller and switching users. A signed-in artisan can upload a small photo and edit a draft before publishing.
6. For two demo sessions at once, use two tabs of the same local server. Data is shared by origin. Each tab keeps its own selected actor. The offline outbox retries messages on reconnection. A second delivery of the same message ID is ignored.

## Project structure

- `src/App.jsx` contains navigation, account menus and route guards. `src/pages` contains shopping, account, artisan, mapping, checkout and assistant flows.
- `src/lib/store.jsx` connects the interface to React Query, persistent cart, saved products, local updates, Base44 subscriptions and offline chat.
- `src/lib/data.js` selects the local or cloud data adapter. The preview uses local browser storage with no shared server. Storage can be cleared in browser settings. New demo accounts use local test passwords and show simulated codes in the UI. Do not enter real private details. Anyone with access to this browser can select demo roles.
- `src/lib/i18n.js` holds 12 core language sets. English, Telugu and Hindi cover additional actions. Product records, some forms, helper text and errors remain in English. The app uses Tailwind, custom React components with Radix Dialog, Framer Motion, Lucide, Leaflet and a token-based CSS theme.
- `base44/entities` contains the eight schema files. `base44/functions/marketAction/domain.js` is shared by the demo and the cloud mutation handler. It checks actor identity, order ownership, current prices, transitions and payment references. The other functions are `analyzeProduct`, `gramAgentChat` and `verifyPayment`.

## Connecting a Base44 development project

This optional integration has not been deployed or tested against a live tenant. The local demo runs without it.

1. Link the source directory to a separate Base44 development project. Review the entity definitions and permissions before applying them. Use the Base44 CLI or project editor to provision the entities and functions. Keep the platform's built-in User permissions and administrative role controls. Only the server should have service-role access.
2. Configure email verification, password reset and authorized redirects. Enable Google login and hosted MFA as needed. Allow the local testing origin. Configure file uploads and Core.InvokeLLM for the two AI functions.
3. Copy `.env.example` to `.env.local` and set your project ID and public app URL. Restart Vite. Vite variables are browser-visible. Never place tokens, service keys or confidential credentials there.
4. Create two test accounts and publish test listings. The cloud catalog starts with actual project records. No sample products are uploaded. Verify access policies, callbacks, message delivery and cross-account updates on that project. The cloud app uses the configured hosted provider for MFA. Local email codes and local profile switching are simulations.
5. Leave the optional merchant UPI ID blank for COD-only testing. The UTR check validates format and checks earlier submissions. A merchant must reconcile receipts separately. No bank or payment gateway confirms funds here. An advance and a full UPI reference require the artisan's acknowledgement before fulfilment.

## Before accepting real orders

Use server-side payment reconciliation and atomic, idempotent writes for payment references and multi-item orders. The current cloud implementation creates one order per line and checks prior references before writing. It does not provide transactional guarantees for simultaneous writes or partial failures. Review access controls, upload limits, abuse protection, data retention and notification delivery. Add pagination beyond the current per-entity query limits and test with native speakers and appropriate devices. Use real merchant data with permission. The preview is for evaluation.

## Assets

Generated craft photographs are included in `src/assets`. Fraunces and Inter are bundled from Fontsource. The map uses OpenStreetMap tiles via Leaflet. Dependency license notices are collected in `THIRD-PARTY-NOTICES.txt`.
