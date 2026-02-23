# SkillServ - Home Services Marketplace

A full-stack home services marketplace connecting customers with verified local service providers.

## Architecture

**Frontend**: React + TypeScript + Vite + Wouter (routing) + TanStack Query + Framer Motion
**Backend**: Express.js with TypeScript + in-memory storage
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

- Auth system (login/signup) with role selection (customer/provider)
- Service browsing with multi-filter search
- Booking system (create + status management for providers)
- Review & rating system
- Provider profiles
- Dashboard with booking stats
- Seed data with 4 providers, 8 services, 6 bookings, 6 reviews

## API Routes

```
POST /api/auth/register   - Register user
POST /api/auth/login      - Login
GET  /api/users/:id       - Get user profile
GET  /api/services        - List services (with filters)
GET  /api/services/:id    - Get service detail
GET  /api/providers/:id/services - Provider's services
POST /api/services        - Create service
PATCH /api/services/:id   - Update service
DELETE /api/services/:id  - Delete service
GET  /api/bookings        - List bookings (by userId + role)
POST /api/bookings        - Create booking
PATCH /api/bookings/:id/status - Update booking status
GET  /api/reviews/service/:id  - Service reviews
GET  /api/reviews/provider/:id - Provider reviews
POST /api/reviews         - Create review
GET  /api/dashboard/stats - Dashboard statistics
```

## User Preferences

- Prefer bold, flat design with orange brand colors
- Use framer-motion for animations
- 3D shadow button/card effects
- Outfit font for headings
