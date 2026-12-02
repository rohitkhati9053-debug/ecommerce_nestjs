# PlainShop Ecommerce Platform

A compact full-stack ecommerce application built with NestJS, MongoDB, Next.js App Router, and Tailwind CSS. It includes rotating cookie sessions, role-based admin controls, a searchable catalog, a server-side cart, transactional COD checkout, order tracking, and a local wishlist.

## Project tree

```text
ecom/
├── backend/
│   ├── src/
│   │   ├── auth/          # JWT cookie auth, refresh rotation, guards
│   │   ├── cart/          # Per-user cart and stock validation
│   │   ├── categories/    # Public listing and admin CRUD
│   │   ├── common/        # Decorators, guards, filters, auth types
│   │   ├── config/        # Environment validation
│   │   ├── database/      # Seed command
│   │   ├── orders/        # Transactional checkout and order management
│   │   ├── products/      # Search, filters, sorting and admin CRUD
│   │   ├── users/         # User persistence
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/           # App Router pages
│   │   ├── components/    # Reusable UI and commerce components
│   │   ├── lib/           # API client and formatting helpers
│   │   ├── store/         # Zustand auth/cart state
│   │   ├── types/         # Shared frontend models
│   │   └── middleware.ts  # Protected route checks
│   ├── .env.example
│   └── package.json
├── package.json           # npm workspaces
└── README.md
```

## Main dependencies

- Backend: NestJS, Mongoose, Passport JWT, bcrypt, class-validator, class-transformer, Helmet, Throttler, Swagger.
- Frontend: Next.js, React, Tailwind CSS, Zustand, React Hook Form, Zod, Lucide React.
- Tooling: TypeScript strict mode, ESLint, Prettier, npm workspaces, concurrently.

## Setup

Requirements: Node.js 20+ and npm 10+. Checkout uses MongoDB transactions, so use MongoDB Atlas or the included Docker-based local replica set.

```bash
npm install
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env.local
docker compose up -d
npm run seed -w backend
npm run dev
```

When using the included `compose.yaml`, wait until `docker compose ps` reports MongoDB as healthy before running the seed command. Docker Desktop must be running on Windows.

The storefront runs at `http://localhost:3000`, the API at `http://localhost:4000`, and Swagger at `http://localhost:4000/api/docs`.

For production, use strong independent JWT secrets, set `NODE_ENV=production`, configure the exact HTTPS frontend origin, and use an HTTPS API so secure cookies can be sent.

## API endpoints

All request bodies are JSON. Authentication is provided by `access_token` and `refresh_token` httpOnly cookies.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/signup` | Public | Create an account and session |
| POST | `/auth/login` | Public | Start a session |
| POST | `/auth/refresh` | Refresh cookie | Rotate session tokens |
| POST | `/auth/logout` | Public | Invalidate session and clear cookies |
| GET | `/auth/me` | User | Current session identity |
| GET | `/categories` | Public | List categories |
| POST | `/categories` | Admin | Create a category |
| PATCH | `/categories/:id` | Admin | Update a category |
| DELETE | `/categories/:id` | Admin | Delete a category |
| GET | `/products` | Public | Search, filter, sort, and paginate products |
| GET | `/products/:slug` | Public | Get a product by slug |
| POST | `/products` | Admin | Create a product |
| PATCH | `/products/:id` | Admin | Update a product |
| DELETE | `/products/:id` | Admin | Soft-delete a product |
| GET | `/cart` | User | Read the current cart and totals |
| POST | `/cart/items` | User | Add or increase a cart item |
| PATCH | `/cart/items/:productId` | User | Set a cart quantity |
| DELETE | `/cart/items/:productId` | User | Remove a cart item |
| DELETE | `/cart` | User | Clear the cart |
| POST | `/orders` | User | Place a COD order from the cart |
| GET | `/orders` | User | List own orders |
| GET | `/orders/:id` | Owner/Admin | Get one order |
| GET | `/orders/admin/all` | Admin | List all orders |
| PATCH | `/orders/:id/status` | Admin | Change order status |

### Product query parameters

`search`, `category` (ID or slug), `minPrice`, `maxPrice`, `sort` (`price_asc`, `price_desc`, `newest`, `rating`), `page`, and `limit` (maximum 50).

## Verification checklist

1. Run the seed command and log in as the seeded admin from `backend/.env`.
2. Sign up a user; confirm cookies are httpOnly and `/auth/me` returns the user.
3. Refresh the session, then verify the previous refresh token no longer works.
4. Search for a product, apply category and price filters, change sorting, and reload the copied URL.
5. Add an in-stock product, change quantity, remove it, and verify totals and navbar count.
6. Place a COD order against Atlas or a replica set; confirm the cart clears and stock decreases.
7. Confirm a normal user cannot call admin endpoints and cannot read another user's order.
8. Use the admin page to add/update/remove a product and advance an order status.

