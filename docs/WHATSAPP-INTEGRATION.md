# WhatsApp integration

Chatflow will use the official WhatsApp Cloud API and Meta Embedded Signup. It will not automate WhatsApp Web or present a QR pairing flow.

Stage 1 prepares the module and the data model. It does not complete a connection.

## Module

`apps/web/src/modules/whatsapp/config.ts` reads:

- `META_APP_ID`
- `META_APP_SECRET`
- `META_EMBEDDED_SIGNUP_CONFIG_ID`
- `CREDENTIAL_ENCRYPTION_KEY`

`META_APP_SECRET` is never returned to the page. If any value is missing, `/dashboard/whatsapp` lists the missing names and leaves the signup button disabled. If they are all present, the page still does not load the Facebook SDK or exchange a code. `exchangeEmbeddedSignupCode` throws until that step is implemented. No account is marked `CONNECTED`.

## Stored shape

`whatsapp_accounts` holds the business account id, display name, and status. `whatsapp_phone_numbers` holds the phone number id and display number. Tokens, when the exchange exists, belong on `oauth_connections` as AES-256-GCM ciphertext. See [DATABASE.md](DATABASE.md).

Disconnect updates the Chatflow status to `DISCONNECTED`. The button states that Meta is not called.

## Sending

Campaigns can be drafted, scheduled, and cancelled. Transitioning a campaign to `RUNNING` or `COMPLETED` is rejected in shared validation, so the product cannot claim a send. Opted-out contacts cannot be added as recipients. Unknown consent can be added and stays visible as unknown. Delivery analytics on the campaign page count stored recipient statuses and say that sending is not enabled.

The worker queue `message.send` fails any job with a Stage 1 explanation instead of calling Graph API.

## Next step

Implement the Embedded Signup callback on the server: exchange the code with `META_APP_SECRET`, encrypt the token, and insert the account and phone numbers returned by Graph. Only then should status become `CONNECTED`.
