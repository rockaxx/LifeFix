# LifeFix

LifeFix is a responsive workspace for everyday questions, photos, documents, reminders, expenses, shopping and calculations. The dark dashboard follows the supplied visual concept. Guests can use manual tools with browser-local storage.

## Run locally

Use Node.js 24 LTS.

```sh
npm ci
npm run dev
```

Open [LifeFix locally](http://localhost:3000). Copy `.env.example` to `.env.local` to enable integrations. Restart the server after changing config. The production service worker registers on HTTPS or localhost.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The SQL checks use a disposable PostgreSQL database. Run `tests/sql/setup.sql`, both migrations, then `tests/sql/workspace.sql` with `psql -v ON_ERROR_STOP=1`. The setup file creates the test roles and a minimal auth schema.

## Local AI

LifeFix sends AI requests to Ollama or llama.cpp on infrastructure you control. Start [Ollama](https://docs.ollama.com/) with cloud features disabled and download the model.

```sh
ollama pull qwen3.5:9b
```

Set `OLLAMA_NO_CLOUD=1` in the Ollama server environment. Set `LIFEFIX_AI_PROVIDER=ollama` and `OLLAMA_MODEL=qwen3.5:9b` in LifeFix. The default endpoint is `127.0.0.1:11434`. Qwen3.5 4B uses less memory.

On Windows, `./scripts/start-local-ai.ps1` opens LifeFix and starts the configured model. It uses the llama.cpp Vulkan runtime and matching GGUF and vision projector files in `%LOCALAPPDATA%/LifeFix-AI` if available. Use `-Model qwen3.5:9b` or `-Model qwen3.5:4b` to select an installed model, and `-ServerOnly` to start only the runner. On other hosts you can serve a compatible multimodal GGUF with llama.cpp and set `LLAMACPP_BASE_URL` and `LLAMACPP_MODEL` to the address and model alias.

The app and PWA talk to the LifeFix HTTPS server. Keep inference on that server or a private network. For higher quality on a GPU host, evaluate [Qwen3.6 27B](https://huggingface.co/Qwen/Qwen3.6-27B) with `ollama pull qwen3.6:27b` and `OLLAMA_MODEL=qwen3.6:27b`. Its Ollama Q4 weights and vision projector use about 19 GB before context and runtime overhead. A 24 GB GPU is a starting point for testing. Measure memory, latency and concurrent load before opening the public endpoint.

AI supports text, photos and PDF. PDF preprocessing reads up to six pages and uses vision on up to two scanned pages. Upload a smaller page range to analyze the rest.

LifeFix allows two minutes for an AI request by default. On slower hosts, raise `LIFEFIX_AI_TIMEOUT_MS` up to `280000` and set the hosting proxy timeout to at least the same duration.

## Integrations

| Capability | Setup |
| --- | --- |
| AI assistant and scanner | Ollama uses `OLLAMA_MODEL` and `OLLAMA_BASE_URL`. llama.cpp uses `LLAMACPP_BASE_URL` and `LLAMACPP_MODEL`. An authenticated llama.cpp endpoint uses `LLAMACPP_API_KEY_FILE` or `LLAMACPP_API_KEY`. Uploads support JPEG, PNG, WebP and PDF up to 4 MB. |
| Accounts and sync | Create a Supabase project and apply the SQL migrations in order. Set the public URL, publishable key and server secret. Enable email and Google in Supabase Auth. Add `/auth/callback` to permitted redirect URLs. Sign-up confirmation uses PKCE with the initiating browser. Account export and deletion are available in Profile. |
| Rate limits | Apply the Supabase migrations and set the secret for shared limits across instances. Otherwise limits live in process memory. Set `LIFEFIX_TRUSTED_IP_HEADER` only for a header your deployment proxy overwrites. |
| PriceRadar | Open Food Facts supplies food barcode identification. Set `OPEN_FOOD_FACTS_USER_AGENT` with operator contact information. Set `SERPAPI_API_KEY` for live Google Shopping offers. Listings show provider, retailer and fetch time. |
| Notifications | Generate VAPID keys, set the VAPID values and a random `LIFEFIX_JOB_SECRET`. Schedule `POST /api/jobs/reminders` with `Authorization: Bearer <secret>` from a scheduler. Run every few minutes. Users enable push from Profile in production. |
| Advertising | Set `LIFEFIX_AD_FRAME_URL` to a publisher-managed HTTPS page on a separate origin. The home slot loads after consent and runs in a sandboxed frame. Validate your ad network against this sandbox before enabling it. |
| Currency rates | Frankfurter supplies reference rates through a fixed server endpoint. The calculator shows the observation date. |

## Deploy

Deploy as a Node.js Next.js application with HTTPS. Set `NEXT_PUBLIC_SITE_URL` before building to generate correct canonical URLs, sitemap and OAuth redirects. Configure secrets in your deployment platform. Public config values are available to the browser. Keep provider and Supabase secret keys server-side.

Verify the configured AI model with an image and a PDF, test account isolation with two accounts, test push on an installed PWA and check real offers in each launch market. The first deployment needs the host and operator’s privacy details, provider agreements and market-specific publishing checks.

## Current limits

- The navigation, home dashboard, tool names and descriptions support English, Slovak, Czech, German, Spanish and French. Detailed forms and SEO copy are English.
- Guest changes stay on the current device. Signing in opens a separate synchronized workspace. Network access is required to launch the application and reach providers. The PWA displays an offline recovery page when disconnected.
- Saved offer history is based on offers the user records. Price targets are checked against saved offers. Full historical feeds, background price-drop alerts and verified local inventory need additional providers.
- Salary and tax estimates use rates entered by the user. Country-specific payroll and tax tables are outside the present calculators.
- AdSense publisher configuration, native AdMob, affiliate partnerships and signed native app releases require external setup. The repository contains the PWA and an isolated opt-in web ad slot.
