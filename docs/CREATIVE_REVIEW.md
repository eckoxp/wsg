# WSG · Visual and technical review

## Brand
Approved source image sampled directly: navy `#10233A`, gold `#C8A24A`, white `#FFFFFF`. Supporting shades are derived for contrast. Original logo, image provenance and bilingual corporate content were retained.

## Changes made
- Split-layout editorial covers, tighter spacing in short pages, and explicit hierarchy in About using eight existing topics, indexed jump links and a distinct social-responsibility section. Jump links work in both the CMS-backed and static versions.
- Service directory: three illustrated features and four compact source-backed entries, eliminating reused pictures and the orphaned third row. Arabic service directory was 2,841 → 2,128 CSS pixels in desktop main content, 3,873 → 2,822 on mobile. Related services use the compact index, service enquiry starts from the hero, and featured and single-related news have different layouts.
- Compact news/contact/404 designs; direct jump to the contact form; normalized Arabic search; old trailing slash and query redirects corrected. Language switching updates document language and direction; the fullscreen mobile menu traps focus, locks background and restores focus.
- Scroll/3D review: retains a single shield WebGL context across re-entry, no drawing at rest/offscreen, native mobile scrolling with a static fallback, and live reduced-motion support.

## Browser evidence
66 full-page screenshots and two mobile-menu captures per stage, at 1440 px and 390 px, plus a separate responsive sweep from 320 to 2560 px. Captures cover both languages and all public pages, the localized 404s, and the admin login surface. The post-change capture recorded no overflow, failed images or unhandled errors. No authentication secrets or CMS records in the captures. Production-build Playwright: 25 passed, one optional DB-writing test skipped. Contact endpoints were checked in the UI without sending a WhatsApp message. The published phone is preserved, WhatsApp account activity is not independently verified, and an unconfirmed map pin was not added.

Local simulated-mobile Lighthouse on the Arabic optimized production build: performance 95, accessibility 100, best practices 100, SEO 100; LCP 2.9s and CLS 0.013. No automated contrast failures. The prior local baseline recorded performance 94, LCP 3.1s, CLS 0.018. This does not replace field measurements: LCP still exceeds the original 2.5s goal. Nothing was deployed.
