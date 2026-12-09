// Proxy Netlify's Identity + Git Gateway endpoints onto this domain.
//
// The admin UI (Decap CMS, git-gateway backend) is served from Cloudflare,
// but the Netlify Identity widget and the hosted git gateway live on the
// Netlify site. The widget assumes same-origin /.netlify/* endpoints, so
// without this proxy it would fetch index.html (the SPA rewrite) instead of
// JSON and silently fail to log anyone in.
//
// Free tier: 100k requests/day — identity + gateway calls are a few per login.

const NETLIFY_ORIGIN = "https://friendsofwoodstockceprimary.netlify.app";
const PREFIXES = ["/.netlify/identity", "/.netlify/git", "/.netlify/large-media"];

export async function onRequest(ctx) {
  const { request, next } = ctx;
  const url = new URL(request.url);

  if (!PREFIXES.some((p) => url.pathname.startsWith(p))) {
    return next();
  }

  // Forward only what the API needs; let the runtime set host/content-length.
  const headers = new Headers();
  for (const name of ["authorization", "content-type", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const upstream = await fetch(`${NETLIFY_ORIGIN}${url.pathname}${url.search}`, {
    method: request.method,
    headers,
    body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
  });

  // Identity payloads are small JSON; read to text so encoding headers can't
  // desync the proxied body.
  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: {
      "content-type": upstream.headers.get("content-type") || "application/json",
      "cache-control": "no-store",
    },
  });
}