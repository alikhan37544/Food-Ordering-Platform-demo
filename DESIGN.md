# Burger Republic — Design System

## 0. Research Log
- Brand: Premium UK burger joint — warm, appetite-stimulating, contemporary
- References: Five Guys (bold red/white), Honest Burgers (dark/rustic), Shake Shack (green/clean)
- Target: Professional yet approachable — premium fast-casual burger

## 1. Brand Identity
- Name: Burger Republic
- Tagline: "Proper Burgers, Properly Made"
- Vibe: Warm, rustic, premium, British

## 2. Color Palette
- Primary: #E07B39 (warm amber/orange — appetite-stimulating)
- Primary Hover: #C96A2E
- Primary Light: #F5D5B8
- Secondary: #2D1B0E (dark brown — rich, chocolatey)
- Secondary Hover: #1A0F08
- Accent: #4CAF50 (fresh green — freshness signal)
- Accent Hover: #388E3C
- Surface: #FFF8F0 (warm cream — not stark white)
- Surface Alt: #F5EDE3 (slightly darker cream)
- Surface Raised: #FFFFFF (pure white for cards/modals)
- Text Primary: #1A1A1A (near-black)
- Text Secondary: #6B5E53 (warm grey)
- Text Muted: #9B8E84
- Border: #E0D5C7
- Border Hover: #C4B5A5
- Success: #4CAF50
- Warning: #F59E0B
- Error: #EF4444
- Info: #3B82F6

## 3. Typography
- Display/Headings: 'Bebas Neue', sans-serif (from Google Fonts) — bold, condensed, impactful
- Body: 'Inter', sans-serif (from Google Fonts) — clean, highly readable
- Scale: 12/14/16/18/20/24/30/36/48/60px (Tailwind default + Bebas at headings)
- Weights: Bebas Neue (400 only), Inter (400, 500, 600, 700)

## 4. Spacing
- Tailwind default scale (4px base unit)
- Section padding: py-16 md:py-24
- Container max-width: max-w-7xl (1280px)

## 5. Borders & Radius
- Radius sm: 6px (rounded-md) — buttons, inputs
- Radius md: 10px (rounded-lg) — cards
- Radius lg: 16px (rounded-xl) — modals, large cards
- Radius full: 9999px — pills, badges

## 6. Shadows
- sm: 0 1px 2px rgba(0,0,0,0.05)
- md: 0 4px 6px rgba(0,0,0,0.07)
- lg: 0 10px 25px rgba(0,0,0,0.1)
- xl: 0 20px 50px rgba(0,0,0,0.15)

## 7. Motion
- Duration fast: 150ms (hover states, focus rings)
- Duration normal: 300ms (transitions, modals)
- Duration slow: 500ms (page transitions)
- Easing: ease-out for enter, ease-in for exit
- GPU-only: transform, opacity (never layout props)
- Reduced motion: respect prefers-reduced-motion

## 8. Accessibility
- All interactive elements: minimum 44px touch target
- Focus rings: 2px solid primary color, visible on keyboard focus
- Color contrast: WCAG AA minimum (4.5:1 for text)
- Alt text on all images