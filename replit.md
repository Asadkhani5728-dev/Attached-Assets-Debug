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
- **Service browsing**: Filter by category, price, search text, rating
- **Booking system**: Customers book services, providers accept/complete/cancel
- **Reviews**: Customers can review services after booking
- **Provider dashboard**: Service creation form, booking management
- **Post-booking redirect**: After booking, customers are sent to dashboard
- **PKR currency**: All prices displayed in Pakistani Rupees (PKR)
- **Custom categories**: Providers can enter any category name when listing a service
- **Urdu/English toggle**: Language switcher in the navigation bar with full translations
  - `client/src/lib/i18n.ts` — Translation strings for EN and UR
  - `client/src/lib/language.tsx` — LanguageProvider context and `formatPKR()` utility
  - Language choice persisted in localStorage, RTL layout applied when Urdu selected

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
- `client/src/components/AuthModal.tsx` — Login/register modal with differentiated errors
- `client/src/components/Navigation.tsx` — Top navigation with auth state
- `client/src/pages/Dashboard.tsx` — Customer/provider dashboard with service creation
- `client/src/pages/ServiceDetail.tsx` — Service page with booking form and reviews
- `client/src/lib/auth.ts` — Authentication utilities
- `shared/schema.ts` — Database models and Zod schemas

## Environment Variables

- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (in Replit secrets)
- `SESSION_SECRET` — Session secret (in Replit secrets)
