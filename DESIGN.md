# DESIGN.md — Portal Resmi & Operasional DPD RI Provinsi Papua Barat Daya

## Identity & Direction
- **Institution:** Kantor Perwakilan Dewan Perwakilan Daerah Republik Indonesia (DPD RI) Provinsi Papua Barat Daya, Kota Sorong.
- **Visual Language:** Authoritative Civic Editorial. Grounded parliamentary credibility rooted in Papua Barat Daya's maritime landscape (Deep Ocean Teal) and constitutional dignity (Senator Gold), paired with classic editorial typography.
- **Dials:**
  - Public Portal (`/` and subpages): `Dial: ENERGY 2 / RHYTHM 2 / MOTION 3` (owner-requested fullscreen hero with kinetic typewriter typography, subtle background-only scroll parallax, and choreographed editorial scroll reveals with pause control & reduced-motion support)
  - Admin Console & Login (`/admin`, `/admin/login`): `Dial: ENERGY 1 / RHYTHM 1 / MOTION 1`

## Color Palette (2 Core + 1 Accent + Neutrals, WCAG AA Verified)
- **Core 1 — Deep Ocean Teal:**
  - Primary: `#0F3D4C` (`navy`) — 11.72:1 on white
  - Deep Abyssal: `#092630` (`navy-dark`) — 15.77:1 white-on-dark (sidebar, footer, hero scrim)
  - Hover: `#175569` (`navy-light`)
  - Subtle Tint: `#EAF4F6` (`navy-subtle`) — 10.47:1 navy-on-subtle
- **Core 2 — Clean Editorial Surfaces:**
  - Canvas: `#FFFFFF` (`surface`)
  - Muted Band: `#F5F8F9` (`surface-muted`)
  - Soft Image Ground: `#E8F0F2` (`surface-soft`)
  - Hairline Border: `#D4E1E5` (`surface-border`)
- **Deliberate Accent — Senator Gold (restrained, key moments only):**
  - Rule & Structural Accent: `#C49245` (`gold`) — NEVER pair with `#FFFFFF` text (2.78:1 FAIL); pair with `#092630` (`navy-dark`, 5.67:1 PASS)
  - Warm Gold on Dark / Active Chips: `#E6CAA8` (`gold-warm`) — 10.05:1 with `#092630`
  - Accessible Gold Text on Light: `#8E6321` (`gold-dark`) — 5.31:1 on white, 4.93:1 on `#FBF6EC`
- **Text Neutrals:**
  - Primary Ink: `#0E2229` (`ink`) — 16.41:1 on white
  - Secondary Ink: `#415A63` (`ink-secondary`) — 7.32:1 on white
  - Muted Ink: `#526B74` (`ink-muted`) — 5.65:1 on white (upgraded from `#647D86` 4.36:1)

## Typography
- **Display & Section Headings:** `Newsreader` (editorial serif) — lends constitutional gravitas and distinguishes the portal from generic sans-serif templates.
- **Body, Navigation, Tables & Forms:** `Plus Jakarta Sans` — crisp legibility for Indonesian civic copy and tabular numeric alignment (`tabular-nums`).

## Identity Motif & Discipline
- Hairline horizontal rules paired with a restrained 2px Senator Gold structural bar (`#C49245`) and editorial index numerals (`01`, `B-149`).
- No decorative background grids, no generic Sparkle/AI icons, no infinite text-erasing or infinite marquee loops, no nested bordered cards inside tinted icon boxes, no invented statistics, and no em dashes (`—`) in UI copy.
