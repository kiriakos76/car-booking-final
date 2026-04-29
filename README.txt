FINAL NETLIFY ESM FIX

This package fixes the Netlify Function crash:
"require() of ES Module ... @netlify/blobs ... not supported".

Fixes included:
- package.json now has "type": "module"
- Node runtime pinned to 20.x
- @netlify/blobs pinned to an exact version
- Function endpoint remains: /.netlify/functions/new-bookings

Deploy steps:
1. Unzip this package.
2. Upload all extracted files/folders to the root of your GitHub repo.
3. Commit changes.
4. In Netlify: Deploys → Trigger deploy → Clear cache and deploy site.
5. Test: https://YOUR-SITE.netlify.app/.netlify/functions/new-bookings

Correct test result:
{"ok":true,"bookings":[]}
