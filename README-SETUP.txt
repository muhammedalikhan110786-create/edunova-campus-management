EduNova - Cloudflare Pages redirect-loop fix

WHAT WAS WRONG
Cloudflare Pages automatically serves app.html at /app and redirects /app.html to /app.
The old _redirects file rewrote /app back to /app.html, so the two rules bounced
forever ("too many redirects"). The same happened with /parent-portal.

WHAT CHANGED
- _redirects no longer rewrites /app or /parents to .html files.
  Only one rule remains: /parents -> /parent-portal (a plain redirect, no loop).
- All links now use clean URLs: /app and /parent-portal.
- Parent portal "back to setup" link now points to /#setup.

DEPLOY
Put the FILES inside this folder in the ROOT of the GitHub repo (not the folder itself):
index.html, app.html, parent-portal.html, _redirects, logo.svg, premium.css, premium.js
Wait for the newest Cloudflare Pages deployment to show Success, then test:
/, /app, /app.html, /parent-portal, /parents

Demo limitations: browser-local demo only; not secure production SaaS.
Do not enter real or sensitive student records.
