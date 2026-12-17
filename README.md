# SarBondhu Backend

REST API backend for **SarBondhu – Fertilizer Database and Online Tracking System**, a university software development project focused on improving fertilizer distribution transparency in Bangladesh. Connects to the Android (Java) application.

## Tech Stack

- Node.js (ES Modules)
- Express.js
- MongoDB + Mongoose
- JWT authentication
- bcryptjs password hashing
- express-validator
- Multer + Cloudinary media uploads
- Helmet, CORS, Morgan, express-rate-limit
- dotenv

## Architecture

Strict layered flow:

```
Route → Middleware → Validator → Controller → Service → Model (MongoDB)
```

- **Routes** — endpoint paths only
- **Middleware** — auth, role authorization, validation result handling, Multer upload handling
- **Validators** — request body, params and query validation/sanitization
- **Controllers** — parse request, call service, return standard response; no business logic
- **Services** — business logic, transactions, Mongo operations
- **Models** — Mongoose schemas, indexes, constraints

## Project Structure

```
sarbondu_backend/
├── src/
│   ├── config/          # env, database, cloudinary
│   ├── controllers/     # HTTP handlers
│   ├── services/        # business logic
│   ├── validators/      # express-validator rules
│   ├── models/          # Mongoose schemas
│   ├── routes/          # admin/, dealer/, farmer/, auth, health
│   ├── middleware/      # auth, authorize, validate, upload, notFound, errorHandler
│   ├── utils/           # ApiError, ApiResponse, asyncHandler, jwt, pagination, geo, regex, transaction
│   ├── scripts/         # seedAdmin, seedData (mock), dev bootstrap
│   └── app.js
├── postman/
│   ├── SarBondhu.postman_collection.json
│   └── sample.png
├── server.js
├── .env.example
└── package.json
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

Copy `.env.example` to `.env` and fill in values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `NODE_ENV` | `development` / `production` |
| `PORT` | Server port (default `5000`) |
| `MONGO_URI` | MongoDB connection string (Atlas or local) |
| `JWT_SECRET` | Long random secret for signing JWT |
| `JWT_EXPIRES_IN` | Token expiry, e.g. `7d` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `CORS_ORIGIN` | `*` or comma-separated allowed origins |
| `ADMIN_NAME` | Seed admin display name |
| `ADMIN_PHONE` | Seed admin phone (login identifier) |
| `ADMIN_EMAIL` | Seed admin email (optional) |
| `ADMIN_PASSWORD` | Seed admin password (min 8 chars) |

### 3. Seed accounts and mock data

```bash
npm run seed:admin   # creates the initial admin account from ADMIN_* env values
npm run seed:mock    # optional: creates mock fertilizers, dealers, allocations, sales, recommendations
```

`seed:mock` wipes only its own previous mock records and is safe to re-run.

### 4. Run

```bash
npm run dev     # development with watcher; auto-starts local MongoDB if MONGO_URI points to localhost
npm start       # production server
```

Health check: `GET http://localhost:5000/api/v1/health`

## NPM Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start dev server (`node --watch`). Starts local MongoDB on port 27017 if `MONGO_URI` is localhost. |
| `npm start` | Start server without watch. |
| `npm run seed:admin` | Create admin account from `ADMIN_*` variables. |
| `npm run seed:mock` | Seed/refresh mock testing dataset. |
| `npm test` | Run API tests on an in-memory MongoDB (never touches `MONGO_URI`). |

## User Roles & Access

- **Admin** — created only by `npm run seed:admin`. No registration endpoint. Logs in via `/auth/login`.
  - Manage fertilizers, central stock, dealer accounts, allocations
  - View reports, analytics, stock movement history
  - Upload/replace/delete fertilizer images
- **Dealer** — accounts are created **only by admin** via `POST /admin/dealers`. No self-registration. Logs in via `/auth/login`.
  - View/update own profile, upload profile picture and verification documents
  - View own allocated stock
  - Record sales (transactional stock deduction)
  - View own sales history
  - Cannot increase or edit stock
- **Farmer** — no registration or login required. Farmer browsing endpoints are **public** (no token).

All protected endpoints reject role spoofing: role is read from the database, never trusted from the client.

## API Response Format

Success:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "phone", "message": "Phone number must be 10-15 digits" }]
}
```

## API Endpoints

Base URL: `/api/v1`

### Health & Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | API status and DB connection state |
| POST | `/auth/login` | Public | Login with `phone` or `email` + `password`; returns JWT |
| GET | `/auth/me` | Any authenticated user | Current user (+ dealer profile for dealers) |
| PATCH | `/auth/password` | Any authenticated user | Change own password `{ currentPassword, newPassword }` (8-72 chars) |

### Admin — Fertilizers

All require `Authorization: Bearer <adminToken>`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/fertilizers` | List with `search`, `type`, `isActive`, `page`, `limit` |
| POST | `/admin/fertilizers` | Create fertilizer; initial stock creates a `central_add` movement |
| GET | `/admin/fertilizers/:id` | Fertilizer detail |
| PATCH | `/admin/fertilizers/:id` | Update master fields (`centralStock` changes are ignored here) |
| DELETE | `/admin/fertilizers/:id` | Soft deactivate (`isActive: false`) |
| POST | `/admin/fertilizers/:id/central-stock` | Adjust central stock with `{ quantity, action: "add" \| "remove", note? }` |
| POST | `/admin/fertilizers/:id/image` | Multipart upload field `image` (JPEG/PNG/WEBP, max 5 MB); replaces old image |
| DELETE | `/admin/fertilizers/:id/image` | Delete image from MongoDB and Cloudinary |

### Admin — Dealers

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/dealers` | List with `approvalStatus`, `search`, `page`, `limit` |
| POST | `/admin/dealers` | Create dealer account + profile (default `approved`) |
| GET | `/admin/dealers/:id` | Dealer detail incl. verified documents |
| PATCH | `/admin/dealers/:id` | Update dealer profile fields / `isActive`; owner `name` and login `phone` too |
| PATCH | `/admin/dealers/:id/approval` | `{ approvalStatus: "approved" \| "rejected", rejectionReason? }` |
| PATCH | `/admin/dealers/:id/password` | Reset dealer password `{ newPassword }` |
| GET | `/admin/dealers/:id/stock` | Dealer stock, one row per active fertilizer (`quantity`, `sellingPrice`, `hasStock`) |
| PUT | `/admin/dealers/:id/stock/:fertilizerId` | Set dealer stock directly `{ quantity, sellingPrice? }` (logs a `dealer_adjust` movement) |
| POST | `/admin/dealers/:id/stock/:fertilizerId/adjust` | Add or remove stock `{ delta }`; never below zero |

### Admin — Allocations & Stock

| Method | Endpoint | Description |
|---|---|---|
| POST | `/admin/allocations` | Allocate stock `{ dealerId, fertilizerId, quantity, note? }`; transactional |
| GET | `/admin/allocations` | Allocation history with filters and pagination |
| GET | `/admin/stock-movements` | Stock audit trail; filters: `scope`, `type`, `dealerId`, `fertilizerId`, `from`, `to`, `page`, `limit` |

### Admin — Activity

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/activity` | Recent admin/dealer actions (`action` code, `targetName`, `createdAt`); `limit` (default 20) |

### Admin — Reports

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/reports/dashboard` | Counts (incl. `activeDealers`), stock totals, sales totals/average value, `lowStock` (dealer rows under 100); optional `from`, `to` |
| GET | `/admin/reports/sales` | Summary, by fertilizer, by dealer, daily trend; filters `from`, `to`, `dealerId`, `fertilizerId` |
| GET | `/admin/reports/stock` | Central and dealer stock report; filters `dealerId`, `fertilizerId` |
| GET | `/admin/reports/dealers` | Dealer sales/stock activity report; filters `from`, `to`, `dealerId`, `approvalStatus` |

### Dealer

All require `Authorization: Bearer <dealerToken>`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dealer/profile` | Own profile + approval status |
| PATCH | `/dealer/profile` | Update `shopName`, `shopAddress`, `contactPhone`, `location` |
| POST | `/dealer/profile/picture` | Multipart field `profilePicture`; replaces old picture |
| DELETE | `/dealer/profile/picture` | Delete profile picture |
| POST | `/dealer/profile/documents` | Multipart field `documents` (up to 5 files) |
| DELETE | `/dealer/profile/documents` | JSON body `{ publicId }` |
| GET | `/dealer/stock` | Own stock only; supports `fertilizerId`, `page`, `limit` |
| POST | `/dealer/sales` | Record sale `{ fertilizerId, quantity, unitPrice?, buyerName?, buyerPhone?, soldAt? }` |
| GET | `/dealer/sales` | Own sales history; filters `fertilizerId`, `from`, `to`, `page`, `limit` |
| POST | `/dealer/invoices` | Multi-item sale `{ buyerName?, buyerPhone?, items: [{ fertilizerId, quantity }] }`; all-or-nothing, invoice number `SB-0001`..., price = dealer selling price or fertilizer price |
| GET | `/dealer/invoices` | Own sales grouped by invoice, newest first; `page`, `limit` |
| GET | `/dealer/dashboard` | Today / this month invoice count and revenue (Asia/Dhaka), own stock, 5 recent invoices |

No dealer endpoint exists to modify stock.

### Farmer (Public — no token)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/farmer/fertilizers` | Active fertilizers with `dealerCount`; filters `search`, `type`, `minPrice`, `maxPrice`, `page`, `limit` |
| GET | `/farmer/fertilizers/:id` | Active fertilizer detail |
| GET | `/farmer/fertilizers/:id/dealers` | Dealer-wise availability, `sellingPrice`, district/upazila; optional `lat`, `lng`, `radius` |
| GET | `/farmer/dealers/nearby` | Approved nearby dealers with stock; requires `lat`, `lng`; optional `radius` (km, default 10) |
| GET | `/farmer/recommendations` | Active crop recommendations; filters `crop`, `season`, `soilType` |

## Optional fields for the Android app

- Fertilizer: `category`, `npkRatio`, `usage`, `recommendedCrops` (Bangla text shown to farmers).
- Dealer: `district`, `upazila`.
- Dealer stock: `sellingPrice` (falls back to fertilizer `pricePerUnit`).
- Sale: `invoiceNo` (shared by all lines of one invoice).

Inactive dealer accounts are hidden from farmer endpoints.

## Business Rules Enforced

1. Only admins manage fertilizer master records and central stock.
2. Only admins create dealer accounts and allocate stock to approved dealers.
3. Dealers cannot increase or modify their stock.
4. Every sale decrements dealer stock transactionally and never allows negative stock.
5. Stock allocation and sales run in MongoDB transactions where supported (with fallback on standalone MongoDB).
6. Every stock change records a `StockMovement` entry (central and dealer scopes).
7. Only approved dealers can record sales.
8. Passwords are hashed with bcryptjs; password hashes never appear in API responses.
9. Cloudinary credentials stay server-side; media replaces delete old Cloudinary assets.
10. Farmer APIs are public; admin/dealer routes require JWT authentication and role authorization.

## Media Uploads

- Handled with Multer memory storage and uploaded through reusable Cloudinary service.
- Allowed types: JPEG, PNG, WEBP.
- Max file size: 5 MB per file; max 5 verification documents per upload.
- Stored in MongoDB as `{ publicId, secureUrl }`.
- Uploading a new image deletes the previous Cloudinary asset after the DB update.
- Cloudinary folders: `sarbondu/fertilizers/...`, `sarbondu/dealers/...`.

## Mock Testing Data

After `npm run seed:mock`:

- 4 fertilizers (`Mock Urea`, `Mock TSP`, `Mock MOP`, `Mock DAP`)
- 3 approved dealers:
  - `01810000001` — Mirpur, Dhaka
  - `01810000002` — Tongi, Gazipur
  - `01810000003` — Narayanganj
  - Password for all: `Dealer@123`
- 9 allocations, 9 sales, stock movements, and 4 crop recommendations (Rice, Wheat, Maize, Potato)

## Postman Testing

Import `postman/SarBondhu.postman_collection.json` into Postman and run folders in order.

- Collection variables include `baseUrl`, admin credentials, and tokens/IDs populated by test scripts.
- Farmer requests require no token.
- Media upload requests use `postman/sample.png`; adjust the file path if the project moves.
