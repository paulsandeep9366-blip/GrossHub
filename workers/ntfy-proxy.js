/**
 * GrossHub — Cloudflare Worker Proxy for ntfy.sh Push Notifications
 *
 * Public ntfy.sh blocks direct cross-origin browser requests (HTTP 403 ntlb).
 * This Worker relays POST requests from https://grosshub.in server-to-server
 * to https://ntfy.sh so order alerts arrive instantaneously on the admin phone.
 *
 * Free tier: 100,000 requests/day at https://dash.cloudflare.com/
 */

const ALLOWED_ORIGINS = [
  'https://grosshub.in',
  'https://www.grosshub.in',
  'https://paulsandeep9366-blip.github.io',
  'http://localhost:8080',
  'http://127.0.0.1:8080'
];

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : 'https://grosshub.in';

    const corsHeaders = {
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response(
        JSON.stringify({ ok: false, error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!payload || typeof payload.topic !== 'string' || !payload.topic.trim()) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing ntfy topic' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const resp = await fetch('https://ntfy.sh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'GrossHub-CF-Worker/1.0'
      },
      body: JSON.stringify(payload)
    });

    const text = await resp.text();
    return new Response(text, {
      status: resp.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
};
