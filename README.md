# ShopNest

ShopNest is a student e-commerce platform built with NestJS, PostgreSQL,
TypeORM, React, TypeScript, Vite, and Tailwind CSS.

## Project layout

- `src/`: NestJS API and database modules
- `frontend/`: React customer storefront and `/admin` application routes
- `src/migrations/`: TypeORM migrations; existing migrations are preserved
- `.env.example`: required backend environment variables

Docker files are intentionally unchanged.

## Setup

1. Copy `.env.example` to `.env`.
2. Replace every placeholder secret and database value.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the API:

   ```bash
   npm run start:dev
   ```

5. Start the React development server in another terminal:

   ```bash
   npm run frontend:dev
   ```

The Vite server runs on `http://localhost:5173` and proxies `/api` requests
to the NestJS server on port `3000`.

## Validation

```bash
npm run build
npm run build:frontend
npm run lint
```

The backend requires database, JWT, and Cloudinary values at startup. Secrets
must remain in local `.env` files and must not be committed or exposed to the
React application.

## How the application works

The NestJS API starts from `src/main.ts` with the global `/api` prefix. It
loads the feature modules from `src/app.module.ts`, stores data in PostgreSQL
through TypeORM, and serves the React frontend from `frontend/`. The frontend
uses `/api` requests (or `VITE_API_URL`) and stores the JWT returned by login
in the browser.

### User authentication and CRUD

User registration and authentication are implemented in
`src/users/users.controller.ts` and `src/users/users.service.ts`.

| Operation | Method and path | Access |
| --- | --- | --- |
| Register | `POST /api/users/register` | Public |
| Login | `POST /api/users/login` | Public |
| Current user | `GET /api/users/me` | Any logged-in user |
| List users | `GET /api/users` | Admin |
| Read one user | `GET /api/users/:id` | Admin |
| Update user | `PATCH /api/users/:id` | Admin |
| Delete user | `DELETE /api/users/:id` | Admin |

Send JSON for registration, login, and updates. After login, send the returned
token as `Authorization: Bearer <token>`. Passwords are hashed with bcrypt
before they are stored.

Registration requires a valid email, an 8-character minimum password, and a
10-digit Nepal phone number beginning with `9` (for example,
`9812345678`). The frontend validates these fields with Yup and the API
validates them again.

### Admin CRUD

Admin dashboard CRUD is exposed by
`src/admin/admin.controller.ts` and `src/admin/admin.service.ts`:

- Products: `GET/POST /api/admin/products`,
  `PATCH/DELETE /api/admin/products/:id`
- Categories: `GET/POST /api/admin/categories`,
  `PATCH/DELETE /api/admin/categories/:id`
- Orders: `GET /api/admin/orders` and
  `PATCH /api/admin/orders/:id/status`
- Users: `GET /api/admin/users`

All admin routes require a valid JWT whose database user has role `admin`.

The product form requires a name, price, description, brand, and at least one
variant with color, size, and stock. It accepts up to 10 PNG, JPEG, or GIF
images (5 MB maximum per image), uploads them through `/api/upload/multiple`,
and saves the returned Cloudinary URLs in the product's `imageIds` field.
Editing preserves existing images and appends any newly selected images.

### Login credentials

There are no hardcoded default admin or customer login credentials in the
application, and the migrations do not seed an admin user. Use the registration
form or `POST /api/users/register` to create a customer account, then log in
with the email and password you chose.

Registration intentionally creates a standard `user` account. To create the
first local administrator, register an account and promote that account in the
database as an operator:

```sql
UPDATE "user" SET "role" = 'admin' WHERE "email" = 'shopnestadmin@gmail.com';
```

The database connection values are configured in `.env` (or Docker Compose);
they are database credentials, not application login credentials. Keep all
environment files and secrets private.

The `admin` role is stored in PostgreSQL, so it remains set when the API or
frontend is restarted. You only need to promote the account again if the
database is deleted, recreated, or reset.

Until working Khalti checkout and verification credentials are configured,
choosing Khalti creates an order with `pending` status and opens the public
Khalti website. This redirect does not collect or verify payment. Use cash on
delivery or configure the Khalti integration before treating orders as paid.
