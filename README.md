<p align="center">
	<img src="frontend/public/images/logo.svg" width="96" height="96" alt="">
</p>

<h1 align="center">Angie Proxy Manager</h1>

<p align="center">
	Reverse proxy hosts and free SSL certificates for your services, managed from a simple web interface.
</p>

Angie Proxy Manager (APM) puts [Angie](https://angie.software/) behind a web interface: forward
domains to your services, get Let's Encrypt certificates for them and control who can access
them, without writing web server configuration by hand.

## Features

- **Proxy hosts** with HTTPS, HTTP/2, HSTS, WebSocket support, caching and custom locations
- **Redirection hosts**, **404 hosts** and TCP/UDP **streams** (also with TLS)
- **Let's Encrypt certificates** obtained and renewed by Angie's built-in ACME module:
  - always **ECDSA P-384** keys
  - **HTTP-01**, or **DNS-01** for wildcards, answered by Angie's own DNS server, so no DNS provider
    API keys are needed
  - renewal 30 days before expiry by Angie itself, without cron jobs or reloads
- Custom certificates
- **Access lists** with IP rules and HTTP basic authentication
- Multiple users with permissions, two-factor authentication and an audit log
- Log viewer for Angie, ACME and per-host logs
- REST API with an OpenAPI schema
- SQLite, MySQL/MariaDB or PostgreSQL
- Images for `amd64` and `arm64`
- Interface in 28 languages

## Quick start

```yml
services:
  app:
    image: allastor25/angie-proxy-manager:latest
    restart: unless-stopped
    ports:
      - "80:80"       # HTTP, also used for the HTTP-01 challenge
      - "443:443"     # HTTPS
      - "81:81"       # Admin interface
      - "53:53/udp"   # Only for DNS-01 (wildcard) certificates
    environment:
      TZ: "Europe/Moscow"
    volumes:
      - ./data:/data
```

```bash
docker compose up -d
```

Open `http://<server>:81` and create the first administrator.

Images for `amd64` and `arm64` are published on Docker Hub as
[`allastor25/angie-proxy-manager`](https://hub.docker.com/r/allastor25/angie-proxy-manager).

## Documentation

- [Setup](docs/setup.md): databases, ports, updating
- [Let's Encrypt certificates](docs/certificates.md): HTTP-01, DNS-01 delegation, troubleshooting
- [Advanced configuration](docs/advanced-config.md): environment variables, custom Angie snippets
- [API](docs/api.md)
- [Development](docs/development.md): dev stack, tests, building and publishing images
- [FAQ](docs/faq.md)

## Acknowledgements

APM is a fork of [Nginx Proxy Manager](https://github.com/NginxProxyManager/nginx-proxy-manager)
by Jamie Curnow ([jc21](https://github.com/jc21)) and its contributors. Its interface, API and
most of the backend come from that project. Many thanks to jc21 and everyone who contributed to it.

APM replaces its web server with Angie, its Certbot based certificate handling with Angie's ACME
module and has its own branding.

The interface is built with [Tabler](https://tabler.io).

## License

[MIT](LICENSE). Copyright (c) 2017 Jamie Curnow, (c) 2026 Viktor Koksharov.
