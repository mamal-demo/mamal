#!/bin/sh
# Start Mamal against Odoo, with the password read from the vault file.
#   tools/vault file -> ODOO_PASSWORD (never printed)
set -e
: "${ODOO_URL:=https://mamal.odoo.com}"
: "${ODOO_DB:=mamal}"
: "${ODOO_USER:=kholoudahmedll88@gmail.com}"
: "${VAULT_FILE:?set VAULT_FILE to the path tools vault write-file returned}"
cd "$(dirname "$0")/.."
export ODOO_URL ODOO_DB ODOO_USER
export ODOO_PASSWORD="$(cat "$VAULT_FILE")"
exec node server.mjs
