# Developed Grama Bharosa
[Open the public demo](https://grama-bharosa-oryn-m23.excellentbook16384.chatgpt.site)

Mobile-first prototype in a separate folder so the original project stays intact. Use fictional names and test numbers. Upload only non-sensitive sample images and text you may share publicly. No real transactions.

## Run on Windows
Use Node.js 24 with built-in SQLite. From this directory run `node server.mjs` and open http://localhost:8787 or double-click start.bat. The local server only listens on loopback. It creates market.db and secret locally. Local records are separate from hosted records. Run `node test.mjs` to check hosted handler rules with an in-memory storage adapter.

## Two browser test
1. Choose display and speech languages separately. Continue with Oryn or choose Sell. Register using the same ten test digits twice. Microphone recognition may use the browser provider's servers. Type if speech is unsupported.
2. Add four different views. Set price, COD deposit per unit or online options. Optionally publish a short story and district. Check the review screen before publishing. Reload after a network interruption to resume queued photos. Drafts are stored in IndexedDB on this device, without app-level encryption.
3. Open an incognito window as buyer. Refresh Home. Choose the new item, enter quantity, price offer, preferred payment and customization. Send a request. Open Requests and Refresh in seller window, respond and refresh as buyer. There is no charge or delivery.
4. Swipe right from Home or select Stories. Tap Play, Read aloud or Ask Oryn. Try “Next”, “Products”, “Stop”. Sample artisan stories are fictional. A map link opens a district search.
   
## Architecture and limits
web/ is the client. server.mjs runs local SQLite. worker.js is the hosted request handler with an R2 BUCKET binding. Run python bundle.py to generate a self-contained Worker module with embedded client assets. Session ownership is tied to the browser cookie. The hosted registration checks matching digits and stores a flag only. Clearing cookies loses access. Hosted listing and request scans are bounded to 80 keys per collection for demonstration. No moderation, account recovery, production identity, verified payments, logistics, translation, live external price feeds or generative product analysis. Voice commands are rules, supported voices vary by device, localization is partial. Contact checks catch common formats only. Add abuse controls, upload validation, deletion and retention controls, private message indexing, identity verification and production provider integrations before a real launch.
