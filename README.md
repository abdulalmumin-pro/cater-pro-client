# CaterPro Client

CaterPro is a catering marketplace web client where customers discover and book catering packages, managers manage their menus and event bookings, and admins oversee the platform's users, packages, bookings, and payments.

**Live URL:** [Add live deployment URL here](https://your-caterpro-deployment-url.example.com)

## Key Features

- Public marketing pages including Home, About, Contact (UI-only validated form), and a custom 404 page.
- Browse, filter, sort, and search catering packages with detailed menu, gallery, caterer, and review views.
- Email/password and Google authentication with role-based access for customers, managers, and admins.
- Customer workspace: overview, booking requests and details, package catalog, payment history, and profile.
- Manager workspace: overview, package creation/editing with image upload, booking requests, confirmed events, payments, and business profile.
- Admin workspace: overview, manager/customer/package/category management, bookings, and transactions.
- Payment initiation and verification flow with success, failure, and cancellation pages.
- AI assistant chat widget, dashboard charts, toast notifications, loading/error states, and responsive layouts for mobile, tablet, and desktop.
- Accessible UI primitives with visible focus states, hover feedback, and keyboard-scrollable data tables.

## Tech Stack

- [Next.js 16](https://nextjs.org/) (App Router, Turbopack, Cache Components, Partial Prefetching, React Compiler)
- [React 19](https://react.dev/) and TypeScript
- Tailwind CSS v4
- MongoDB with Better Auth
- Recharts, Motion, Lucide icons, Sonner toasts, and Radix UI primitives

## npm Packages Used

### Dependencies

- `next`, `react`, `react-dom` — application framework and UI runtime
- `better-auth`, `@better-auth/mongo-adapter` — authentication and MongoDB session adapter
- `mongodb` — database driver for Next.js server handlers
- `react-hook-form`, `@hookform/resolvers`, `zod` — form state and schema validation
- `motion` — animations
- `recharts` — dashboard charts
- `lucide-react` — icons
- `sonner` — toast notifications
- `@radix-ui/react-dialog`, `@radix-ui/react-slot` — accessible UI primitives
- `class-variance-authority`, `clsx`, `tailwind-merge` — styling utilities
- `react-markdown`, `remark-gfm` — chat assistant markdown rendering
- `tw-animate-css` — animation utilities

### Dev Dependencies

- `typescript`, `@types/node`, `@types/react`, `@types/react-dom` — TypeScript tooling
- `tailwindcss`, `@tailwindcss/turbopack` — Tailwind CSS v4 tooling
- `eslint`, `eslint-config-next` — linting
- `babel-plugin-react-compiler` — React Compiler support

## Environment Variables

Create a `.env.local` file in the project root and configure the following variable names:

- `MONGODB_URI` — MongoDB connection string used by the app API routes
- `MONGODB_DB` — MongoDB database name used by Better Auth
- `BETTER_AUTH_SECRET` — secret used by Better Auth
- `BETTER_AUTH_URL` — base URL of the Better Auth service
- `NEXT_PUBLIC_API_URL` — base URL of the sibling CaterPro Express API
- `GOOGLE_CLIENT_ID` — Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` — Google OAuth client secret
- `IMGBB_API_KEY` — ImgBB API key for package image uploads

## How to Run

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure `.env.local` with the environment variables listed above.

3. Start the sibling Express/Mongo API server in `../cater-pro-server` (defaults to `http://localhost:8000`) with the client URL set to `http://localhost:3000`.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

### Other Scripts

```bash
npm run lint      # ESLint
npm run build     # Production build
npm start         # Start production server
```

Type checking:

```bash
npx next typegen
npx tsc --noEmit
```
