EduNova Parents Portal + WhatsApp demo patch

Included:
- index.html: adds an institution details onboarding form, Parents Portal preview and WhatsApp support buttons.
- parent-portal.html: illustrative parent dashboard with sample-only data.
- _redirects: /app -> existing app.html and /parents -> parent-portal.html.

Apply:
1. Back up current repository files.
2. Replace root index.html with this package's index.html.
3. Add parent-portal.html to the repository root.
4. Add/replace _redirects in the repository root.
5. Commit to the branch connected to Cloudflare Pages and wait for deployment.

Important:
- This patch is a front-end/client-demo enhancement. It does not contain the actual app.html dashboard or backend.
- The campus details form prepares a WhatsApp message; the user reviews and sends it. It does not store the data in a database.
- WhatsApp automated alerts need WhatsApp Business Platform/API, approved templates, consent and server-side integration.
- Parent portal is sample-only, not real authentication. Do not enter real student data.
- Production needs a secure backend, database, role-based access, tenant isolation, backups and security testing.
