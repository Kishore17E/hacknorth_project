# CivicPulse design

CivicPulse is a city grievance service. Citizens report problems in 11 Indian languages, mostly on phones. Officers triage on desktops all day. The design should feel like a well-run public office, not a startup landing page.

## Idea

Ink on a printed form. White paper, ballpoint text, one blue for anything you can act on, and a marigold highlighter on the reference number, the way an officer marks a file. Colour is otherwise reserved for urgency.

## Tokens

Defined in `src/index.css`.

| Role | Light | Dark |
| --- | --- | --- |
| Paper (`--cp-bg`) | `#ffffff` | `#151824` |
| Quiet surface (`--cp-bg-2`) | `#f3f4f6` | `#1c2030` |
| Ink text (`--cp-fg`) | `#191c27` | `#eceef4` |
| Actions and links (`--cp-accent`) | `#2340a8` | `#9db0ff` |
| Reference highlighter (`--cp-mark`) | `#ffd75e` | `#8a6a00` |
| Critical, high, medium urgency | `#c4262e`, `#b8500b`, `#946100` | lighter tints |

## Type

One family: **Anek Latin** (Ek Type, an Indian foundry), loaded from Google Fonts with a width axis.

- Headings use 75–82% width and 650–800 weight, like a painted signboard.
- Body text uses normal width at 15–17px.
- Figures and reference numbers use tabular numerals, not a monospace font.
- Non-Latin interfaces use the Noto family for their script; headings fall back to normal width there.

## Rules

- **One loud element per page.** On the landing page that is the band showing "Report a problem" in every script. On the receipt it is the reference number. Keep everything else quiet.
- **Marigold marks only the reference** that a page is about (receipt, tracking, petition header). Never use it on list rows.
- **No all-caps labels, no letter-spaced eyebrows** above headings. Labels are sentence case.
- **Separate with rules, not shadows.** Panels use a 1px border and 10px radius, and inner boxes use 8px. Shadows are only for things that float (menus, dialogs, map popups).
- **No decorative gradients or glows.**
- **Motion answers an action** (opening, saving, expanding). No entrance animations on page load or route change.
- **Meta text joins with commas**, not middle dots: "Anna Nagar, 3h ago".
- **One name per action** across the flow: "Report a problem" leads to the report form, which ends with a receipt; "Track a report" uses the button "Track".
- **Copy is plain and specific.** Say what happens ("You get a reference number to follow it up"), not what the system is ("AI-powered triage").
