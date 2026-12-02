---
name: api-contract
description: Agree an API contract (OpenAPI) between Backend and Frontend before either implements it, and change it only through review. Use when a feature crosses the frontend and backend boundary.
---

# API contract

1. **Backend drafts** `docs/api/<feature>.yaml` in OpenAPI 3: paths, request
   and response schemas, error codes, auth, and one example per response.
2. **Frontend reviews** it against the wireframes and FSD: are all fields the
   screens need there, are errors distinguishable, is pagination defined?
3. **Tech Lead approves** and the contract is merged as its own pull request.
4. Implementation tasks on both sides list the contract task in "Depends on"
   and stay blocked until it is merged.
5. **Changing it later:** a pull request to the contract, reviewed by the other
   side, before any code that depends on the change.

Backend notifies Frontend when the contract is merged and again when a mock or
preview endpoint is live. Those two messages are the integration points; skip
them and the two sides drift.

Errors use one shape everywhere:

```json
{ "error": { "code": "SLOT_TAKEN", "message": "This slot is already booked." } }
```
