# EduNova client-demo website patch

This patch contains:
- `index.html`: a refreshed, Pakistan-first client-facing product page.
- `_redirects`: makes the old `/app` URL open the existing `app.html` demo.

## Apply to GitHub
1. Open your `edunova-campus-management` repository.
2. Replace the root `index.html` with this package's `index.html`.
3. Add a new root file named `_redirects` with the exact contents shown in `_redirects`.
4. Commit the changes to the deployment branch.
5. Cloudflare Pages should automatically redeploy.

The demo currently uses browser localStorage and sample records. Do not enter real student information. This landing page deliberately describes planned integrations and production capabilities as subject to implementation, rather than claiming they are already live.
