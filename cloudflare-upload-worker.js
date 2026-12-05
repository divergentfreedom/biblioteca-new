export default {
  async fetch(request) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
      "Access-Control-Max-Age": "86400",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
      const reqUrl = new URL(request.url);
      const target = reqUrl.searchParams.get("url");
      if (!target) {
        return new Response("Missing url parameter", { status: 400, headers: corsHeaders });
      }

      const targetUrl = new URL(target);
      const allowedHosts = ["zotero.org", "s3.amazonaws.com"];
      const isAllowed = allowedHosts.some(
        (h) => targetUrl.hostname === h || targetUrl.hostname.endsWith("." + h)
      );
      if (!isAllowed) {
        return new Response("Forbidden target host", { status: 403, headers: corsHeaders });
      }

      const forwardHeaders = new Headers();
      const ct = request.headers.get("Content-Type");
      if (ct) forwardHeaders.set("Content-Type", ct);

      const upstream = await fetch(targetUrl.toString(), {
        method: request.method,
        headers: forwardHeaders,
        body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      });

      const respHeaders = new Headers(upstream.headers);
      Object.entries(corsHeaders).forEach(([k, v]) => respHeaders.set(k, v));

      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: respHeaders,
      });
    } catch (err) {
      return new Response("Worker Proxy Error: " + (err?.message || String(err)), {
        status: 502,
        headers: corsHeaders,
      });
    }
  },
};
