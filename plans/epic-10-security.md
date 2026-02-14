# EPIC 10: Security, Privacy & Compliance — Implementation Plan

## Context

EPIC 2 (backend core) is merged with auth, users, validation, and global guards/filters/interceptors. The backend has no security hardening yet — CORS is wide open (`app.enableCors()` with no restrictions), no security headers, no rate limiting, no audit trail, and no consent or data deletion capabilities. This epic adds the security/compliance layer required for DPDP Act 2023 compliance and responsible handling of sensitive mental health data.

**Scope** (per user request): Rate limiting, Helmet.js, CORS config, data deletion endpoint, consent management, audit logging, input sanitization. SQLCipher skipped.

## Implementation Steps

---

### Step 1: Helmet + CORS + Rate Limiting

**Install deps** — add to `apps/backend/package.json`:
- `helmet` (runtime)
- `@nestjs/throttler` (runtime)

**Modify** `apps/backend/src/config/configuration.ts`:
- Extend `AppConfig` with `cors.allowedOrigins: string[]` and `rateLimit.ttl` / `rateLimit.limit`
- Defaults: origins = `http://localhost:8081,http://localhost:19006`, ttl = 60000ms, limit = 100
- Read from `CORS_ALLOWED_ORIGINS`, `RATE_LIMIT_TTL`, `RATE_LIMIT_MAX` env vars

**Modify** `apps/backend/src/main.ts`:
- Add `app.use(helmet())` before pipes
- Replace `app.enableCors()` with configured CORS: `origin: allowedOrigins`, explicit methods/headers, `credentials: true`
- Get ConfigService from app to read cors config

**Modify** `apps/backend/src/app.module.ts`:
- Import `ThrottlerModule.forRootAsync()` reading config from ConfigService
- Add `ThrottlerGuard` as second `APP_GUARD`

---

### Step 2: Input Sanitization Pipe

**Install** `xss` package (runtime dep in `apps/backend/package.json`)

**Create** `apps/backend/src/common/pipes/sanitize.pipe.ts`:
- Global pipe that runs on `body` payloads only
- Recursively sanitizes all string values in the DTO using `xss()` (strips HTML/script tags)
- Handles nested objects and arrays
- Non-body args (params, query) pass through untouched

**Modify** `apps/backend/src/main.ts`:
- Register `SanitizePipe` as second global pipe (after `ValidationPipe`)
- Order: ValidationPipe strips unknowns first, then SanitizePipe strips XSS

---

### Step 3: Audit Logging Module

**Create** `packages/shared/src/types/audit.ts`:
- `AuditAction` type: `'CREATE' | 'READ' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'CONSENT_GRANTED' | 'CONSENT_REVOKED' | 'DATA_DELETION_REQUESTED' | 'DATA_DELETION_COMPLETED'`
- `AuditResource` type: `'user' | 'screening' | 'referral' | 'alert' | 'consent' | 'auth'`
- `AuditLogEntry` interface

**Modify** `packages/shared/src/types/index.ts` and `packages/shared/src/index.ts` to export new types.

**Create** `apps/backend/src/audit/` module:

| File | Purpose |
|------|---------|
| `schemas/audit-log.schema.ts` | Mongoose schema — `user_id`, `action`, `resource`, `resource_id`, `ip_address`, `user_agent`, `metadata`, `created_at`. Indexes: `user_id`, `created_at` (TTL 2 years), `{user_id, action}` compound |
| `audit.service.ts` | `log(params)` — fire-and-forget write, catches errors silently (never crashes request). `findByUser(userId)` — returns last 100 entries sorted by created_at desc |
| `audit.interceptor.ts` | Global interceptor: maps HTTP method → AuditAction, maps URL path → AuditResource via regex patterns, extracts user from request. Uses `tap()` to log after response. Skips `/health`. **Never logs request/response bodies** (screening content protection) |
| `audit.module.ts` | `@Global()` module so AuditService is injectable everywhere without explicit imports |

**Modify** `apps/backend/src/app.module.ts`:
- Import `AuditModule`
- Register `AuditInterceptor` as `APP_INTERCEPTOR`

---

### Step 4: Consent Management Module

**Create** `packages/shared/src/types/consent.ts`:
- `ConsentScope`: `'data_collection' | 'asha_notifications' | 'analytics'`
- `ConsentStatus`: `{ data_collection: boolean, asha_notifications: boolean, analytics: boolean }`
- `ConsentRecord` interface

**Modify** shared types barrel exports.

**Create** `apps/backend/src/consent/` module:

| File | Purpose |
|------|---------|
| `schemas/consent.schema.ts` | Mongoose schema — `user_id`, `scope`, `granted`, `granted_at`, `revoked_at`, `ip_address`, `created_at`, `updated_at`. Unique compound index: `{user_id, scope}` |
| `dto/update-consent.dto.ts` | `scope` (IsIn 3 values) + `granted` (IsBoolean) |
| `consent.service.ts` | `getConsentStatus(userId)` — returns all 3 scopes as booleans. `updateConsent(userId, scope, granted, ip)` — upsert with audit log. `initializeConsents(userId, ip)` — bulk upsert defaults on signup (data_collection=true, others=false). `deleteByUser(userId)` — used by data deletion |
| `consent.controller.ts` | `GET /consent` — current status. `PUT /consent` — update single scope |
| `consent.module.ts` | Exports `ConsentService` for DataDeletionModule |

**Modify** `apps/backend/src/app.module.ts` — import `ConsentModule`

---

### Step 5: Data Deletion Endpoint

**Create** `apps/backend/src/data-deletion/` module:

| File | Purpose |
|------|---------|
| `schemas/anonymized-safety-record.schema.ts` | Schema for preserved safety records: `original_screening_id`, `screening_type`, `severity`, `safety_flag` (always true), `screening_created_at`, `anonymized_at`, `district`, `state`. **No user_id** — irreversibly anonymized |
| `data-deletion.service.ts` | `deleteAllUserData(userId, ip)` — cascade: (1) audit log deletion request, (2) preserve safety-flagged screenings → anonymized_safety_records, (3) delete screenings, referrals, asha_alerts collections via raw MongoDB driver (handles missing collections gracefully since EPIC 5/7 not built yet), (4) delete consents via ConsentService, (5) delete user, (6) audit log completion. Returns `DeletionResult` summary |
| `data-deletion.controller.ts` | `DELETE /users/me/data` — auth-protected, calls service with user ID and IP |
| `data-deletion.module.ts` | Imports UsersModule, ConsentModule. Registers AnonymizedSafetyRecord schema |

**Modify** `apps/backend/src/app.module.ts` — import `DataDeletionModule`

**Key safety constraint**: Safety-flagged screenings are copied to `anonymized_safety_records` (no user_id) before deletion. This satisfies both DPDP right-to-erasure and the immutable safety flag requirement.

---

### Step 6: Tests

| Test file | What it covers |
|-----------|---------------|
| `test/sanitize.pipe.spec.ts` | XSS stripping, nested objects, arrays, non-body passthrough |
| `test/audit.service.spec.ts` | `log()` writes, error swallowing, `findByUser()` |
| `test/audit.interceptor.spec.ts` | Method→action mapping, path→resource mapping, health skip, user extraction |
| `test/consent.service.spec.ts` | `getConsentStatus()`, `updateConsent()`, `initializeConsents()`, `deleteByUser()` |
| `test/consent.controller.spec.ts` | GET/PUT /consent with mocked service |
| `test/data-deletion.service.spec.ts` | Full cascade, safety preservation, graceful missing collections |
| `test/data-deletion.controller.spec.ts` | DELETE /users/me/data with mocked service |

All tests use existing patterns: `@nestjs/testing` Test.createTestingModule, `getModelToken()` for Mongoose mocks, jest.fn() for service mocks.

---

## Commit Strategy

| # | Commit message | Scope |
|---|---------------|-------|
| 1 | `feat(security): add Helmet, CORS whitelist, and rate limiting` | Steps 1 |
| 2 | `feat(security): add XSS input sanitization pipe` | Step 2 |
| 3 | `feat(security): add audit logging module with global interceptor` | Step 3 |
| 4 | `feat(security): add consent management with granular scopes` | Step 4 |
| 5 | `feat(security): add data deletion endpoint with safety record preservation` | Step 5 |
| 6 | `test(security): add tests for all EPIC 10 modules` | Step 6 |

## Files Summary

**Modified** (6):
- `apps/backend/package.json` — add helmet, @nestjs/throttler, xss
- `apps/backend/src/main.ts` — Helmet, CORS, SanitizePipe
- `apps/backend/src/app.module.ts` — ThrottlerModule, AuditModule, ConsentModule, DataDeletionModule, guards/interceptors
- `apps/backend/src/config/configuration.ts` — cors + rateLimit config
- `packages/shared/src/types/index.ts` — audit + consent exports
- `packages/shared/src/index.ts` — audit + consent re-exports

**Created** (19):
- `apps/backend/src/common/pipes/sanitize.pipe.ts`
- `packages/shared/src/types/audit.ts`
- `packages/shared/src/types/consent.ts`
- `apps/backend/src/audit/schemas/audit-log.schema.ts`
- `apps/backend/src/audit/audit.service.ts`
- `apps/backend/src/audit/audit.interceptor.ts`
- `apps/backend/src/audit/audit.module.ts`
- `apps/backend/src/consent/schemas/consent.schema.ts`
- `apps/backend/src/consent/dto/update-consent.dto.ts`
- `apps/backend/src/consent/consent.service.ts`
- `apps/backend/src/consent/consent.controller.ts`
- `apps/backend/src/consent/consent.module.ts`
- `apps/backend/src/data-deletion/schemas/anonymized-safety-record.schema.ts`
- `apps/backend/src/data-deletion/data-deletion.service.ts`
- `apps/backend/src/data-deletion/data-deletion.controller.ts`
- `apps/backend/src/data-deletion/data-deletion.module.ts`
- `apps/backend/test/sanitize.pipe.spec.ts`
- `apps/backend/test/audit.service.spec.ts`
- `apps/backend/test/audit.interceptor.spec.ts`
- `apps/backend/test/consent.service.spec.ts`
- `apps/backend/test/consent.controller.spec.ts`
- `apps/backend/test/data-deletion.service.spec.ts`
- `apps/backend/test/data-deletion.controller.spec.ts`

## Verification

1. `npm install` in `apps/backend/` — deps resolve
2. `npm run typecheck` from root — all files compile
3. `cd apps/backend && npm test -- --testPathPattern=sanitize` — sanitize pipe tests pass
4. `cd apps/backend && npm test -- --testPathPattern=audit` — audit tests pass
5. `cd apps/backend && npm test -- --testPathPattern=consent` — consent tests pass
6. `cd apps/backend && npm test -- --testPathPattern=data-deletion` — deletion tests pass
7. Manual: `curl` to verify Helmet headers present, CORS rejects unknown origin, throttler returns 429
