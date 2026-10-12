#!/usr/bin/env bash
# Forwards Stripe test-mode webhooks to the local app using the key in .env.local.
# Usage: scripts/stripe-listen.sh [port]   (default 3000)
set -euo pipefail
cd "$(dirname "$0")/.."
KEY=$(grep -E '^STRIPE_SECRET_KEY=' .env.local | cut -d= -f2- | tr -d '"')
if [ -z "$KEY" ]; then echo "STRIPE_SECRET_KEY missing in .env.local - run: npm run setup" >&2; exit 1; fi
exec stripe listen --api-key "$KEY" --events checkout.session.completed,account.updated --forward-to "localhost:${1:-3000}/api/stripe/webhook"
