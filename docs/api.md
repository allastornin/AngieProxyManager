# API

The admin interface is a client of a REST API, and you can use the same API for automation.

- Base URL: `http://<server>:81/api` (the admin port, see `APM_ADMIN_PORT`)
- Format: JSON. Requests and responses are validated against the OpenAPI 3.1 schema.
- Schema: `GET /api/schema` returns the complete OpenAPI document. Open it in any OpenAPI viewer
  (for example Swagger UI) to browse all endpoints and models.

## Authentication

```bash
curl -s http://localhost:81/api/tokens \
  -H 'Content-Type: application/json' \
  -d '{"identity": "admin@example.com", "secret": "your-password"}'
```

The response contains a JWT in `token`. Send it with every other request:

```bash
curl -s http://localhost:81/api/angie/proxy-hosts -H "Authorization: Bearer $TOKEN"
```

`GET /api/tokens` with a valid token returns a fresh token. If two-factor authentication is enabled
for the user, `POST /api/tokens` returns a challenge token that is exchanged for the real token with
`POST /api/tokens/2fa`.

Endpoints are limited by the user's role and permissions: administrators can do everything,
other users only what their permissions allow (`view` or `manage` per section), and by default
only for items they own.

## Endpoints

| Section | Path | Notes |
| --- | --- | --- |
| Health | `GET /api/` | Status and version, no authentication |
| Proxy hosts | `/api/angie/proxy-hosts` | CRUD, `/{id}/enable`, `/{id}/disable` |
| Redirection hosts | `/api/angie/redirection-hosts` | CRUD, `/{id}/enable`, `/{id}/disable` |
| 404 hosts | `/api/angie/dead-hosts` | CRUD, `/{id}/enable`, `/{id}/disable` |
| Streams | `/api/angie/streams` | CRUD, `/{id}/enable`, `/{id}/disable` |
| Access lists | `/api/angie/access-lists` | CRUD |
| Certificates | `/api/angie/certificates` | Create, list, get, delete, `/{id}/renew`, `/{id}/download`, `/{id}/upload`, `/validate`, `/test-http` |
| Users | `/api/users` | CRUD, `/{id}/auth`, `/{id}/permissions`, `/{id}/login`, `/{id}/2fa` |
| Settings | `/api/settings` | Default site |
| Audit log | `/api/audit-log` | |
| Logs | `/api/logs/sources`, `/api/logs/tail` | Log viewer |
| Reports | `/api/reports/hosts` | Host counts |
| Tokens | `/api/tokens`, `/api/tokens/2fa` | Login |
| Schema | `GET /api/schema` | OpenAPI document |

List endpoints accept `?expand=owner,certificate,...` to include related objects and `?query=` to search.

## Example: create a proxy host with a Let's Encrypt certificate

```bash
# 1. Request the certificate (waits until Angie has obtained it)
CERT_ID=$(curl -s http://localhost:81/api/angie/certificates \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"provider": "letsencrypt", "domain_names": ["app.example.com"], "meta": {"dns_challenge": false}}' \
  | jq .id)

# 2. Create the proxy host that uses it
curl -s http://localhost:81/api/angie/proxy-hosts \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{
    "domain_names": ["app.example.com"],
    "forward_scheme": "http",
    "forward_host": "192.168.1.20",
    "forward_port": 8080,
    "certificate_id": '"$CERT_ID"',
    "ssl_forced": true,
    "http2_support": true,
    "meta": {}
  }'
```

## Certificates

- `provider` is `letsencrypt` or `other` (a custom certificate uploaded with `/{id}/upload`).
- For `letsencrypt`, `meta.dns_challenge` selects DNS-01 instead of HTTP-01. The key type is always
  ECDSA P-384 and can't be chosen.
- Creating and renewing wait for Angie (up to `ACME_TIMEOUT` seconds) and return `400` with Angie's
  error message if the certificate could not be obtained.
- Deleting does not revoke the certificate.

## Host status fields

Proxy, redirection and 404 hosts and streams have two status fields in `meta`, set every time
their configuration is generated:

- `angie_online`: `true` if the configuration passed `angie -t` and is active;
- `angie_err`: the error message when it did not, otherwise `null`.
