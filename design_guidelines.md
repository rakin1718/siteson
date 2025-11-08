# Design Guidelines: Betting Affiliate Platform with Admin Panel

## Design Approach

**Hybrid Strategy:**
- **Public Site (Cards/Tickets):** Reference-based approach inspired by ozi15.com and modern affiliate platforms (Rakuten, Honey, comparison sites)
- **Admin Panel:** Material Design system for data-heavy dashboard functionality

**Core Principles:**
- Clean, conversion-focused design that builds trust
- Clear visual hierarchy emphasizing promotional offers
- Efficient admin workflows with minimal cognitive load
- Turkish market aesthetic: bold, direct, promotional

---

## Typography System

**Font Selection:**
- Primary: Inter or Poppins (Google Fonts) - modern, highly legible
- Accent: Montserrat for promotional headings - bold, attention-grabbing

**Hierarchy:**

Public Site:
- Hero/Banner Text: text-3xl md:text-4xl font-bold
- Card Company Names: text-xl font-semibold
- Card Promotional Text: text-sm md:text-base font-medium
- Card Bonuses/Codes: text-lg font-bold (eye-catching)
- Button Text: text-base font-semibold uppercase tracking-wide

Admin Panel:
- Page Headers: text-2xl font-semibold
- Section Titles: text-lg font-medium
- Table Headers: text-sm font-semibold uppercase tracking-wider
- Body Text: text-sm
- Labels: text-xs font-medium uppercase tracking-wide

---

## Layout System

**Spacing Primitives:**
Use Tailwind units: **2, 4, 6, 8, 12, 16** for consistent rhythm

- Micro spacing (2-4): Between related elements, icon gaps
- Component spacing (6-8): Card internal padding, form field gaps
- Section spacing (12-16): Between major sections, admin panel modules
- Page margins: px-4 md:px-8 lg:px-16

**Grid System:**

Public Site Cards:
```
Mobile: grid-cols-1 gap-4
Tablet: grid-cols-2 gap-6
Desktop: grid-cols-3 gap-8
Large: grid-cols-4 gap-8
```

Admin Dashboard:
```
Sidebar: w-64 fixed
Main Content: ml-64 with max-w-7xl container
Responsive: Collapsible sidebar on mobile
```

---

## Component Library

### Public Site Components

**1. Header/Navigation**
- Fixed top bar with logo, hamburger menu
- Transparent overlay when menu open
- Menu items: Ana Sayfa, Bilet Sistemi, Hakkımızda, İletişim
- Mobile-first hamburger → full overlay menu

**2. Banner/Slider Section**
- Rotating banner images at top (3-5 promotional banners)
- Full-width, aspect-ratio-[21/9] on desktop, aspect-ratio-[16/9] on mobile
- Auto-advance every 5 seconds with manual controls
- Overlay gradient for text readability
- CTA buttons with backdrop-blur-md bg-white/20 glass effect

**3. Card Component (Primary Element)**
Structure per card:
- Card container: rounded-xl with subtle shadow, hover:shadow-lg transition
- Logo section: Top or corner placement, max-h-16 object-contain
- Company name: Bold, prominent
- Promotional headline: "KOD: OZIBEYTARAFTA" style - highlighted
- Bonus amount: Large, eye-catching typography
- CTA button: Full-width or prominent, "GİRİŞ YAP" style
- Background: Support both solid colors and images with overlay

Card states:
- Default: Clean, organized
- Hover: Subtle lift (translate-y-1), enhanced shadow
- Active/Featured: Border accent or glow effect

**4. Ticket System Page**
Layout:
- Company grid similar to main page but with selection interaction
- Selection triggers modal/slide-up panel
- Form fields: Kullanıcı Adı (text), Yatırım Tutarı (number)
- Auto-calculated display: "Kazanacağınız Bilet: X" in prominent box
- Info text: "1 Bilet = 500₺" in muted style
- Submit button: Large, confident

### Admin Panel Components

**1. Dashboard Layout**
- Top bar: Site name, user profile dropdown, notifications
- Left sidebar: Navigation with icons + labels
- Main content: Grid of stat cards + recent activity lists
- Stat cards: 4-column grid (responsive), with icon, number, label, trend indicator

**2. Data Tables**
- Striped rows for readability
- Sortable headers with arrow indicators
- Action column: Icon buttons (edit, delete, view)
- Pagination at bottom
- Bulk action checkboxes on left
- Search and filter bar above table

**3. Forms (Add/Edit Cards, Tickets, etc.)**
- Two-column layout on desktop, single-column on mobile
- Field groups with clear labels
- File upload zones: Dashed border, drag-drop area with icon
- Preview panels: Live preview of card/content on right side
- Action buttons: Bottom-right, primary + secondary

**4. Drag-Drop Card Ordering**
- Visual handles (grip icon) on left
- Highlight drop zones during drag
- Ghost preview of dragged item
- Save order button appears after changes

**5. Media Library**
- Grid view: 4-6 columns of thumbnails
- Thumbnail hover: Overlay with select/delete/preview icons
- Upload area: Prominent at top
- Filter by type/date on sidebar

**6. Ticket Management**
- List view with expandable details
- Status badges: Beklemede (yellow), Onaylandı (green), Reddedildi (red)
- Quick action buttons: Onayla/Reddet in each row
- Detail modal: Shows all submission info + action history

---

## Layout Specifications

### Public Site Structure

**Homepage:**
1. Header (fixed, h-16)
2. Banner Slider (full-width, h-64 md:h-96)
3. Cards Section (container max-w-7xl, py-12 md:py-16)
   - Section title: text-2xl md:text-3xl font-bold mb-8
   - Card grid as specified above
4. Footer (py-8, centered content, social links, credit)

**Ticket System Page:**
1. Header (consistent)
2. Page title section (py-8, centered)
3. Company selection grid (max-w-6xl)
4. Form modal/panel (max-w-md, centered)

### Admin Panel Structure

**Dashboard:**
- Stats grid: 4 columns, gap-6
- Charts section: 2-column grid
- Recent activity: Full-width table

**Management Pages:**
- Title bar with breadcrumbs + primary action button
- Filter/search bar (sticky)
- Content area (table or grid)
- Pagination

---

## Interaction Patterns

**Public Site:**
- Card hover: Smooth scale(1.02) + shadow enhancement
- Button states: Clear hover/active with slight transformations
- Banner transitions: Fade or slide effects
- Form validation: Inline error messages, red borders
- Success states: Green checkmark + confirmation message

**Admin Panel:**
- Sidebar collapse/expand animation
- Table row hover: Subtle background change
- Form field focus: Border accent, no shadow
- Modal/drawer: Slide-in from right or fade overlay
- Drag-drop: Smooth reordering with spring animation
- Toast notifications: Top-right for actions (saved, deleted, etc.)

---

## Responsive Behavior

**Breakpoints:**
- Mobile: < 768px (sm)
- Tablet: 768px - 1024px (md)
- Desktop: > 1024px (lg)

**Public Site:**
- Header: Logo left, hamburger right on mobile
- Cards: Stack to 1 column on mobile, expand to 3-4 on desktop
- Banner: Reduce height and adjust text sizing on mobile

**Admin Panel:**
- Sidebar: Off-canvas drawer on mobile with overlay
- Tables: Horizontal scroll or card-style view on mobile
- Forms: Full-width fields on mobile, 2-column on desktop
- Stats: 2-column on mobile, 4-column on desktop

---

## Accessibility & Quality

- Minimum touch target: 44x44px for all interactive elements
- Form labels: Always visible, not placeholder-only
- Focus indicators: Clear outline on keyboard navigation
- Alt text: All images, especially company logos
- ARIA labels: For icon-only buttons
- Error messages: Descriptive and actionable
- Loading states: Spinners or skeleton screens for async operations

---

## Images

**Public Site Images:**
1. **Banner Slider** (3-5 images): 1920x600px promotional banners, eye-catching graphics with offer highlights
2. **Card Backgrounds** (optional per card): Subtle gradients or branded patterns
3. **Company Logos**: High-quality PNG/SVG, transparent backgrounds, consistent sizing

**Admin Panel:**
- Dashboard icons: Material Icons via CDN
- Empty states: Friendly illustrations for "no data" scenarios
- User avatars: Default icon if not uploaded

**Image Treatment:**
- Banner images: Full-width with responsive aspect ratios
- Logos: Contained within max dimensions, centered
- Backgrounds: Overlay gradients for text contrast

**Hero Section:** Yes - Full-width rotating banner slider at top of homepage with promotional content and CTAs