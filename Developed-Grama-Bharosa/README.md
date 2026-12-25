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

## Oryn and photo studio update
Use Talk to Oryn for follow-up questions by voice or text. A local nearest-example classifier and guided dialogue track the current product and cost/profit corrections in memory. No private transcripts are included. Optional free-form replies use Qwen3-0.6B via Transformers.js, downloaded on demand only. External assets and substantial device memory are required. This is not a fine-tuned language model. Generated text does not authorize transactions. Automated checks do not verify the download, speech hardware or language quality.

After choosing seller photos, select a view in AI photo studio. The included small neural network estimates brightness correction from five luminance percentiles. Adjust the strength and accept or revert. Only the chosen version uploads. The unadjusted resized JPEG stays in the browser draft until publication. The original file on the device is untouched. Training uses synthetic distributions only. To reproduce the weights use Python with NumPy and scikit-learn and run python train.py. No background replacement or invented detail.

Run node voice-test.mjs, node ai-test.mjs and node test.mjs from this directory. Rebuild the Worker with python bundle.py.
