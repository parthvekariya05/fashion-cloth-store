# Fashion Cloth Store: frontend (store + admin panel)

React 19 + Vite + Tailwind CSS 4 + Motion (animations) + TanStack Query + React Router.
It talks to the Express backend in the `Backend` folder.

## Run it (Windows cmd)

1. Start the backend first (in the `Backend` folder): `npm run dev`
2. In this folder:

```
npm install
npm run dev
```

3. Open http://localhost:5173

While developing, Vite forwards every `/api` request to http://localhost:5000, so login cookies work without any CORS setup.

## Logins from the seed data

| Who | Email | Password |
|---|---|---|
| Admin | admin@fashionstore.com | Admin@12345 |
| Customer | customer1@example.com | Customer@123 |

## What is inside

**The store (everyone)**: home, shop with filters and sorting, product page, cart (drawer and page), checkout,
practice payment page, order success page, help and returns, login, register, forgot and reset password, AI stylist chat.

**My account (logged-in customers)**: orders with a progress timeline and cancel, saved addresses, profile.

**Admin panel (admins only, at /admin)**
- Dashboard: revenue, orders, average order value, customers, products, orders that need action, orders by status, low stock, recent orders
- Orders: filter by status, search by number, pack, ship (with tracking reference), deliver, cancel with a reason, mark COD payment received
- Products: search and filter, create, edit, archive and restore, pictures (upload or link), tags, live price preview, publish as draft or active
- Sizes and colors of a product: add, edit, switch off, change stock with a reason
- Stock: low-stock list, full stock history, recalculate totals
- Brands and categories: add, edit, hide or show
- Audit log: every admin change, with before and after

Picture upload needs Cloudinary set up in the backend `.env`. Without it you can still add pictures by pasting a link.

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | makes the production build in `dist` |
| `npm run preview` | serves the production build locally |
| `npm run lint` | checks the code |
| `npm test` | runs the 120 automated tests (the backend is not needed; a fake API is used) |

## Deploying (Vercel)

Set the environment variable `VITE_API_URL` to your backend address, for example `https://my-api.onrender.com/api`.
On the backend set `CLIENT_URL` to your Vercel address and `NODE_ENV=production`.

## Folders

- `src/pages`: one file per screen (`account/`, `auth/` and `admin/` have their own folders)
- `src/components`: `ui` (buttons, inputs, overlay), `layout`, `shop`, `product`, `cart`, `account`, `assistant`, `admin`
- `src/api`: every call to the backend
- `src/context`: logged-in user, cart, and open/closed state of the cart drawer and AI stylist
- `src/lib`: helpers (price format, filters, form rules, colours of the printed swatches)
- `test`: automated tests

## Design

Colours come from Indian natural dyes: indigo (`dye`), madder red (`madder`) and turmeric yellow (`turmeric`), plus leaf green.
They are defined once in `src/index.css`, together with the printed-textile patterns. Animations use the `motion` library and
switch off automatically for people who turned on "reduce motion" in their system.
