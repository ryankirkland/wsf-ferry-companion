# Rider support

About and Send feedback share the compact Quick tour illustration and two-tone headings with More. About opens from More on the map and ends with Send feedback, Privacy and Terms. On support pages Quick tour stays in the phone footer and desktop sidebar. Feedback puts the form before the alternate contact options. Privacy and terms retain simple text headers.

Riders can reach the independent operator without signing in from the map, schedule footer, navigation or crossing controls. Keep the ambient wall view free of controls. The feedback form includes the page path and any manually entered details. It never copies the query or fragment. About, privacy and terms are static pages in the sitemap.

The privacy page explains the [MCP usage dashboard](mcp-usage.md), weekly network groups, offline country estimates and the limited 14-day API status logs. This operational measurement is separate from optional browser analytics.

## Delivery

API Gateway forwards POST /v1/feedback to notify-api. A decoy input, input limits, API throttling and conditional DynamoDB counters (five per source IP hash and 60 overall per UTC hour) protect a single destination. SES sends plain text to the existing operations inbox. Do not use untrusted fields for a subject, header or arbitrary recipient.

SES receives hello and alerts at the apex. mail.soundferries.com remains SES's bounce domain. A dedicated private bucket expires originals after seven days. SES invokes the inbox function after writing, with spam and virus verdicts. Only passing mail is forwarded, as text without attachments. Inbound forwarding has a separate limit of 60 per UTC hour. Overflows trigger the inbox error alarm. The bucket allows recovery after a forwarding failure. The deploy guard refuses to displace unrelated SES rules.

## Replying

Open the trusted soundferries.com/account/?reply= link at the top of the notification, sign in with the verified operations address, paste the listed address, and write a reply. Direct Gmail replies go back to Sound Ferries. Treat contact addresses as unverified and never disclose account details or codes. POST /v1/support/reply checks the owner ID token and exact recipient against a random ticket with a 30-day deadline. This avoids permanent SMTP credentials in Gmail. Messages without an address have no reply link.

## Account removal

DELETE /v1/account requires a verified ID token signed in within five minutes. The UI requires password reauthentication and a confirmation checkbox. A two-hour deletion marker blocks racing subscription writes and outlives the one-hour JWT. Delete both subscription rows, and matching email pointers before removing the Cognito identity by immutable subject. Retry if interrupted. Delivery counters expire on their original TTL. Suppression, expiring support contact records and mailbox correspondence remain independent.

The shared About and Feedback shoreline, form controls and page surfaces
follow the active [appearance](first-visit.md#light-across-the-app), including
when a visitor keeps the page open across sunset.
