/**
 * Secure Cloudflare Worker Proxy for RonWeb Builder
 * Keeps your GitHub Personal Access Token (GITHUB_TOKEN) completely hidden from the browser!
 *
 * Environment Variables to set in Cloudflare Worker:
 * - GITHUB_TOKEN: Fine-grained PAT with Actions (Read/Write) permission
 * - GITHUB_OWNER: Your GitHub username
 * - GITHUB_REPO: Repository name (e.g., ronweb-builder)
 */

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const repoApi = `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}`;
    const ghHeaders = {
      "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
      "Accept": "application/vnd.github+json",
      "User-Agent": "RonWeb-Builder-Worker",
      "X-GitHub-Api-Version": "2022-11-28"
    };

    try {
      // Trigger workflow build
      if (request.method === "POST" && url.pathname === "/build") {
        const body = await request.json();
        const ghRes = await fetch(`${repoApi}/actions/workflows/build-android.yml/dispatches`, {
          method: "POST",
          headers: ghHeaders,
          body: JSON.stringify({
            ref: "main",
            inputs: body.inputs
          })
        });

        if (!ghRes.ok) {
          const errText = await ghRes.text();
          return new Response(JSON.stringify({ error: errText }), { status: ghRes.status, headers: corsHeaders });
        }
        return new Response(JSON.stringify({ ok: true, message: "Workflow triggered!" }), { headers: corsHeaders });
      }

      // Check latest workflow run status
      if (request.method === "GET" && url.pathname === "/status") {
        const ghRes = await fetch(`${repoApi}/actions/runs?per_page=5`, { headers: ghHeaders });
        const data = await ghRes.json();
        return new Response(JSON.stringify(data), { headers: corsHeaders });
      }

      return new Response(JSON.stringify({ error: "Not Found" }), { status: 404, headers: corsHeaders });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
    }
  }
};
