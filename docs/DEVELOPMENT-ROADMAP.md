# Development roadmap

Stage 1 is the foundation in this repository. Later stages should not start by filling screens with fake provider responses.

## Stage 2 — WhatsApp Cloud API

- Embedded Signup code exchange and encrypted token storage
- Phone number sync from Graph
- Inbound webhook verification and message persistence
- Outbound template and session messages through the worker
- Delivery status updates
- Supabase Realtime on conversation rows after the messages are real

## Stage 3 — Campaigns and automations

- Template submission to Meta
- Audience selection that refuses opted-out contacts
- Scheduled sends through `campaign.schedule`
- Retry and failure records
- Automation runner for the triggers already stored on drafts

## Stage 4 — Billing

- M-Pesa STK push against the Daraja API
- Stripe Checkout for international cards
- Invoices and payments written only from verified provider events
- Upgrade and downgrade that follows those events
- Usage enforcement against the live monthly message counter

## Stage 5 — Operations

- Email delivery for invitations and password-adjacent product mail
- Webhook delivery with signed retries
- Media in Supabase Storage
- Move the runtime database role off the table owner and tighten organisation insert
- Production observability, backups, and a reviewed privacy policy

## Explicitly out of scope

QR-based WhatsApp Web sessions, unofficial libraries that drive a personal WhatsApp account, simulated successful charges, and demo numbers presented as live WhatsApp statistics.
