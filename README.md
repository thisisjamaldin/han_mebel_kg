# Han Mebel Studio

A local Instagram workspace for Han Mebel. Prepare image and video captions with Gemini, publish through a visible Instagram browser, edit captions, view conversations and optionally enable automatic replies in the customer's language.

## Start on your computer

Install Node.js 20 or newer. In a terminal run

```sh
git clone https://github.com/thisisjamaldin/han_mebel_kg.git
cd han_mebel_kg
npm install
npm run install-browser
npm start
```

Open http://127.0.0.1:4173. On macOS, run this on the Mac itself. Keep the terminal and browser open while using Instagram or automatic replies. The public Pages site is a setup guide. It cannot run the local server.

## Configure

1. In Settings, enter a Gemini API key from Google AI Studio. The key remains in server memory until restart. Gemini usage is subject to Google's current quotas and terms.
2. Enter the Instagram username and password and select Sign in, or open the Instagram browser and sign in there. Complete any verification manually. The separate Chromium profile is stored under `.local/instagram` and contains session cookies. Protect this directory as a credential and never commit it.
3. Select media, add verified product details, generate and review the caption, then publish. Supported input formats are JPEG, PNG, WebP, MP4 and MOV up to 14 MB. Instagram may impose additional format restrictions.
4. Open Inbox and refresh to read conversations. Enable automatic replies in Settings only after reviewing the privacy implications. The worker checks for explicitly marked unread threads every minute and pauses on errors. Customer conversation text is sent to Google Gemini when automatic replies are enabled.
5. To edit a published caption, enter its Instagram URL and the current or replacement caption in Edit post. Gemini can revise the text before you submit. Instagram does not generally allow replacing media on an existing post through its edit screen.

## Supabase

The project URL and publishable key are configured in `server.js`. The migration in `the SQL migration file` creates an owner-protected `drafts` table. Create a user under Authentication in the Supabase dashboard, then sign in with that user's email and password in local Settings. Save captions from Create post and load them in Drafts. Only caption text is stored in Supabase. The access token stays in server memory and expires according to Supabase settings. Sign in again when it expires. Never use a service-role key in this application.

## Instagram browser integration

This implementation uses Playwright with a local, visible Chromium session. Instagram's interface and terms can change. Browser automation may be restricted by Instagram and may cause account challenges or limitations. No verification or security controls are bypassed. The worker stops on errors. Selectors and unread indicators are based on the English web interface and require live verification with your account. If Instagram changes its interface, update `instagram.js`. The worker has not been tested against a live account. Use the official Meta API for a more reliable production integration if you later choose to use an API.

## Security and privacy

The server binds to loopback only and checks host, origin and a per-process request token. Do not expose it through a public tunnel. Passwords and API keys are not written to application logs or configuration. Instagram's persistent browser profile holds cookies and may contain other browser data. Customer messages are read in memory. Auto-reply is off on restart. Review consent and privacy requirements before sending customer messages to Google. AI can make mistakes. Keep product claims and customer replies under review.

## Development

```sh
npm test
```

Tests cover validation and basic security helpers. Live Instagram, Gemini and Supabase sign-in require your own credentials and have not been exercised in automated tests.
