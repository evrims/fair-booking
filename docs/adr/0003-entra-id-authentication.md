# 0003: Microsoft Entra ID for staff authentication, hosted on AWS

- Status: accepted
- Date: 2026-12-21

## Context

Staff (Admins and FairManagers) belong to an organization that uses Microsoft Entra ID. The application is hosted on AWS. Visitors don't have accounts.

## Decision

- Register two applications in Entra: the **web app** (single-page application, redirect URIs for localhost and production) and the **API** (exposes a scope `access_as_user` and defines app roles `Admin` and `FairManager`).
- The web app signs staff in with MSAL (authorization code flow with PKCE) and requests an access token for the API scope.
- The API validates every staff request's JWT: signature against Entra's JWKS endpoint, issuer (the tenant), audience (the API's client ID), expiry, scope and roles. Library: `jose`.
- Authorization uses the `roles` claim. `Admin` includes all `FairManager` permissions.
- Users are assigned to roles in Entra (Enterprise applications → Users and groups).
- Public visitor endpoints live under `/public` and don't use Entra (see [ADR 0004](0004-public-visitor-registration.md)).

## Consequences

- Entra is independent of the hosting platform; nothing Azure-specific runs on AWS.
- No passwords or user tables for staff in our system.
- A user's role changes take effect when they get a new token (usually within an hour).
- Tokens are held by MSAL in the browser. Access tokens are short-lived; the app stores them in session storage, not local storage.

## Alternatives considered

- **Backend-for-frontend with server-side sessions:** safer against token theft through XSS, but adds a session store and more moving parts. A good later exercise.
- **Amazon Cognito federated with Entra:** adds a second identity system without a benefit here.
