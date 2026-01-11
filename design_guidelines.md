# NYC Power View - Design Guidelines

## Design Approach
**System Selected**: Vercel-inspired dark minimalist aesthetic
**Rationale**: Utility-focused dashboard requiring clarity and efficiency for data visualization

## Core Design Principles
- Dark-mode-first design (true black backgrounds)
- Mobile-first responsive approach
- Data clarity takes precedence over decorative elements
- Tremor charts as the visual anchor

---

## Typography
**Font Stack**: Use system fonts for optimal performance
- Primary: `font-sans` (Tailwind default: Inter/SF Pro)
- Headings: `text-2xl font-semibold` to `text-4xl font-bold`
- Body: `text-sm` to `text-base`
- Data/Metrics: `text-3xl font-bold tabular-nums`

---

## Color Palette
**Background Layers**:
- Primary: `bg-black`
- Cards: `bg-zinc-900`
- Borders: `border-zinc-800`

**Accent Color** (Neon Green):
- Primary actions: `bg-emerald-500`
- Hover states: `bg-emerald-400`
- Chart accents: Emerald/Green variants
- Highlights: `text-emerald-400`

**Text Colors**:
- Primary: `text-white`
- Secondary: `text-zinc-400`
- Muted: `text-zinc-500`

---

## Layout System
**Spacing Scale**: Use Tailwind units of 2, 4, 6, 8, 12, 16
- Card padding: `p-6` or `p-8`
- Section gaps: `gap-4` or `gap-6`
- Page margins: `px-4` (mobile), `px-8` (desktop)

**Container Strategy**:
- Max-width: `max-w-6xl mx-auto`
- Full-bleed cards on mobile, subtle padding on desktop

---

## Component Library

### Landing Page
**Connect Utility Card**:
- Centered card on the page: `max-w-md mx-auto mt-24`
- Card styling: `bg-zinc-900 border border-zinc-800 rounded-lg p-8`
- Heading: Large, bold welcome text
- Description: Brief explanation of what the app does
- CTA Button: Full-width emerald button with "Connect to ConEd" text
- Mock connection indicator (loading state upon click)

### Dashboard Layout
**KPI Cards Row** (Top Section):
- Grid: `grid grid-cols-1 md:grid-cols-3 gap-4`
- Each card: `bg-zinc-900 border border-zinc-800 rounded-lg p-6`
- Label: Small, uppercase, muted text (`text-xs text-zinc-500 uppercase`)
- Value: Large, bold number (`text-3xl font-bold`)
- Sub-text: Context info (`text-sm text-zinc-400`)

**KPI Card Content**:
1. Current Usage: Display kWh value with real-time indicator
2. Est. Cost: Dollar amount with daily/monthly toggle
3. Carbon Impact: CO2 equivalent with icon

**Main Chart Section**:
- Tremor AreaChart component
- Title: "24-Hour Usage" with timestamp
- Card wrapper: `bg-zinc-900 border border-zinc-800 rounded-lg p-6`
- Chart colors: Emerald gradient (`from-emerald-500 to-emerald-900`)
- Responsive height: `h-64` (mobile), `h-96` (desktop)

**Cost Heatmap Section**:
- Tremor BarChart component
- Title: "Peak Pricing Hours"
- Highlight 4pm-9pm with emerald bars, others in zinc-700
- Visual peak indicator with higher opacity/brighter color

### Navigation (Post-Connection)
**Header Bar**:
- Sticky header: `sticky top-0 bg-black/80 backdrop-blur-md border-b border-zinc-800`
- App logo/name on left
- Last sync timestamp on right
- Height: `h-16`

---

## Chart Specifications (Tremor)
**All Charts**:
- Use Tremor's built-in dark mode theming
- Primary color: emerald/green
- Background: transparent (inherits card bg)
- Grid lines: Subtle zinc-800
- Tooltips: Dark with emerald accents
- Legend placement: Bottom or top-right

**15-Minute Interval Chart**:
- X-axis: Time labels (hourly)
- Y-axis: kWh values
- Area fill: Emerald with gradient opacity
- Interactive tooltip showing exact timestamp + usage

**Heatmap Chart**:
- X-axis: Hours (12am-11pm)
- Color coding: Low (zinc-700) → Peak (emerald-500)
- Clear 4pm-9pm visual distinction

---

## Responsive Behavior
**Mobile (default)**:
- Single column layouts
- Full-width cards
- Stacked KPIs
- Compact chart heights
- Touch-friendly button sizes (`h-12`)

**Desktop (md: and up)**:
- Multi-column KPI grid
- Larger chart canvases
- Increased padding and spacing
- Side-by-side chart comparisons

---

## Interactions & States
**Loading States**:
- Skeleton loaders in zinc-800 for cards
- Spinner with emerald color during connection
- Shimmer effect for data fetching

**Empty/Error States**:
- Centered message cards
- Clear CTAs to retry/reconnect
- Helpful error descriptions

**No Animations**: Keep interactions instant except for:
- Loading spinners
- Chart rendering transitions (Tremor default)

---

## Images
**No hero images required** - This is a data-focused dashboard application where charts and metrics are the primary visual elements.