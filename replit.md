# SkillServ - Home Services Marketplace

A full-stack home services marketplace connecting customers with verified local service providers.

## Architecture

**Frontend**: React + TypeScript + Vite + Wouter (routing) + TanStack Query + Framer Motion
**Backend**: Express.js with TypeScript + Supabase (production PostgreSQL)
**Styling**: Tailwind CSS with custom SkillServ brand tokens (shadcn/ui components)

## Design System

SkillServ uses a distinctive bold, flat design with:
- **Brand orange**: `#FF6A00` (primary actions, accents)
- **Brand dark**: `#111827` (text, borders, shadows)
- **Cream background**: `#F6F7C4` (warm sections)
- **Sky background**: `#EAF7FF` (cool sections)
- **3D button/card style**: `border-2 border-[#111827] shadow-[0_4px_0_#111827]` with hover lift
- **Font**: Outfit (display) from Google Fonts

## Pages

- `/` - Landing page with hero, how-it-works, popular services, reviews, FAQs, CTA
- `/services` - Browse & search services with category/price/rating filters
- `/services/:id` - Service detail with booking form and reviews
- `/dashboard` - User dashboard with stats, bookings, and provider services
- `/providers/:id` - Provider profile with services and reviews

## Key Features

- **Role-based auth**: Customers and providers with separate dashboards
- **Email verification**: Gmail-based 6-digit code verification on signup
- **Service browsing**: Filter by category, price, search text, rating, city
- **Booking system**: Customers book services, providers accept/complete/cancel
- **Reviews**: Customers can review services after booking
- **Provider dashboard**: Service creation form, booking management
- **PKR currency**: All prices displayed in Pakistani Rupees (PKR)
- **Custom categories**: Providers can enter any category name when listing a service
- **Urdu/English toggle**: Language switcher with full translations and RTL support
- **Location-based search**: City filter dropdown (Pakistani cities), match score on cards
- **Smart Match Score**: Computed from rating + completion rate (0–100%), shown on service cards
- **Provider registration fee**: PKR 3,000 fee + ID document upload before activation
- **Admin approval system**: Pending providers queue in admin panel (approve/reject)
- **ID verification**: Actual image upload (CNIC + selfie) via multer file upload, stored in /uploads/, displayed as thumbnails with full-screen preview in admin panel
- **Job completion proof**: Provider must submit before/after photos before marking complete
- **Payment options**: Cash on Service (10% commission tracked), Bank Transfer (HBL details), Online (placeholder)
- **Commission tracking**: Admin view of all cash bookings with mark-paid functionality
- **Service listing approval**: New service listings start as "pending_approval", admin must approve before they appear in browse
- **ID verification gate**: Providers must upload ID document + selfie before creating service listings
- **Provider promotion**: Basic/Featured/Premium tiers (3/15/30 days), payment-gated — admin activates only after verifying payment
- **Top Performer badges**: Gold badge on providers with rating >= 4.8 and >= 10 completed jobs
- **Express Booking (Available Now)**: Providers can toggle "Available Now" status; green badge on cards; filter toggle on browse page
- **Enhanced Smart Match Score**: Computed from rating (40%) + completion rate (30%) + distance (15%) + response (15%); shown as percentage on cards
- **Service Packages**: Providers create named packages with price/description; visible on provider profile and dashboard
- **Availability Calendar**: Providers set working days (Mon-Sun), time range, and "Available Now" toggle in dashboard
- **Monthly Leaderboard**: Top 10 providers per city ranked by completed jobs + rating; gold/silver/bronze medals
- **Live Job Status Updates**: Providers update status (On the Way → Arrived → In Progress → Completed) on active bookings; customers see live status badge
- **Featured Listing System**: Admin can toggle "Featured" status on providers; featured providers appear at top of browse results with blue crown badge
- **Search ranking**: Featured → Promoted → Match Score → Rating priority order
- **Nearest person search**: Browser geolocation detects user position, haversine distance computed on server, "Nearest" sort option, distance badges (km) on service cards
  - Provider coordinates auto-assigned from city (with jitter for realism)
  - City coordinates for 10 Pakistani cities defined in `server/platform-data.ts`
  - API params: `userLat`, `userLng`, `sortBy=nearest` on `/api/services`
- **Live location tracking**: Real-time provider tracking on accepted/in-progress bookings
  - Provider clicks "Share Location" → GPS streams to server via POST every few seconds
  - Customer clicks "Track Provider" → opens fullscreen Leaflet map with live provider marker
  - Server-Sent Events (SSE) for real-time location updates (`/api/tracking/stream/:providerId`)
  - Distance (km) and ETA (minutes, at ~30 km/h avg speed) displayed above map
  - Components: `client/src/components/LiveTracker.tsx`, `client/src/components/LocationSharer.tsx`
  - Server module: `server/live-tracking.ts` — in-memory location store + SSE broadcasting

## Extended Storage Architecture

New data (provider metadata, job proofs, promotions) is managed by `server/platform-data.ts`:
- Attempts to use Supabase tables on startup (graceful in-memory fallback if tables don't exist)
- Migration SQL available at `GET /api/admin/run-migrations` or `supabase/migrations.sql`
- Run the migration SQL in Supabase SQL editor for persistent storage of extended features

## Supabase Schema Notes (important workarounds)

The Supabase DB schema differs from the app data model in several places:

1. **Categories**: No `category_id` UUID FK. Category stored as `"cat:<category>"` in the `services.tags` text array.
2. **Authentication**: No Supabase Auth. Users are stored in a custom `profiles` table. Password is stored as `"username:::password"` in `display_name`.
3. **Reviews**: Must reference a real `bookings.id` (FK constraint). When a user reviews without a direct booking, a placeholder "completed" booking is auto-created.
4. **Bookings table columns** (actual Supabase names, differ from shared schema):
   - `scheduled_start` (timestamp) instead of `scheduled_date` + `scheduled_time`
   - `price` instead of `total_price`
   - `currency` (extra field)
   - `metadata` (JSON) contains: `{ scheduledDate, scheduledTime, notes }`
5. **Service rating/reviewCount**: The `services` table has no `rating` or `review_count` columns. Ratings are computed live from `reviews` table on the service detail page.
6. **Review metadata**: Title field encodes: `"ss:<serviceId>|<customerName>|<helpfulCount>"`

## Seeded Accounts (password: "hashed")

| Email | Role | ID |
|-------|------|----|
| marcus@skillserv.com | provider | `11111111-0000-0000-0000-000000000001` |
| sarah@skillserv.com | provider | `11111111-0000-0000-0000-000000000002` |
| mike@skillserv.com | provider | `11111111-0000-0000-0000-000000000003` |
| lisa@skillserv.com | provider | `11111111-0000-0000-0000-000000000004` |
| alex@example.com | customer | `22222222-0000-0000-0000-000000000001` |

## Key Files

- `server/supabase-storage.ts` — All database operations with Supabase
- `server/supabase.ts` — Supabase client initialization
- `server/routes.ts` — API route definitions
- `server/index.ts` — Express server entry point (includes SIGHUP handler to prevent esbuild crashes)
- `client/src/components/AuthModal.tsx` — Login/register modal with differentiated errors
- `client/src/components/Navigation.tsx` — Top navigation with auth state
- `client/src/pages/Dashboard.tsx` — Customer/provider dashboard with service creation
- `client/src/components/dashboard/PackagesTab.tsx` — Lazy-loaded packages management tab
- `client/src/components/dashboard/AvailabilityTab.tsx` — Lazy-loaded availability settings tab
- `client/src/components/dashboard/LeaderboardTab.tsx` — Lazy-loaded monthly leaderboard tab
- `client/src/pages/ServiceDetail.tsx` — Service page with booking form and reviews
- `client/src/lib/auth.ts` — Authentication utilities
- `shared/schema.ts` — Database models and Zod schemas

## Server Stability Notes

- The Replit environment sends SIGHUP signals periodically which propagate to esbuild's child process, killing it. When esbuild dies, Vite's custom error logger in `server/vite.ts` calls `process.exit(1)`, crashing the server. Two defenses:
  1. Workflow uses `setsid npm run dev` to run in a new session, isolating from terminal signals
  2. `server/index.ts` overrides `process.exit(1)` to prevent Vite's error handler from killing the server (non-error exits still work normally)
- Dashboard tabs (Packages, Availability, Leaderboard) are extracted into separate lazy-loaded components to reduce Vite's initial module transform memory footprint.

## Environment Variables

- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (in Replit secrets)
- `SESSION_SECRET` — Session secret (in Replit secrets)
