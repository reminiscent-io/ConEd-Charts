# NYC Power View

## Overview

NYC Power View is a home energy dashboard application that visualizes electrical usage data for NYC residents. The app connects to utility accounts (like ConEd) and displays real-time energy consumption, costs, and carbon impact through interactive charts and KPI cards.

The application follows a modern full-stack architecture with a React frontend and Express backend, using a dark-mode-first Vercel-inspired design aesthetic optimized for data visualization.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui built on Radix UI primitives
- **Charts**: Tremor React for data visualization (area charts, bar charts)
- **Styling**: Tailwind CSS with CSS variables for theming

The frontend lives in `client/src/` with:
- `pages/` - Route components (landing, dashboard, not-found)
- `components/ui/` - Reusable shadcn/ui components
- `hooks/` - Custom React hooks
- `lib/` - Utilities and query client configuration

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Build Tool**: esbuild for server bundling, Vite for client
- **API Pattern**: RESTful endpoints under `/api/`
- **Data Generation**: Mock data generator simulating 15-minute interval utility data

The server code lives in `server/` with:
- `index.ts` - Express app setup and middleware
- `routes.ts` - API route definitions
- `storage.ts` - In-memory storage implementation (ready for database swap)
- `vite.ts` - Development server integration
- `static.ts` - Production static file serving

### Data Flow
1. Frontend queries `/api/fetch-usage` endpoint using React Query
2. Backend generates mock ConEd-style usage data (96 data points = 24 hours × 4 intervals)
3. Data includes kWh, cost, and peak/off-peak indicators
4. Charts render with Tremor using emerald/green accent colors
5. Cost heatmap distinguishes peak (4-9pm) from off-peak hours with different colors

### API Endpoints
- `GET /api/fetch-usage` - Returns 24-hour usage data with 15-min intervals
- `GET /api/connection-status` - Returns current utility connection status
- `POST /api/connect` - Simulates connecting to utility via Bayou Energy
- `POST /api/disconnect` - Disconnects from utility

### Design System
- Dark mode first with true black backgrounds (`bg-black`, `bg-zinc-900`)
- Emerald/green accent color for primary actions and chart highlights
- System fonts for performance
- Mobile-first responsive approach
- Design guidelines documented in `design_guidelines.md`

## External Dependencies

### Database
- **ORM**: Drizzle ORM configured for PostgreSQL
- **Schema**: Defined in `shared/schema.ts` using Zod for validation
- **Current State**: Schema ready, using in-memory storage (MemStorage class)
- **Migration**: Drizzle Kit configured (`drizzle.config.ts`) - run `npm run db:push`

### Third-Party Services
- Currently using mock data; designed to integrate with Bayou Energy API for real utility data
- No external API integrations active yet

### Key NPM Packages
- `@tremor/react` - Chart components
- `@tanstack/react-query` - Data fetching and caching
- `@radix-ui/*` - Accessible UI primitives
- `drizzle-orm` + `drizzle-zod` - Database ORM with Zod integration
- `wouter` - Client-side routing
- `zod` - Schema validation

### Build & Development
- Development: `npm run dev` (runs tsx with Vite middleware)
- Production build: `npm run build` (Vite for client, esbuild for server)
- Type checking: `npm run check`
- Database sync: `npm run db:push`