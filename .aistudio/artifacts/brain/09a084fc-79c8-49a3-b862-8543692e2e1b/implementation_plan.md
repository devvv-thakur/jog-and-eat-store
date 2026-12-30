# Why Choose Us — Alternating Glass Video Rows

Redesign the **Why Choose Us** showcase below the product catalog into four compact, vertically stacked frosted-glass cards where each video sits beside its description in an alternating left/right rhythm, revealing smoothly one row per scroll.

### User Review & Critical Decisions

> [!IMPORTANT]
> Your clarifying answers confirmed all three layout choices below. Since your earlier message mentioned placing videos on the right side of their descriptions, Row 1 (**Societies**) and Row 3 (**Gym**) keep the video on the right while Row 2 (**Athletes**) and Row 4 (**Busy People**) alternate the video to the left for visual rhythm. Reply if you prefer every single row locked to right-side video instead.

- **Confirmed Layout**: Four compact frosted-glass cards stacked vertically with alternating sides (**Societies** text left / video right, **Athletes** video left / text right, **Gym** text left / video right, **Busy People** video left / text right).
- **Confirmed Scroll Motion**: One deliberate scroll gesture smoothly centers and reveals the next row in sequence, while scrolling up from Row 1 or down from Row 4 releases cleanly to the product catalog or footer.
- **Confirmed Proportions**: Wider video container (~58% width on desktop) framed in a crisp frosted-glass bezel beside a focused description column (~42% width), stacking cleanly on mobile with the video on top.

### 1. Overview & Core Concept

- **What It Does**: Presents all four Jog & Eat brand reels (**Societies**, **Athletes**, **Gym**, and **Busy People**) in crisp, scannable side-by-side glass cards directly underneath the 31-product menu catalog, replacing the tall sticky single-window carousel.
- **Target Audience**: Morning walkers, residential communities, athletes, gym-goers, and busy professionals evaluating why Jog & Eat fits their daily routine.
- **Key Value**: Visitors immediately see every story's title, description, highlights, and playing video clearly side-by-side with zero overlapping text, no clipping, and effortless one-scroll-per-row browsing.

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. Scroll down past the Jog & Eat product carousel into **Why Choose Us**, where a clean section header and slim floating quick-jump tabs (`Societies`, `Athletes`, `Gym`, `Busy People`) orient the reader.
  2. Each scroll gesture smoothly advances to the next story card (`01 → 02 → 03 → 04`), bringing the active video into full crisp playback while pausing inactive videos for smooth performance.
  3. On every card, users can toggle **Play/Pause**, toggle **Mute/Unmute**, or click the story's **Explore** button to jump directly back up to the matching menu category in the product catalog.
  4. Clicking any top quick-jump tab or numbered indicator (`01`–`04`) scrolls smoothly to that exact card without fighting manual scrolling.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Airy, modern frosted-glass wellness showcase on a pure white backdrop.
  - *Color Palette*: Pure white canvas (`#FFFFFF`), translucent frosted white glass surfaces with luminous white inner rims, botanical leaf-green brand accents (`#2F6E1E`, `#468B2A`), and deep charcoal ink (`#182415`) for crisp legibility. Zero pricing anywhere on the page.
  - *Typography & Hierarchy*: Existing `Outfit` bold display headlines paired with `Plus Jakarta Sans` readable body prose (`14.5px–15.5px`, generous line-height) and clean `tabular-nums` story counters (`01 / 04`).
  - *Component Styling & Layout*: Single-elevation rounded frosted-glass cards (`rounded-[28px]`, consistent generous inner padding, `gap-8` between rows) contained inside the existing `max-w-[1380px]` width aligned with the top catalog. Asymmetric `42% / 58%` horizontal split on desktop (`grid-cols-1` stacked on mobile).
- **Interactive Feedback & Motion**:
  - Smooth GPU-only compositor transitions (`transform` and `opacity`) as each row enters focus: description glides softly upward into 100% crisp opacity while the wider video frame slides subtly in from its side edge.
  - Subtle active leaf-green rim highlight on the currently focused card; unfocused adjacent cards remain cleanly visible at slightly softened opacity so the vertical flow feels natural.
  - Full `prefers-reduced-motion` support and keyboard-accessible controls (`>= 40px` touch targets on mobile).

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Compact Alternating Cards Over Sticky Single Viewport**
  - *Chosen Approach*: Render all four stories as real, compact vertically stacked glass rows inside the natural page flow instead of locking them inside a single overlapping viewport container.
  - *Why*: Eliminates any risk of videos clipping over headlines or hiding descriptions, makes all four stories scannable at a glance, and feels far more natural across both desktop and mobile viewports.
  - *Alternatives Considered*: Keeping a single sticky stage with horizontal swaps — rejected because users requested compact stacked alternating rows with guaranteed side-by-side readability.
- **Decision 2: Smooth Wheel-Stepping With Clean Release**
  - *Chosen Approach*: Pair native `scroll-margin-top` anchors and Intersection Observer focus tracking with a gentle, debounced wheel step only when moving between cards 01–04, releasing immediately above Card 01 and below Card 04.
  - *Why*: Delivers the exact "one scroll moves to the next video" experience without trapping the user or breaking scrollbar dragging and trackpad usability.
  - *Alternatives Considered*: Hard CSS mandatory scroll snapping on the whole document — rejected because it disrupts browsing inside the 31-product carousel above.
- **Decision 3: Active-Only Video Playback**
  - *Chosen Approach*: Keep all four `<video>` elements mounted for instant visual readiness, while auto-playing only the currently focused visible row (muted by default with per-row sound/play toggles).
  - *Why*: Prevents simultaneous video decoding stutter and delivers smooth transitions with zero black-flash reloads.

### 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────┐
│                          App Shell                             │
│   Sticky 3-Zone Header  ·  Product Catalog  ·  Footer          │
└──────────────────────────────┬─────────────────────────────────┘
                               │ onExploreCategory(category)
                               ▼
┌────────────────────────────────────────────────────────────────┐
│                   Why Choose Us Section                        │
│   Section Header  ·  Quick-Jump Story Tabs (01–04)             │
│   Active-Row Tracker + Smooth One-Scroll Step Controller       │
└──────────────────────────────┬─────────────────────────────────┘
                               │ renders 4 stories in order
         ┌─────────────────────┼─────────────────────┐
         ▼                     ▼                     ▼
┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐
│ Row 01 & 03     │   │ Row 02 & 04     │   │ Playback State  │
│ Societies / Gym │   │ Athletes / Busy │   │ activeIndex     │
│                 │   │                 │   │ muted / playing │
│ Text (42%)  ──┐ │   │ ┌── Video (58%) │   │ per-row refs    │
│ Video (58%) ◄─┘ │   │ └─► Text (42%)  │   └─────────────────┘
└─────────────────┘   └─────────────────┘
```

- **Data Model & State**: Reuses the existing four local `.webm` story records (`Societies`, `Athletes`, `Gym`, `Busy People`) with titles, descriptions, highlights, taglines, and target catalog categories. Local UI state tracks `activeIndex` (`0–3`), global mute preference, and paused state per row.
- **Interactive Mapping**:
  - Wheel flick inside the stacked cards zone computes `next = activeIndex ± 1`, smoothly scrolls that card into vertical center, and locks briefly to skip duplicate momentum events.
  - Quick-jump tabs and right/left card arrow buttons call the exact same scroll handler so UI controls and scroll position always stay synchronized.
  - Each card's **Explore** CTA scrolls smoothly up to the catalog section and activates the matching product category (`ALL`, `BOWL`, `SMOOTHIE`, `SALAD`).
  - Intersection Observer automatically marks whichever row is most visible in the viewport as active, keeping playback and subtle reveal animations aligned even during manual scrollbar drags or touch swipes.
