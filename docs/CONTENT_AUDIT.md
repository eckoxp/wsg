# Alwatan Guards (WSG) — content provenance and migration

Audited 10 December 2026. The existing website was accessed read-only. Nothing was posted or deployed to it. The new canonical bilingual data lives in `content/site.json`; `public/source/` contains the reviewed media. The English wording is a translation and editorial adaptation of the verified Arabic material, not a claim that an English site already existed.

## Old URLs and targets

| Original WSG URL | Observation | New relative route |
| --- | --- | --- |
| [Root](https://wsg.com.sa/) and [Arabic home](https://wsg.com.sa/ar/) | Live; intro, values, 3 formal services and 2 articles. | /ar and /en |
| [About](https://wsg.com.sa/ar/Doc/?id=-1) | Live; intro, vision, mission, objectives, social responsibility, differentiators, and four further service descriptions. | /ar/about |
| [Old footer “About”](https://wsg.com.sa/ar/Doc?Id=1) | Live old destination redirects to home; label is “About”. New mapping routes to the actual About page. | /ar/about |
| [Services](https://wsg.com.sa/ar/Services/) | Live, 3 formal catalog items. | /ar/services |
| [Digital security](https://wsg.com.sa/ar/Services/Details?Id=1043) | Live; cameras, biometrics, gates and digital protection. | /ar/services/digital-security |
| [Surveillance](https://wsg.com.sa/ar/Services/Details?Id=1042) | Live; high-resolution camera, sensor and alert information. | /ar/services/advanced-surveillance |
| [K9](https://wsg.com.sa/ar/Services/Details?Id=1039) | Live; the original training/operational overview, edited as a non-technical service description. | /ar/services/k9 |
| [News](https://wsg.com.sa/ar/News/) | Live, two articles; no further pagination found. | /ar/news |
| [Biometric security article](https://wsg.com.sa/ar/News/Details?Id=1044) | Live; no displayed date, time element or date-published metadata found. First article in original home layout. | /ar/news/biometric-security |
| [Digital security article](https://wsg.com.sa/ar/News/Details?Id=1040) | Live; no displayed date, time element or date-published metadata found. | /ar/news/digital-security-services |
| [Contact](https://wsg.com.sa/ar/Contact) | Live; verified contact information and local-format chat deep link. Body contained template placeholder text, not company content. | /ar/contact |
| [Privacy](https://wsg.com.sa/ar/Doc/?Id=-7) | Live route, but only generic template text and a repeat of About sections; no substantive privacy policy. | /ar/privacy (approval pending) |
| [English](https://wsg.com.sa/en/), /en, /en-US/ | 404 on audit. No English link on Arabic pages. | /en, new translation |
| /robots.txt, /sitemap.xml, /ar/sitemap.xml, /sitemap_index.xml | 404 on audit. | New sitemap and robots |
 
The four services described in the About page are retained with independent pages: facility guarding, event security, security investigations, and security consulting/risk assessment. They are tagged `catalog:false` to distinguish them from items that had a detailed legacy catalog page. Redirect aliases carry the legacy capitalization, query variants and trailing-slash links. Inspect equivalence in the new app before any domain switch.

## Identity and media

- The Arabic horizontal logo reads «حراسات الوطن» and the English lockup reads **ALWATAN GUARDS**, with a gold falcon-and-shield emblem. The public acronym WSG is retained. The long English descriptor is a translation, not a claim of a separate legal name.
- Sampled colors from logo pixels: charcoal `#505050` / `#484848`, gold `#E8B870` / `#F0C078` / `#E0A858`. The new visual system can use deeper contrast and warm neutrals without representing them as officially specified Pantone values.
- Brand PNGs: [horizontal original](https://wsg.com.sa/images/LogoAr.png), [vertical original](https://wsg.com.sa/images/LogoArw.png), [crest favicon](https://wsg.com.sa/images/favicon.png). `logo-on-dark.png` is a derived horizontal variant whose neutral wordmark is lifted to ivory for contrast while retaining gold and alpha.
- The home hero, three catalog illustrations, two article illustrations and footer texture were downloaded from the source HTML, visually verified, and converted to locally served WebP. Those images appeared on the original company's pages but are not independently verified photographs of its employees or projects. Treat them as illustrative; don't add client attribution, project captions, or operational claims based only on the images.
- Full source image identifiers: home `627f2790-b6bf-474a-b4fc-4707c5cbd2ba.jpg`; digital security `ebe67bb2-10f4-4c98-bed7-fd812356041a.jpg`; surveillance `567edda3-e8b2-492f-a1c4-9b6be6f071dd.jpg`; K9 `17d96e94-7c76-40a3-8263-5c9f55c04858.jpg`; biometric article `5c323d2b-2843-49b6-8582-5d3cacabafd3.jpg`; digital security article `1fd21f84-a229-45f1-9f00-37ebf1d06f4f.jpg`. Each lives at `/Images/Images/` on the live host. Footer image: [source](https://wsg.com.sa/themes/Proloy/img/common/footer-bg.jpg).

## Contacts, editorial decisions and release blockers

- Public phone **0559777222** (Saudi international dialling **+966559777222**), email **info@wsg.com.sa**, address **Al Ahsa Street, Al Malaz, Saudi Arabia**. The official source does not provide a street number, confirmed map pin, or geographical iframe. The map pin is intentionally unset. Local-format WhatsApp target `https://wa.me/0559777222` from the footer was normalized to the verified telephone number in international format; account ownership/reachability not tested, and no message was sent.
- Social icons were present but all corresponding Facebook, Instagram, LinkedIn and X anchors led to `#`. No unverified external accounts were carried over.
- No clients, licenses, statistics, awards, dates, or coverage geographies were inferred or fabricated. Article `date` stays null when absent from source. “Security technology” is an editorial category introduced for browsing, not a claim of an original taxonomy; the feature flag identifies the existing homepage lead article.
- Legal template filler was removed, not presented as a corporate policy. Keep the new privacy notice unindexed where possible until the company approves its real policy, and do not infer processing or regulatory certifications from the old site. Use company approval to verify privacy text, coordinates, media rights, and contact channels before production rollout.

### Updated palette from the supplied brand reference

The supplied WSG reference was sampled directly: navy `#10233A`, gold `#C8A24A`, white `#FFFFFF`. These are the new UI anchors; supporting navy shades and a darker gold for small type on white are derived for contrast. Historical source-logo samples above are kept only for provenance.
