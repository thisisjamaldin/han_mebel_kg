# Han Mebel Studio

The [online dashboard](https://thisisjamaldin.github.io/han_mebel_kg/) runs on GitHub Pages with Supabase Storage, Postgres and the `han-studio` Edge Function. It does not require Supabase Auth or a local computer. The private studio key is supplied separately to the owner. Never commit it.

## Connect Instagram and Gemini

1. Open the dashboard and unlock it using your private studio key.
2. Create a Business app at [Meta for Developers](https://developers.facebook.com/apps/) and add Instagram API with Instagram Login. Use an Instagram Business or Creator account.
3. In Settings enter the Instagram App ID, Instagram App Secret and your Gemini API key. Save securely.
4. Copy the OAuth redirect URI, webhook URL and verify token from Settings into your Meta app. Subscribe to messages. Configure permissions and add your Instagram account as an authorized tester if required. Accept any tester invitation in Instagram.
5. Select Connect Instagram and authorize. Meta may require App Review and advanced access for accounts outside app roles.
6. Upload a JPEG, MP4 or MOV, generate and review the caption, then publish. Enable automatic replies in Settings only after reviewing the privacy implications.

## Limits and privacy

- The inbox shows text messages received through webhooks after configuration. Instagram messaging permissions and time windows apply.
- Published captions can be revised in Posts and copied into Instagram for editing.
- Video processing can take time. Use Check publishing status to finish publishing.
- Media is kept in private Supabase Storage. Files over 12 MB cannot be analyzed by Gemini. Uploads are limited to 20 MB.
- Tokens may expire. The service attempts refresh on use after seven days. Reconnect if authorization expires.
- Google Gemini receives selected media and, when automatic replies are enabled, customer messages. Free tiers have usage limits.
- Live Instagram authorization, publishing and webhook delivery require Meta configuration and must be verified with the owner's account.

## Security and deployment

The Edge Function checks a high-entropy studio key against its server-side SHA-256 hash. The key stays in browser session storage until the studio is locked or the tab is closed. Treat it as a password and rotate it if exposed. The server verifies Meta webhook signatures and short-lived single-use OAuth state. Credentials are encrypted server-side using a key derived from the Supabase service role key. Rotating that key requires re-entering saved credentials and reconnecting.

The SQL migrations and Edge Function source are included in this repository. Keep the service role key, studio key, Meta app secret and Gemini key out of GitHub. Earlier local files are retained for reference and are not needed by the hosted dashboard.
