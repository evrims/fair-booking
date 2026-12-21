# 0004: Public visitor registration with a fair access code

- Status: accepted
- Date: 2026-12-21

## Context

Visitors register for slots with their own phone or computer, without an account, and can register colleagues. Email is optional, so email confirmation can't be used to prevent abuse.

## Decision

- Each fair has an access code. The stand shows a QR code with a URL like `https://…/f/{fairSlug}?code={accessCode}`.
- Public endpoints under `/public/fairs/{slug}/…` require the access code and an `active` fair.
- Admins can rotate the code (e.g. daily); old codes stop working immediately.
- Public endpoints are rate limited per IP and per fair.
- Public responses show only what visitors need: open slots with times and representatives' display names, never contacts or other companies' data.
- Companies created by visitors are `verified = false` until a FairManager reviews them.

## Consequences

- In practice, only people who have been at the stand (or received the link) can register.
- A shared or leaked code allows registrations until it is rotated; rate limiting and staff review limit the damage.
- No CAPTCHA or account system needed for now.

## Alternatives considered

- **Fully open public endpoints:** easiest, but open to spam.
- **Visitor accounts or magic links by email:** too much friction at a stand, and email is optional.
