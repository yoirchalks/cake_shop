#!/usr/bin/env bash
# Exposes the local Ollama to the Railway backend through ngrok, rejecting requests without the bearer token.
# The backend's OLLAMA_API_KEY on Railway must equal the token stored in TOKEN_FILE.
set -euo pipefail

TOKEN_FILE="${OLLAMA_TUNNEL_TOKEN_FILE:-$HOME/.config/cake-shop/ollama-tunnel-token}"
OLLAMA_PORT="${OLLAMA_PORT:-11434}"
# Must match OLLAMA_URL in .railway/railway.ts.
TUNNEL_URL="${OLLAMA_TUNNEL_URL:-https://tortile-inculcative-johnathan.ngrok-free.dev}"

if [[ ! -s "$TOKEN_FILE" ]]; then
  mkdir -p "$(dirname "$TOKEN_FILE")"
  (umask 077 && openssl rand -hex 32 > "$TOKEN_FILE")
  echo "Created a new tunnel token in $TOKEN_FILE; set it as OLLAMA_API_KEY on the Railway backend."
fi
token="$(tr -d '[:space:]' < "$TOKEN_FILE")"

policy_file="$(mktemp)"
chmod 600 "$policy_file"
trap 'rm -f "$policy_file"' EXIT
# Ollama rejects requests addressed to hostnames other than localhost, hence the host rewrite.
cat > "$policy_file" <<EOF
on_http_request:
  - expressions:
      - "!hasReqHeader('Authorization') || getReqHeader('Authorization')[0] != 'Bearer ${token}'"
    actions:
      - type: deny
        config:
          status_code: 401
  - actions:
      - type: add-headers
        config:
          headers:
            host: localhost
EOF

ngrok http "$OLLAMA_PORT" --url "$TUNNEL_URL" --traffic-policy-file "$policy_file"
