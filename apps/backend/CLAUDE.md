# Backend (NestJS)

## Stack
- NestJS 10+ with Mongoose ODM
- MongoDB Atlas (connection string in .env)
- Firebase Admin SDK for phone auth verification
- MSG91 for SMS delivery
- class-validator + class-transformer for DTOs

## Module Structure
Each feature is a NestJS module in `src/`:
- `auth/` — OTP send/verify, JWT issue/refresh
- `users/` — User CRUD, ASHA worker link, emergency contact
- `screenings/` — Screening records, scoring, trends
- `referrals/` — Referral management, auto-creation
- `alerts/` — ASHA SMS, emergency protocol
- `content/` — Self-care content serving
- `abdm/` — ABHA verification (sandbox)
- `analytics/` — Anonymized aggregations
- `common/guards/` — JWT auth guard
- `common/filters/` — Global exception filter
- `common/interceptors/` — Logging, response transform

## API Response Shape
All endpoints return: `{ success: boolean, data?: T, message?: string, error?: string }`

## Database Schemas
See `agent-docs/database-schema.md` for full schemas.
Collections: users, screenings, referrals, asha_alerts

## Testing
- `npm run test -- --testPathPattern=screenings` for single module
- Use `@nestjs/testing` Test module with mock providers
- Mock Firebase Admin SDK in tests (never call real Firebase in tests)

## Event Pattern
Screening creation emits events via NestJS EventEmitter:
- `screening.created` → triggers referral auto-creation + ASHA alert if severity ≥ moderate
- `user.worsening` → triggers ASHA alert if 3+ consecutive worsening screenings