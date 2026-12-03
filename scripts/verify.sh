#!/usr/bin/env bash
# Verifies a running copy of the site (local, staging or live).
# Usage:  ./scripts/verify.sh https://www.expertcorporatesolutions.com
#         ./scripts/verify.sh http://localhost:8080 --send-test-quote
# Read-only by default; --send-test-quote also creates ONE test quote (delete it in Zoho afterwards).
set -u
BASE="${1:-http://localhost:8080}"; BASE="${BASE%/}"
SEND_QUOTE="${2:-}"
pass=0; fail=0
ok()  { echo "  ✓ $1"; pass=$((pass+1)); }
bad() { echo "  ✗ $1"; fail=$((fail+1)); }
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
mcp() { curl -s "$BASE/mcp" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d "$1"; }

echo "Checking $BASE"
echo "Pages"
for p in / /products/ /quote/ /ai/ /thank-you/; do
  [ "$(code "$BASE$p")" = "200" ] && ok "$p returns 200" || bad "$p does not return 200"
done
[ "$(code "$BASE/does-not-exist")" = "404" ] && ok "unknown page returns 404" || bad "unknown page should return 404"
[ "$(code "$BASE/healthz")" = "200" ] && ok "/healthz" || bad "/healthz"

echo "Content is in the HTML (no JavaScript needed)"
home=$(curl -s "$BASE/")
echo "$home" | grep -q '<h1[ >]' && ok "home has an <h1> in the HTML" || bad "home has no <h1> in the HTML"
echo "$home" | grep -q 'application/ld+json' && ok "home has JSON-LD" || bad "home has no JSON-LD"
echo "$home" | grep -q 'rel="canonical"' && ok "home has a canonical tag" || bad "home has no canonical tag"
echo "$home" | grep -qi 'enable JavaScript' && bad "home still asks to enable JavaScript" || ok "no 'enable JavaScript' message"
prod=$(curl -s "$BASE/products/" | grep -o 'href="/products/[a-z0-9-]*/"' | head -1 | cut -d'"' -f2)
if [ -n "$prod" ]; then
  curl -s "$BASE$prod" | grep -q '"@type":"Product"' && ok "product page $prod has Product schema" || bad "product page $prod has no Product schema"
else bad "no product links found on /products/"; fi

echo "Files for search engines and AI"
for f in /sitemap.xml /robots.txt /llms.txt /catalog.json; do
  [ "$(code "$BASE$f")" = "200" ] && ok "$f" || bad "$f missing"
done
curl -s "$BASE/robots.txt" | grep -q 'Sitemap:' && ok "robots.txt points to the sitemap" || bad "robots.txt has no Sitemap line"

echo "MCP server"
[ "$(code "$BASE/mcp")" = "405" ] && ok "GET /mcp returns 405 (stateless server: correct)" || bad "GET /mcp should return 405"
init=$(mcp '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"verify","version":"1"}}}')
echo "$init" | grep -q '"protocolVersion":"2025-06-18"' && ok "initialize" || bad "initialize failed: $init"
list=$(mcp '{"jsonrpc":"2.0","id":2,"method":"tools/list"}')
for t in search_products get_product list_categories check_lead_time request_quote; do
  echo "$list" | grep -q "\"name\":\"$t\"" && ok "tool $t listed" || bad "tool $t missing"
done
srch=$(mcp '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_products","arguments":{"limit":1}}}')
echo "$srch" | grep -q '"count"' && ok "search_products returns results" || bad "search_products failed: ${srch:0:200}"
echo "$srch" | grep -q '"isError":true' && bad "search_products returned an error" || true
cors=$(curl -s -D - -o /dev/null -X OPTIONS "$BASE/mcp" | grep -i 'access-control-allow-origin')
[ -n "$cors" ] && ok "CORS enabled on /mcp" || bad "no CORS header on /mcp"

echo "Hosting"
hdrs=$(curl -sI "$BASE/")
case "$BASE" in
  *onrender.com*) echo "$hdrs" | grep -qi 'x-robots-tag: noindex' && ok "staging is hidden from Google (noindex)" || bad "staging is NOT noindex";;
  *expertcorporatesolutions.com*) echo "$hdrs" | grep -qi 'x-robots-tag: noindex' && bad "LIVE site is set to noindex" || ok "live site is indexable"
    [ "$(code "http://expertcorporatesolutions.com/")" = "301" ] && ok "bare domain redirects (301)" || bad "bare domain does not 301-redirect";;
esac
echo "$hdrs" | grep -qi 'x-content-type-options: nosniff' && ok "security headers present" || bad "security headers missing"

if [ "$SEND_QUOTE" = "--send-test-quote" ]; then
  echo "Test quote (creates one record: delete it in Zoho afterwards)"
  q=$(curl -s "$BASE/api/quote" -H 'Content-Type: application/json' -H 'Accept: application/json' \
    -d '{"name":"Verify Script","company":"TEST - delete me","email":"test@example.com","phone":"9876543210","notes":"Automated verify.sh test"}')
  echo "$q" | grep -q '"ok":true' && ok "quote accepted: $q" || bad "quote failed: $q"
fi

echo
if [ "$fail" -eq 0 ]; then echo "ALL CHECKS PASSED ($pass)"; exit 0
else echo "$fail FAILED, $pass passed"; exit 1; fi
