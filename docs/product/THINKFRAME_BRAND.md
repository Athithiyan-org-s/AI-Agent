# ThinkFrame visual identity

Status: Implemented in review branch; verification pending.

The user-facing product name is **ThinkFrame**. The former generic product
name AI Agent Platform is retained only in historical context.

The owner selected ThinkFrame and supplied a reference mark consisting of four
open frame corners and a central four-point sparkle, with midnight navy and
electric blue. The web app uses a vector recreation of the reference's dark
app icon, not the full raster presentation board.

## Assets and usage

- `apps/web/public/brand/thinkframe.svg`: scalable, dependency-free icon.
- Navy: `#0A1D45`; blue: `#0875FF`; white: `#FFFFFF`.
- `BrandLink`: accessible product wordmark and decorative icon, with distinct
  destinations for public pages and the authenticated workspace.
- `apps/web/src/lib/brand.ts`: shared product name, tagline, description and
  icon path for application code.
- Browser metadata: ThinkFrame application name, page-title template and SVG
  favicon.
- Landing-page tagline, signup copy and workspace header use the shared brand.
- Invitation email subjects identify ThinkFrame. The actual sender remains
  operator-configured through `INVITATION_FROM_EMAIL`.

Keep the logo proportions and use the existing responsive and light/dark
design system. The tagline is “Think beyond boundaries.” The product
name is rendered as real text, rather than a raster image.

## Acceptance

- The same frame-and-sparkle mark appears on landing, account and authenticated
  navigation screens, including the mobile drawer and collapsed desktop sidebar.
- Brand links retain their home/dashboard destinations and accessible names.
- Browser tabs show ThinkFrame and the matching favicon.
- Product metadata, public copy and invitation subjects agree with the
  shared product name.
- Existing authentication, navigation, theming and workspace behavior is preserved.
- Application CI must pass formatting, lint, type checking, unit tests, build and
  browser checks. Visual acceptance on light/dark and mobile/desktop remains
  required before release.

## Verification history

- Application CI on `f1f478d` passed formatting, lint and type checking.
  The web unit suite passed 205 of 206 tests; the remaining failure used the
  pre-rename dashboard accessible name. The test expectation is corrected
  without changing the accessible product label or removing coverage.
  Exact-head CI, build and browser verification remain required.

## Boundaries

No package, database, repository, environment-variable or API identifier is
renamed. No global theme redesign, native app release, hosted changes or
deployment is included. The owner must confirm trademark and domain clearance
before public launch. Hosted Supabase Auth email templates, verified sender
names and domains must be reviewed during hosted acceptance; this branch
makes no live email configuration changes.
