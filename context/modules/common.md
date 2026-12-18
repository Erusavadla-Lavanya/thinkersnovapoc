# Module: common

> Last verified: 2026-12-18
> Sources: backend/src/common/crypto.util.ts

**Keywords:** encryption, encrypt, decrypt, data encryption key

## Backend files
`backend/src/common/crypto.util.ts`: AES-256-GCM encryption for PAN, Aadhaar and personal documents, used by the profile module. The key is `DATA_ENCRYPTION_KEY` (environment-configuration.md); `encryptionEnabled()` is false without it. Not a Nest module.

## Rules
Losing or changing the key makes stored identity data unreadable.

## Tests
Covered by `backend/src/profile/profile.service.spec.ts`.
