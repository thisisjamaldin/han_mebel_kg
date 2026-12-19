# Han Mebel Studio — hosted edition

The GitHub Pages dashboard uses Supabase Auth, Storage, Postgres and the `han-studio` Edge Function. Instagram uses Meta's Instagram Login API. No Instagram password or local worker is required.

## Connect

1. In [Supabase Authentication](https://supabase.com/dashboard/project/zdwmcvactkhneaciuoqm/auth/users), create a user for yourself with email and password. Disable public signups in Auth settings if this is a private single-owner studio.
2. Create a Business app at [Meta for Developers](https://developers.facebook.com/apps/). Add Instagram API with Instagram Login. Use a Business or Creator Instagram account.
3. Open the [hosted dashboard](https://thisisjamaldin.github.io/han_mebel_kg/) and sign in using the Supabase user. In Settings enter the Instagram App ID and Instagram App Secret from the Instagram product setup, plus your Gemini API key. Save.
4. Copy the OAuth redirect URI displayed in Settings to the Meta Instagram Login configuration. Copy the webhook URL and verify token to Meta's Instagram webhook configuration and subscribe to messages. Enable the app's required permissions and add your Instagram account as an authorized tester while the app is in development. Accept any tester invitation on Instagram.
5. Select Connect Instagram and authorize the account. The app requests basic, content publishing and message management permissions. Meta may require App Review and advanced access for accounts outside app roles. Check the Meta dashboard for current requirements.
6. Upload a JPEG, MP4 or MOV, generate a caption and review it before publishing. Enable automatic replies only after reviewing the customer privacy implications.

## Limitations

- The inbox displays text messages received through webhooks after configuration. Instagram messaging rules and time windows apply.
- Published captions cannot reliably be edited through the Instagram API. The Posts tab can generate a revised caption and link to the post for editing in Instagram.
- Video processing may take time. Use Check publishing status to finish publishing.
- Media is kept in a private Supabase Storage bucket. Files over 12 MB cannot be analyzed by Gemini in this version. Manage storage usage in Supabase.
- Meta tokens expire. The service attempts refresh on use after seven days; reconnect if authorization expires. Automatic refresh during long idle periods is not configured.
- Free tiers have usage limits. Google Gemini receives media selected for analysis and messages when auto-reply is enabled.
- Live Instagram authorization, publishing and webhook delivery require your Meta app configuration and have not been tested with your account.

## Deployment

The SQL migration and Edge Function source are included in the repository root as `202612190002_hosted_studio.sql` and `han-studio-edge.ts`. Older local-worker files are unused by this hosted edition. The function verifies Supabase user tokens for dashboard actions and verifies Meta signatures for incoming webhooks. Its public callback validates a short-lived, single-use OAuth state. Secrets are encrypted server-side using a key derived from the Supabase service role key. Rotating that key requires re-entering saved credentials and reconnecting. Keep service role keys private. Never place Meta or Gemini secrets in GitHub or browser code.
