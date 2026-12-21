# Domain model

Fair Booking is a B2B application. Our company runs a stand at a fair for 2–3 days. Visitors from partner and customer companies come to the stand and book meeting slots with our representatives. A meeting can lead to a business opportunity with the visitor's company.

## Glossary

| Term             | Meaning                                                                      |
| ---------------- | ---------------------------------------------------------------------------- |
| Fair             | An event with dates, a location and a stand run by our company               |
| Representative   | One of our company's people who meets visitors in a slot                     |
| Slot             | A free-form time window at a fair, with at least one representative          |
| Company          | A customer or partner company; visitors belong to one                        |
| Contact          | A person from a company (a visitor); email is optional                       |
| Registration     | A contact taking part in a slot                                              |
| Opportunity      | A business opportunity with the visitor's company, created after a meeting   |
| Fair access code | A code shown as a QR code at the stand; lets visitors register without login |

## Roles

| Role          | Source         | Can do                                                                                      |
| ------------- | -------------- | ------------------------------------------------------------------------------------------- |
| `Admin`       | Entra app role | Everything a FairManager can, plus manage fairs and representatives                         |
| `FairManager` | Entra app role | Manage slots, companies, contacts, registrations and opportunities                          |
| Visitor       | No login       | View a fair's open slots and register themselves and colleagues, using the fair access code |

## Entities

```mermaid
erDiagram
    FAIR ||--o{ SLOT : has
    FAIR ||--o{ FAIR_REPRESENTATIVE : staffs
    REPRESENTATIVE ||--o{ FAIR_REPRESENTATIVE : "works at"
    SLOT ||--|{ SLOT_REPRESENTATIVE : "is held by"
    REPRESENTATIVE ||--o{ SLOT_REPRESENTATIVE : holds
    COMPANY ||--o{ CONTACT : employs
    COMPANY ||--o{ SLOT : "meets in"
    SLOT ||--o{ REGISTRATION : has
    CONTACT ||--o{ REGISTRATION : "takes part in"
    SLOT ||--o{ OPPORTUNITY : "leads to"
    COMPANY ||--o{ OPPORTUNITY : "is about"
    REPRESENTATIVE ||--o{ OPPORTUNITY : owns
```

### Fair

`id`, `name`, `location`, `timeZone` (IANA, e.g. `Europe/Berlin`), `startsOn`, `endsOn`, `status` (`draft` | `active` | `closed`), `accessCode`, `createdBy`, `createdAt`, `updatedAt`, `version`

### Representative

`id`, `displayName`, `email`, `entraObjectId` (nullable, unique), `active`

A representative doesn't need a login. If they have one, `entraObjectId` links them to their Entra account.

### FairRepresentative

`fairId`, `representativeId`: the representatives working at a fair.

### Slot

`id`, `fairId`, `startsAt`, `endsAt` (UTC), `status` (`open` | `booked` | `completed` | `cancelled`), `companyId` (nullable until booked), `notes`, `createdBy`, `version`

### SlotRepresentative

`slotId`, `representativeId`

### Company

`id`, `name`, `website`, `country`, `verified`, `createdVia` (`staff` | `visitor`), `version`

### Contact

`id`, `companyId`, `firstName`, `lastName`, `jobTitle`, `email` (optional), `phone` (optional)

### Registration

`id`, `slotId`, `contactId`, `registeredVia` (`staff` | `visitor`), `registeredByContactId` (nullable), `createdAt`. Unique on (`slotId`, `contactId`).

### Opportunity

`id`, `slotId`, `companyId`, `ownerRepresentativeId`, `title`, `description`, `status` (`new` | `qualified` | `won` | `lost`), `estimatedValue` (optional), `createdBy`, `version`

### Technical tables

- **AuditEvent:** `id`, `actor`, `entityType`, `entityId`, `action`, `before`, `after`, `occurredAt`
- **OutboxMessage:** `id`, `type`, `payload`, `status`, `attempts`, `createdAt`, `dispatchedAt` (see [ADR 0006](adr/0006-async-notifications-outbox-sqs.md))

## Business rules

1. A slot ends after it starts and lies within the fair's dates (in the fair's time zone).
2. A slot has at least one representative, and every representative on it works at that fair.
3. A representative can't be in two overlapping slots that aren't cancelled. The service checks this in a transaction; a PostgreSQL exclusion constraint can enforce it later.
4. A slot belongs to one visitor company. All registered contacts belong to that company. _(Assumption: one company per meeting.)_
5. A slot becomes `booked` with its first registration and goes back to `open` if the last registration is removed.
6. Public registration needs an `active` fair and a valid fair access code, and is rate limited.
7. A visitor can pick an existing company or enter a new one. New companies from visitors are `verified = false` until a FairManager reviews them.
8. Contact email is optional. Contacts without email get no email notifications.
9. Only a FairManager or Admin creates an opportunity, from a `booked` or `completed` slot. Its company is the slot's company.
10. Every change made by staff is written to the audit log. Concurrent edits are detected with the `version` column (HTTP 409 on conflict).

## Use cases

**Admin:** create and edit fairs, activate and close a fair, rotate the access code, manage representatives and assign them to fairs.

**FairManager:** create and edit slots during the fair, book a slot for a visitor at the counter, manage companies and contacts, review visitor-created companies, mark slots completed, create and update opportunities.

**Visitor:** scan the QR code, see open slots, choose a slot, enter their company and details, add colleagues, and get a confirmation on screen (and by email if they gave one).

## Notifications

- Assigned representatives get an email when visitors register for their slot.
- Contacts with an email get a confirmation with a calendar file (`.ics`).
- Later: a daily summary per fair for FairManagers.

## Open questions

- Retention: how long to keep visitor data after a fair without an opportunity (GDPR)?
- Duplicate contacts: without email, the same person may be entered twice. Is a merge function needed?
- Do representatives need to log in, e.g. to see their own schedule?
