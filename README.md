# CassutoTech · cassutotech.com

The site is its source. No install, frontend dependencies, build, database, API keys or backend are required. Serve the repository root as static files. Preserve CNAME and the CT mark.

- index.html: copy, service path controls, contacts and metadata. Update telephone and email in the structured data, links and tests together.
- site.css and pages.css: responsive layout, spacing, colors and focus indicators.
- navigation.js: responsive navigation across service, guide and information pages.
- requests.js: service choices, Central-time calendar rules, contact validation and draft formatting.
- site.js: form state, keyboard focus, copy handling and app links. Contact destinations come from the contact section.
- 404.html: missing-page fallback for a domain-root deployment.
- _headers: optional response headers only for compatible hosts. Do not assume Pages applies these. The HTML also has a restrictive meta CSP and no-referrer policy. Check real response headers with the host.

## Preview and verification

From this folder, use Node 20+ for the offline suite:

    node --test tests/requests.test.js

Serve the site locally with Python 3 (or a trusted local static server):

    python3 -m http.server 8080 --bind 127.0.0.1

Visit http://127.0.0.1:8080/ for manual review. Open http://127.0.0.1:8080/tests/browser.html for local-only interaction and width checks. Look for ALL DONE with no FAIL lines. This test never opens external handlers. Also check:

1. Test keyboard-only navigation, 200% zoom, narrow and unfolded screens and 1920/2560 desktop widths. Ensure the fixed contact bar does not cover the last action.
2. Walk the four questions, review, transfer, edit and switch client types. Decline and accept the replace confirmation. Confirm no old dates, organization or contact remain in a new request.
3. Try yesterday, duplicate dates, malformed email and a short phone number. Confirm the form blocks review. Recheck a valid request with no backup date.
4. On actual mobile devices verify Call, SMS and Email open the expected recipient. Use fictional data and cancel drafts without sending. Check copying with clipboard permission allowed and denied. Native handlers and message length limits vary.
5. Disable JavaScript and check the direct contact links. Confirm the app loads no external assets. Test the branded 404 at a nested path on a host supporting custom errors.

## Privacy and service boundary

No automatic submission, payment, booking, signature, marketing opt-in or remote session. A draft goes to the chosen handler on activation; the device may keep it. The site cannot remove clipboard contents or saved drafts. Do not commit customer information, account tokens or Square links unique to a client. Verify authorization, scope, price and signed agreement separately before invoicing. No payment details belong on this page.

## Release and recovery

Never delete the current root before uploading. Commit source and tests together on a review branch, run checks, review the diff and only merge after approval. Keep a reference to the working revision before every release. The original export is preserved on backup/pre-refresh-c975391 at c975391e6e59bc0904e9498e9227b00ddae07980. This is a rollback point in the same repository, not an off-site backup.

After a release verify the HTTPS homepage, contact links, booking review and CNAME. To roll back, revert the release via a new pull request, review it and merge after approval. Do not force-push or rewrite history.
