# Promosyon Platformu

## Overview

A Turkish promotional affiliate platform with a dual-interface architecture: a public-facing promotional site displaying company cards and offers, and a comprehensive admin panel for content management. The platform includes a ticket application system where users can submit tickets based on their investments with specific companies, with automatic ticket count calculations. Features include a point-based rewards marketplace where users earn points through stream verification and can redeem them for admin-configured prizes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React 18+ with TypeScript
- Vite as build tool and dev server
- Wouter for client-side routing
- TanStack Query (React Query) for server state management
- shadcn/ui component library built on Radix UI primitives
- Tailwind CSS for styling with custom design system

**Design System:**
- Hybrid approach: Card-based reference design for public site (inspired by ozi15.com), Material Design for admin panel
- Typography: Inter/Poppins primary, Montserrat for promotional headings
- Spacing system: Tailwind units (2, 4, 6, 8, 12, 16) for consistent rhythm
- Color system: CSS custom properties with HSL values for light/dark mode support
- Turkish market aesthetic: Bold, direct, conversion-focused promotional design

**Component Organization:**
- `/client/src/components/ui/` - Reusable shadcn/ui primitives
- `/client/src/components/public/` - Public site components (Header, BannerSlider, PromotionalCard with neon styling)
- `/client/src/components/admin/` - Admin panel components (AdminSidebar with rewards management)
- `/client/src/pages/` - Route-level page components (Market, Profile, admin pages)

**Recent Design Updates (October 2025):**
- Enhanced promotional cards with neon borders (4px primary/30 opacity) and hover glow effects
- Removed "Hemen Başla" CTA buttons - entire card is now clickable
- Added animated marquee banners: text marquee at top and scrolling companies banner
- Integrated dynamic social media footer links managed from admin panel
- Updated logo to custom branding image
- Rebranded from "Bahis" to "Promosyon" throughout the platform
- Larger logo containers (h-24) with enhanced drop shadows for better visibility
- **Analytics System (October 24, 2025):**
  - Custom date range picker with dual calendar inputs (start/end dates)
  - Comprehensive date validation: start date cannot exceed end date
  - Turkish locale formatting with date-fns
  - Frontend constraints: start calendar blocks dates after end; end calendar blocks dates before start
  - Backend validation: rejects invalid date formats and inverted ranges with HTTP 400
- **Streaming Verification & Ticket System Updates (October 25, 2025):**
  - Daily streaming verification limit: users earn points once per day per unique stream URL (same URL on same day won't give points, different URL or different day allows points)
  - Ticket companies separated from marquee companies: dedicated ticketCompanies table for independent management
  - User tracking: lastVerifiedStreamUrl and lastStreamVerificationDate fields added to prevent duplicate daily points

**State Management:**
- TanStack Query for API data fetching, caching, and synchronization
- Query key pattern: `['/api/endpoint']` for automatic cache management
- Optimistic updates disabled (staleTime: Infinity) to prevent unnecessary refetches
- Custom query client with 401 handling options

### Backend Architecture

**Technology Stack:**
- Express.js REST API
- TypeScript with ES modules
- Drizzle ORM for database operations
- Neon serverless PostgreSQL
- Replit Auth (OpenID Connect) for authentication

**API Design:**
- RESTful endpoints organized in `/server/routes.ts`
- Middleware-based authentication with `isAuthenticated` and `isAdmin` guards
- Role-based access control: super_admin, editor, viewer
- Session management via connect-pg-simple with PostgreSQL storage

**Storage Layer:**
- Abstract storage interface (`IStorage`) in `/server/storage.ts`
- Repository pattern for all database operations
- Separation of concerns: storage logic isolated from route handlers
- Automatic click tracking for promotional cards

**Authentication Flow:**
- Replit OpenID Connect integration
- Session-based authentication with secure cookies
- User profile storage with role assignments
- Automatic user upsert on successful authentication

### Database Schema

**Core Tables:**

1. **users** - Replit auth user storage with role-based permissions, points system, stream verification tracking
2. **cards** - Promotional cards with titles, logos, links, backgrounds, visibility rules, and sort order
3. **companies** - Marquee/banner companies with logos, links, and active/inactive status (for logo scrolling)
4. **ticketCompanies** - Dedicated ticket system companies with logos, links, and status (separate from marquee companies)
5. **rewards** - Marketplace rewards with title, description, image, points cost, stock, and active status
6. **userRewards** - User reward purchase history with claimed/delivered/pending status
7. **banners** - Homepage banner slider images with titles, descriptions, CTAs, and sort order
8. **ticketApplications** - User ticket submissions linked to ticketCompanies with username, investment amount, ticket count, and approval status
9. **ticketSettings** - Global ticket calculation rules (minimum investment, tickets per amount)
10. **siteSettings** - Key-value configuration storage for site-wide settings
11. **media** - File upload tracking (future use)
12. **sessions** - Express session storage for authentication

**Key Features:**
- Time-based visibility controls (visibleFrom/visibleTo) on cards
- Click tracking on promotional cards
- Flexible sort ordering across cards, companies, and banners
- Status fields (published/draft/inactive) for content management
- Automatic timestamps (createdAt/updatedAt) on most tables

### Routing Structure

**Public Routes:**
- `/` - Homepage with promotional cards and banner slider
- `/bilet-sistemi` - Ticket application submission form
- `/market` - Points-based rewards marketplace
- `/profil` - User profile and stream URL management

**Admin Routes (Protected):**
- `/admin` - Dashboard with statistics and quick actions
- `/admin/cards` - Card management interface (CRUD for promotional cards)
- `/admin/banners` - Banner management interface (CRUD for homepage slider)
- `/admin/companies` - Company management interface (CRUD for marquee companies)
- `/admin/ticket-companies` - Ticket company management interface (CRUD for ticket system companies)
- `/admin/tickets` - Ticket application approval/rejection
- `/admin/rewards` - Marketplace rewards management (CRUD for rewards)
- `/admin/settings` - Ticket settings configuration (pricing rules)
- `/admin/social-media` - Social media links management (footer links)
- `/admin/analytics` - Traffic analytics with custom date range filtering (day, week, month, custom, all-time)

**API Routes:**
- `GET/POST /api/cards` - Public card listing and admin card creation
- `POST /api/cards/:id/click` - Click tracking
- `GET/POST /api/companies` - Company listing and creation
- `GET/POST /api/banners` - Banner listing and creation
- `GET/POST /api/ticket-applications` - Ticket submission and listing
- `GET/PUT /api/ticket-settings` - Ticket calculation rules
- `GET /api/rewards/active` - Active rewards for marketplace
- `POST /api/user-rewards/purchase` - Purchase reward with points
- `GET /api/user-rewards` - User's purchased rewards
- `POST /api/user/update-stream` - Update user stream URL and earn points
- `GET /api/auth/user` - Current user profile

## External Dependencies

**UI Component Library:**
- shadcn/ui - Unstyled, accessible component primitives
- Radix UI - Headless UI component library (20+ components)
- Lucide React - Icon system

**State & Data Fetching:**
- TanStack Query v5 - Async state management with caching
- React Hook Form - Form state management
- Zod - Schema validation (via drizzle-zod)

**Database & ORM:**
- Neon serverless PostgreSQL - Cloud-native Postgres
- Drizzle ORM - TypeScript-first ORM with schema inference
- drizzle-kit - Database migrations and schema management
- drizzle-zod - Automatic Zod schema generation from Drizzle tables

**Authentication:**
- Replit Auth - OpenID Connect provider
- openid-client - OIDC client implementation
- Passport.js - Authentication middleware
- express-session - Session management
- connect-pg-simple - PostgreSQL session store

**Styling:**
- Tailwind CSS - Utility-first CSS framework
- PostCSS - CSS processing
- Autoprefixer - Vendor prefix automation
- class-variance-authority - Component variant management
- tailwind-merge & clsx - Conditional className utilities

**Build Tools:**
- Vite - Frontend bundler and dev server
- esbuild - Backend bundler for production
- tsx - TypeScript execution for development

**Development Tools:**
- @replit/vite-plugin-runtime-error-modal - Error overlay
- @replit/vite-plugin-cartographer - Development tooling
- WebSocket (ws) - For Neon serverless connection pooling