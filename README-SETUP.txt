EduNova - Cloudflare Pages route/link fix

IMPORTANT: Upload the FILES INSIDE this folder to the ROOT of the GitHub repository. Do not upload the containing folder itself.

Files to place directly in repository root:
- index.html
- app.html
- parent-portal.html
- _redirects

Cloudflare Pages must publish the same directory that contains these files. If your Pages project uses a build output directory, put these files in that published output directory instead. The _redirects file must be present at the top level of the published output directory.

Navigation links now use direct absolute file paths (/app.html and /parent-portal.html), so the demo buttons do not depend on pretty-URL rewrites. The _redirects file additionally maps /app and /parents, including trailing-slash forms.

After committing, open Cloudflare Pages > your project > Deployments and wait for the newest deployment to show Success. Then test these URLs:
- https://edunova-campus.pages.dev/
- https://edunova-campus.pages.dev/app.html
- https://edunova-campus.pages.dev/parent-portal.html
- https://edunova-campus.pages.dev/app
- https://edunova-campus.pages.dev/parents

If /app.html returns 404, the issue is not the redirect rule: app.html was not included in the deployed output directory or the latest deployment did not publish. Check the deployment's uploaded files/build output settings.

Demo limitations: browser-local demo only; not secure production SaaS. Do not enter real or sensitive student records. Parent page is sample data, and WhatsApp links are manual contact links.
