# Alaa Eldien Dashboard

A responsive admin dashboard built with React, Vite, Tailwind CSS, and daisyUI. Uses the Alaa Eldien logo in `public/alaa-logo.png`.

Run locally:

```sh
npm install
npm run dev
```

Pages live in `src/pages`. Shared UI lives in `src/components` and API adapters live in `src/api`.

Navigation uses hash URLs (for example, `/#/users`) and supports refreshing and browser back/forward navigation without server routing configuration.

Home shows API-backed user, service, and product counts, pending company reviews, and the first page of admin orders and appointments. The order chart counts the orders shown on Home. Orders, appointments, and occurrences open in their admin-wide directories with server-side filters and pagination. Use the scope selector for actions on the signed-in account's bookings or orders.

The Users page uses the dashboard's admin session and shows the signed-in account under My account. Its Companies tab lists companies with backend search, status filters, and pagination. Admins can review a company's details and submit an approval or rejection with an optional note.

The dashboard signs in against `https://alaaeldin.runasp.net` by default. It stores the admin access token in browser local storage for that backend and revalidates the account on refresh. Login calls `POST /api/v1/authentication/login` with `remeberMe` enabled, using the Swagger spelling. Account validation calls `GET /api/v1/users/me`. Login expects a JWT string or an object with `accessToken` or `token`. Enable `VITE_API_USE_COOKIES` for session renewal when the backend supplies a refresh cookie and supports credentialed CORS.

The All users tab uses `GET /api/v1/admin/users` with server-side search, role, deletion, and ban filters. Account type is independent of role. Records without an account type are labeled Unclassified. Deletion requires an admin delete-by-ID endpoint. `DELETE /api/v1/users/me` belongs to the signed-in account.

To override the admin users route or enable deletion in an environment that provides it, copy `.env.example` to `.env.local` and set `VITE_USERS_LIST_PATH` or `VITE_USER_DELETE_PATH`. The delete path must be an admin endpoint containing `{id}`. Restart Vite after changing environment variables. The directory adapter accepts an array, or `{ items: [], totalCount }`, directly or inside an `isSuccess`/`data` envelope.

If the backend uses different account fields, update `normalizeUser` in `src/api/users.js`. It accepts `accountType` or `userType` values `Individual`/`Company`, or an explicit `isCompany` boolean; it does not infer account type from a role.

Use `npm run build` for a production build, `npm run lint` for code checks, and `npm test` for mocked API contract/error tests. Tests never delete real accounts.
