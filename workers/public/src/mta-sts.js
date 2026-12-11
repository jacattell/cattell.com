// MTA-STS policy for cattell.com email (RFC 8461), served at
// https://mta-sts.cattell.com/.well-known/mta-sts.txt
// It tells other mail servers to deliver to cattell.com only over checked TLS, and only to Google.
//
// "mx" must cover every MX record of cattell.com (Google Workspace: smtp.google.com and the older aspmx set).
// After changing this file, also change the id= in the _mta-sts.cattell.com TXT record, or mail servers keep the old policy.
//
// mode: testing  = report problems (to the _smtp._tls TLS-RPT address) but still deliver.
// mode: enforce  = refuse to deliver if TLS or the MX name doesn't check out. Switch only after a few days of clean reports.
export const MTA_STS_POLICY = [
  "version: STSv1",
  "mode: enforce",
  "mx: smtp.google.com",
  "mx: aspmx.l.google.com",
  "mx: *.aspmx.l.google.com",
  "max_age: 604800",
  "",
].join("\r\n");

export function handleMtaSts(request, url) {
  if (url.pathname !== "/.well-known/mta-sts.txt") return null;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Use GET.", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  return new Response(request.method === "HEAD" ? null : MTA_STS_POLICY, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
