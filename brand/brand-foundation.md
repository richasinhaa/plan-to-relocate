# PlanToRelocate — Brand Foundation (logo adopted)

**Status:** Primary logo provided by the owner and **adopted**, 21 December 2026.
Phase 2 no longer explores logo concepts. It now builds the system around this logo.

![PlanToRelocate primary logo](logo/plantorelocate-logo-primary.png)

Files:
- `logo/plantorelocate-logo-primary.webp`: original as supplied (2000 × 762 px, transparent background)
- `logo/plantorelocate-logo-primary.png`: lossless PNG copy, same pixels

## 1. What the logo already establishes

| Element | Meaning | Fit with strategy |
|---|---|---|
| Globe + flight swoosh + plane | International movement | Strong, clear |
| Skyline: Big Ben (London), Empire State (New York), CN Tower (Toronto), Burj Al Arab (Dubai), Sydney Opera House | The destination hubs | Matches the recommended beachhead (Phase 1, Option 1): UK, US, Canada, UAE, Australia |
| Two-colour wordmark: "PlanTo" navy, "Relocate" orange | Trust (navy) + energy/action (orange) | Good contrast; memorable |
| Tagline in spaced caps with orange rules | "Your World. Your Next Move." | Premium, editorial |

## 2. Colour palette, sampled from the logo

| Role | Name | Hex | Source in logo | Contrast on white |
|---|---|---|---|---|
| Primary | **Relocate Navy** | `#021E39` | "PlanTo" wordmark, tagline | 16.8 : 1 (AAA) |
| Primary dark accent | Flight Blue | `#0A335B` | Plane | 12.8 : 1 (AAA) |
| Secondary | Skyline Blue | `#1A4169` | Skyline silhouette | 10.5 : 1 (AAA) |
| Accent | **Relocate Orange** | `#D84B05` | "Relocate" wordmark | 4.26 : 1 (passes **large text/UI only**) |
| Accent (text-safe) | Deep Orange *(derived)* | `#B83F04` | Darker shade of the wordmark orange | 5.6 : 1 (AA body text) |
| Highlight | Horizon Amber | `#F59123` | Flight swoosh (mid) | 2.3 : 1 (decorative only) |
| Tint | Globe Mist | `#BDD5E9` | Globe | Backgrounds/charts only |
| Neutral | Paper | `#FFFFFF` / warm off-white `#F7F5F2` *(proposed)* | — | — |

**Accessibility rule:** use Relocate Orange for buttons with white **bold ≥ 18.66px** text, large headings and icons. Use **Deep Orange `#B83F04`** for links and small orange text. Amber is decorative only, never for text. *(Contrast ratios calculated with the WCAG 2.x formula.)*

## 3. Issues to resolve in Phase 2 (honest review)

1. **Small-size legibility.** The detailed globe, skyline and plane will blur below roughly 120 px wide. The site header on mobile, favicon, social avatars and the AdSense site icon all need simpler variants:
   - **Wordmark-only** (no globe) for the mobile header and dense layouts
   - **Icon mark**: a simplified globe + swoosh + plane, without the skyline, for favicon/app icon/social avatars
   - **Monochrome** (navy, and white for dark backgrounds/photo overlays)
2. **Vector master needed.** The supplied file is a raster image (WebP). For crisp output on retina screens and in print, the logo should be **redrawn as SVG**. Phase 2 will specify this; it can be done by a designer or traced and cleaned up.
3. **Landmark use check.** Some landmark images can carry trademark or commercial-use restrictions (the Sydney Opera House name and image are a known example). Add this to the trademark check in the Phase 1 validation sprint (Task 6) before the logo goes into wide use.
4. **Gradients/effects.** The globe uses soft gradients and glow. That's fine for the hero logo; the simplified variants should use flat colour, in line with the brief's "no excessive gradients".

## 4. Typography direction (to finalise in Phase 2)
- The wordmark is a heavy geometric sans. UI and headings should use a related but open-licensed family. Candidates to test: *Inter*, *Manrope* or *Plus Jakarta Sans* for UI; a serif such as *Source Serif 4* or *Newsreader* for long-form article text, for the "premium editorial" feel.
- Final choice is based on readability, weight range and Core Web Vitals (self-hosted, subset fonts).
