# EPIC 2: Backend Core (Auth + Users + Database) — Implementation Plan

## Context

EPIC 1 (Monorepo & Shared Foundation) is complete. The shared package has all types (`User`, `ApiResponse`, etc.) and scoring constants. The backend has a minimal NestJS scaffold with a health controller. EPIC 2 builds the persistent identity layer: MongoDB connection, Firebase phone OTP auth, user CRUD, JWT guards, and global error handling. EPICs 5, 7, 8, 9 all depend on this.

## What Exists

- `apps/backend/src/main.ts` — NestJS bootstrap with global ValidationPipe + CORS
- `apps/backend/src/app.module.ts` — Minimal, only imports HealthController
- `apps/backend/src/health.controller.ts` — GET /health returning `ApiResponse<HealthData>`
- `packages/shared/src/types/user.ts` — `User`, `UserProfile`, `UpdateAshaWorkerDto`, `UpdateEmergencyContactDto`, `Language`, `Gender`
- `packages/shared/src/types/api.ts` — `ApiResponse<T>` interface
- `apps/backend/.env.example` — Template with MONGODB_URI, FIREBASE_*, JWT_*, PORT, NODE_ENV
- `apps/backend/package.json` — Has `@nestjs/mongoose`, `mongoose`, `class-validator`, `class-transformer` already

## File Structure (New Files)

```
apps/backend/src/
├── app.module.ts                          # MODIFY — wire up ConfigModule, MongooseModule, AuthModule, UsersModule
├── main.ts                                # MODIFY — add global exception filter
├── health.controller.ts                   # MODIFY — add DB connection status
├── config/
│   └── configuration.ts                   # NEW — typed config factory
├── auth/
│   ├── auth.module.ts                     # NEW
│   ├── auth.controller.ts                 # NEW — send-otp, verify-otp, refresh
│   ├── auth.service.ts                    # NEW — Firebase verify + JWT issue
│   ├── firebase.service.ts                # NEW — Firebase Admin SDK wrapper
│   ├── strategies/
│   │   └── jwt.strategy.ts               # NEW — Passport JWT strategy
│   ├── guards/
│   │   └── jwt-auth.guard.ts             # NEW — extends AuthGuard('jwt')
│   ├── decorators/
│   │   ├── current-user.decorator.ts      # NEW — @CurrentUser() param decorator
│   │   └── public.decorator.ts            # NEW — @Public() to skip auth
│   └── dto/
│       ├── send-otp.dto.ts                # NEW
│       ├── verify-otp.dto.ts              # NEW
│       └── refresh-token.dto.ts           # NEW
├── users/
│   ├── users.module.ts                    # NEW
│   ├── users.controller.ts               # NEW — GET/PUT /users/me, asha-worker, emergency-contact
│   ├── users.service.ts                   # NEW — CRUD logic
│   ├── schemas/
│   │   └── user.schema.ts                # NEW — Mongoose schema matching shared User type
│   └── dto/
│       ├── update-profile.dto.ts          # NEW
│       ├── update-asha-worker.dto.ts      # NEW
│       └── update-emergency-contact.dto.ts # NEW
└── common/
    ├── filters/
    │   └── http-exception.filter.ts       # NEW — global exception → ApiResponse shape
    └── interceptors/
        └── response.interceptor.ts        # NEW — wrap successful responses in ApiResponse
```

---

## Implementation Steps

### Step 1: Install Dependencies

Add to `apps/backend/package.json`:
```
dependencies:
  firebase-admin
  @nestjs/config
  @nestjs/jwt
  @nestjs/passport
  passport
  passport-jwt

devDependencies:
  @types/passport-jwt
```

Run `npm install` from monorepo root.

### Step 2: Configuration Module

**File: `src/config/configuration.ts`**
- Export a typed config factory function for `@nestjs/config`
- Reads from `process.env`: `MONGODB_URI`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `NODE_ENV`
- No defaults for secrets — app fails fast if missing

### Step 3: MongoDB + Mongoose Setup

**File: `src/users/schemas/user.schema.ts`**
- Define `UserDocument` Mongoose schema matching the shared `User` interface
- Fields: `phone` (unique, indexed), `name`, `age`, `gender` (enum), `language` (enum), `district`, `state`, `abha_id`, `asha_worker_phone`, `emergency_contact_phone`, `last_screening_at`, `consent_given_at`
- Timestamps: use `created_at` (set on create, not Mongoose auto-timestamps since field name differs)
- Indexes: `{ phone: 1 }` unique, `{ district: 1, state: 1 }` for regional queries

**File: `src/app.module.ts` (modify)**
- Add `ConfigModule.forRoot({ isGlobal: true, load: [configuration] })`
- Add `MongooseModule.forRootAsync({ useFactory: (config) => ({ uri: config.get('MONGODB_URI') }), inject: [ConfigService] })`
- Import `AuthModule`, `UsersModule`

### Step 4: Firebase Admin SDK Service

**File: `src/auth/firebase.service.ts`**
- Initialize Firebase Admin with credentials from ConfigService
- `verifyIdToken(idToken: string)` — calls `admin.auth().verifyIdToken(idToken)`, returns decoded token with `phone_number` and `uid`
- `sendOtp(phoneNumber: string)` — since Firebase client SDK handles OTP sending, this will use Firebase Admin to create/manage the verification flow or act as proxy. Returns confirmation.
- Handle errors: expired token, invalid token, revoked token

### Step 5: Auth Module

**File: `src/auth/auth.service.ts`**
- `sendOtp(phone)` — delegates to FirebaseService, returns confirmation
- `verifyOtpAndLogin(firebaseIdToken)`:
  1. Call `firebaseService.verifyIdToken(firebaseIdToken)`
  2. Extract `phone_number` from decoded token
  3. Find or create user in MongoDB (upsert by phone)
  4. Sign JWT with `{ sub: userId, phone }` via `@nestjs/jwt`
  5. Sign refresh token (longer expiry)
  6. Return `{ user, accessToken, refreshToken }`
- `refreshToken(refreshToken)`:
  1. Verify refresh token
  2. Find user
  3. Issue new access token
  4. Return `{ accessToken }`

**File: `src/auth/strategies/jwt.strategy.ts`**
- Passport JWT strategy extracting Bearer token from Authorization header
- Validates: token not expired, user still exists in DB
- Attaches user to `request.user`

**File: `src/auth/guards/jwt-auth.guard.ts`**
- Extends `AuthGuard('jwt')`
- Checks for `@Public()` decorator metadata — skips auth if present

**File: `src/auth/decorators/public.decorator.ts`**
- `@Public()` — sets metadata `isPublic: true`
- Used on `/auth/*` endpoints and `/health`

**File: `src/auth/decorators/current-user.decorator.ts`**
- `@CurrentUser()` — extracts `request.user` from execution context

**File: `src/auth/controller.ts`**
- `POST /auth/send-otp` — @Public(), body: `{ phone: "+91XXXXXXXXXX" }`, calls `authService.sendOtp()`
- `POST /auth/verify-otp` — @Public(), body: `{ firebaseIdToken: "..." }`, calls `authService.verifyOtpAndLogin()`
- `POST /auth/refresh` — @Public(), body: `{ refreshToken: "..." }`, calls `authService.refreshToken()`

**DTOs with class-validator:**
- `SendOtpDto`: `phone` — `@IsString()`, `@Matches(/^\+91\d{10}$/)` (Indian phone number)
- `VerifyOtpDto`: `firebaseIdToken` — `@IsString()`, `@IsNotEmpty()`
- `RefreshTokenDto`: `refreshToken` — `@IsString()`, `@IsNotEmpty()`

**File: `src/auth/auth.module.ts`**
- Imports: `JwtModule.registerAsync(...)`, `PassportModule`, `MongooseModule.forFeature([UserSchema])`, `UsersModule`
- Providers: `AuthService`, `FirebaseService`, `JwtStrategy`
- Controllers: `AuthController`
- Exports: `AuthService`, `FirebaseService`

### Step 6: Users Module

**File: `src/users/users.service.ts`**
- `findById(id: string)` — find user by `_id`
- `findByPhone(phone: string)` — find user by phone
- `findOrCreate(phone: string)` — upsert for auth flow, sets `consent_given_at` on create
- `updateProfile(id, dto: UpdateProfileDto)` — update name, age, gender, language, district, state
- `updateAshaWorker(id, dto)` — update `asha_worker_phone`
- `updateEmergencyContact(id, dto)` — update `emergency_contact_phone`

**File: `src/users/users.controller.ts`**
- `GET /users/me` — `@CurrentUser()` → return user profile
- `PUT /users/me` — `@CurrentUser()` + `@Body() dto` → update profile
- `PUT /users/me/asha-worker` — update ASHA worker phone
- `PUT /users/me/emergency-contact` — update emergency contact phone
- All endpoints return `ApiResponse<User>`

**DTOs with class-validator:**
- `UpdateProfileDto`: `name` (@IsString, @IsOptional), `age` (@IsInt, @Min(1), @Max(120), @IsOptional), `gender` (@IsIn(['male','female','other']), @IsOptional), `language` (@IsIn(['te','hi','ta','en']), @IsOptional), `district` (@IsString, @IsOptional), `state` (@IsString, @IsOptional)
- `UpdateAshaWorkerDto`: `asha_worker_phone` (@Matches Indian phone regex)
- `UpdateEmergencyContactDto`: `emergency_contact_phone` (@Matches Indian phone regex)

**File: `src/users/users.module.ts`**
- Imports: `MongooseModule.forFeature([UserSchema])`
- Providers: `UsersService`
- Controllers: `UsersController`
- Exports: `UsersService`

### Step 7: Global Exception Filter

**File: `src/common/filters/http-exception.filter.ts`**
- Catches all exceptions (HttpException and unknown)
- Returns consistent shape: `{ success: false, message: "...", error: "..." }`
- Maps NestJS validation errors to readable messages
- Logs unexpected errors, returns 500 with generic message (no stack leak)

**File: `src/common/interceptors/response.interceptor.ts`**
- Wraps successful controller returns in `{ success: true, data: T }` if not already wrapped
- Controllers can return raw data — interceptor normalizes

### Step 8: Wire Everything in app.module.ts

- Apply `JwtAuthGuard` as global guard (with `@Public()` bypass)
- Register global exception filter
- Register response interceptor
- Import ConfigModule, MongooseModule, AuthModule, UsersModule

### Step 9: Update Health Controller

**File: `src/health.controller.ts` (modify)**
- Add `@Public()` decorator
- Add MongoDB connection status check via Mongoose connection state
- Return: `{ success: true, data: { status: 'ok', uptime: N, db: 'connected' | 'disconnected' } }`

### Step 10: Tests

**Test files:**
- `test/auth.service.spec.ts` — mock FirebaseService + UsersService, test login flow, token refresh, error cases
- `test/users.service.spec.ts` — mock Mongoose model, test CRUD operations
- `test/auth.controller.spec.ts` — integration test with supertest, mock Firebase
- `test/users.controller.spec.ts` — integration test with supertest, mock auth
- `test/http-exception.filter.spec.ts` — test error response shape

**Key test scenarios:**
- Valid Firebase token → user created + JWT issued
- Invalid/expired Firebase token → 401
- Valid JWT → can access /users/me
- Expired JWT → 401
- Invalid phone format → 400 validation error
- Update profile with partial data → only provided fields change
- Health check → success with DB status
- Unknown exception → 500 with generic message, no stack trace

---

## Key Design Decisions

1. **Passport + @nestjs/jwt** over manual JWT: Industry standard, integrates with NestJS guards, well-tested
2. **Global JWT guard with @Public() bypass**: Secure by default — new endpoints are protected unless explicitly marked public
3. **Response interceptor**: Controllers return plain objects, interceptor wraps in `{ success: true, data }` — reduces boilerplate
4. **Upsert on verify-otp**: First login = registration. No separate signup flow. Rural users just enter phone + OTP and they're in.
5. **Refresh tokens**: Stored as signed JWTs with longer expiry (30d), not in DB. Stateless and simple for MVP.

## Files Modified (Existing)

| File | Change |
|------|--------|
| `apps/backend/package.json` | Add firebase-admin, @nestjs/config, @nestjs/jwt, @nestjs/passport, passport, passport-jwt, @types/passport-jwt |
| `apps/backend/src/app.module.ts` | Add ConfigModule, MongooseModule, AuthModule, UsersModule imports; global guard/filter |
| `apps/backend/src/main.ts` | Register global exception filter |
| `apps/backend/src/health.controller.ts` | Add @Public(), add DB status |

## Files Created (New)

| File | Purpose |
|------|---------|
| `src/config/configuration.ts` | Typed env config factory |
| `src/auth/auth.module.ts` | Auth module declaration |
| `src/auth/auth.controller.ts` | send-otp, verify-otp, refresh endpoints |
| `src/auth/auth.service.ts` | Auth business logic |
| `src/auth/firebase.service.ts` | Firebase Admin SDK wrapper |
| `src/auth/strategies/jwt.strategy.ts` | Passport JWT strategy |
| `src/auth/guards/jwt-auth.guard.ts` | Global JWT auth guard |
| `src/auth/decorators/current-user.decorator.ts` | @CurrentUser() param decorator |
| `src/auth/decorators/public.decorator.ts` | @Public() route decorator |
| `src/auth/dto/send-otp.dto.ts` | Send OTP request validation |
| `src/auth/dto/verify-otp.dto.ts` | Verify OTP request validation |
| `src/auth/dto/refresh-token.dto.ts` | Refresh token request validation |
| `src/users/users.module.ts` | Users module declaration |
| `src/users/users.controller.ts` | User profile CRUD endpoints |
| `src/users/users.service.ts` | User database operations |
| `src/users/schemas/user.schema.ts` | Mongoose User schema |
| `src/users/dto/update-profile.dto.ts` | Profile update validation |
| `src/users/dto/update-asha-worker.dto.ts` | ASHA worker update validation |
| `src/users/dto/update-emergency-contact.dto.ts` | Emergency contact update validation |
| `src/common/filters/http-exception.filter.ts` | Global exception filter |
| `src/common/interceptors/response.interceptor.ts` | Response wrapper interceptor |
| `test/auth.service.spec.ts` | Auth service unit tests |
| `test/users.service.spec.ts` | Users service unit tests |
| `test/auth.controller.spec.ts` | Auth endpoint integration tests |
| `test/users.controller.spec.ts` | Users endpoint integration tests |
| `test/http-exception.filter.spec.ts` | Exception filter tests |

## Verification

1. **TypeScript**: `cd apps/backend && npx tsc --noEmit` — zero errors
2. **Lint**: `cd apps/backend && npm run lint` — passes
3. **Unit tests**: `cd apps/backend && npm test -- --testPathPattern=auth.service` (repeat for each test file)
4. **Health check**: Start server → `curl http://localhost:3000/health` → `{ success: true, data: { status: 'ok', db: 'connected' } }`
5. **Auth flow** (with Firebase configured): POST /auth/send-otp → POST /auth/verify-otp → GET /users/me with JWT
6. **Validation**: POST /auth/send-otp with invalid phone → `{ success: false, message: "...", error: "Bad Request" }`
7. **Guard**: GET /users/me without token → `{ success: false, message: "Unauthorized", error: "Unauthorized" }`
