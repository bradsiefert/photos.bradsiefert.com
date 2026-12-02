# Static export and Netlify Image CDN

This site has no server behavior. The Next trial stays a static export, and `next/image` uses a custom loader that calls Netlify Image CDN at quality 81. Netlify's Next runtime was the other option, and it was rejected because it adds a function host this site does not use.

Local development serves the original files. The exported HTML points at `/.netlify/images`, which only exists on Netlify. Middleware, redirects in `next.config`, and the default image optimizer are unavailable.
