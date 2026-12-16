# Advanced configuration

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `TZ` | | Time zone, e.g. `Europe/Moscow` |
| `PUID`, `PGID` | `0` | Run Angie and the backend as this user and group, see below |
| `APM_ADMIN_PORT` | `81` | Port of the admin interface and API |
| `DISABLE_IPV6` | `false` | Set to `true` if IPv6 is not enabled on the host |
| `DISABLE_RESOLVER` | `false` | Don't generate an Angie `resolver` directive, see below |
| `IP_RANGES_FETCH_ENABLED` | `true` | Fetch CloudFront and Cloudflare IP ranges at startup (used for the real client IP) |
| `X_FRAME_OPTIONS` | `deny` | Value of the `X-Frame-Options` header of the admin interface |
| `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` | | Create the first administrator on startup |
| `LE_STAGING`, `LE_SERVER`, `ACME_TIMEOUT` | | ACME server settings, see [certificates](certificates.md#other-acme-servers) |
| `DB_SQLITE_FILE` | `/data/database.sqlite` | SQLite database file |
| `DB_MYSQL_*`, `DB_POSTGRES_*` | | External database, see [setup](setup.md) |
| `DEBUG` | | Set to `true` for verbose backend logs |

## Running processes as a user/group

By default Angie and the backend run as `root` inside the container. Set `PUID` and `PGID` to run
them as another user; the ownership of the `/data` folder is changed at startup.

```yml
services:
  app:
    image: ghcr.io/allastornin/angie-proxy-manager:latest
    environment:
      PUID: 1000
      PGID: 1000
```

Angie is allowed to bind ports 80, 443 and 53 as a non-root user, so this works without extra
capabilities.

## Use a Docker network

If your upstream services run in Docker on the same host, put them on a shared network with APM.
Then they don't need published ports at all.

```bash
docker network create proxy
```

Add this to the `docker-compose.yml` of APM and of the other services:

```yml
networks:
  default:
    external: true
    name: proxy
```

Now a proxy host can forward to the service name, for example `portainer` and port `9000`.
Service names must be unique on the shared network.

## Docker healthcheck

```yml
healthcheck:
  test: ["CMD", "/usr/bin/check-health"]
  interval: 10s
  timeout: 3s
```

## Docker file secrets

Any environment variable can be read from a file by appending `__FILE` to its name:

```yml
secrets:
  MYSQL_PWD:
    file: .secrets/mysql_pwd.txt

services:
  app:
    image: ghcr.io/allastornin/angie-proxy-manager:latest
    environment:
      DB_MYSQL_HOST: "db"
      DB_MYSQL_PORT: 3306
      DB_MYSQL_USER: "apm"
      DB_MYSQL_PASSWORD__FILE: /run/secrets/MYSQL_PWD
      DB_MYSQL_NAME: "apm"
    secrets:
      - MYSQL_PWD
```

## Custom Angie configuration

Per host, admins can add custom configuration in the **Custom locations** and **Advanced** tabs.
For global changes, put snippet files into `/data/angie/custom/`. Every file is optional:

| File | Included |
| --- | --- |
| `root_top.conf` | At the top of `angie.conf` |
| `root.conf` | At the end of `angie.conf` |
| `events.conf` | At the end of the `events` block |
| `http_top.conf` | At the top of the main `http` block |
| `http.conf` | At the end of the main `http` block |
| `stream.conf` | At the end of the main `stream` block |
| `server_proxy.conf` | At the end of every proxy host `server` block |
| `server_redirect.conf` | At the end of every redirection host `server` block |
| `server_dead.conf` | At the end of every 404 host `server` block |
| `server_stream.conf` | At the end of every stream `server` block |
| `server_stream_tcp.conf` | At the end of every TCP stream `server` block |
| `server_stream_udp.conf` | At the end of every UDP stream `server` block |

Generated configuration is checked with `angie -t` before Angie is reloaded. If the check fails,
the host's configuration is not applied; the error is logged by the backend and returned in the
host's `meta.angie_err` field of the API.

## Angie resolver

On startup APM generates a `resolver` directive from `/etc/resolv.conf`, which Angie uses for
upstream host names and the ACME server. With `DISABLE_RESOLVER=true` it is not generated.

## Initial administrator

```yml
    environment:
      INITIAL_ADMIN_EMAIL: admin@example.com
      INITIAL_ADMIN_PASSWORD: a-long-password
```

The account is created on the first start only, and the setup page is skipped.

## Changing the admin port

```yml
    environment:
      APM_ADMIN_PORT: "8000"
    ports:
      - "8000:8000"
```

## Log rotation

Access logs are rotated weekly and 4 files are kept, error logs are rotated weekly and 10 files
are kept. To change this, mount your own logrotate configuration:

```yml
    volumes:
      - ./logrotate.custom:/etc/logrotate.d/angie-proxy-manager
```

The default is [`docker/rootfs/etc/logrotate.d/angie-proxy-manager`](../docker/rootfs/etc/logrotate.d/angie-proxy-manager).
