# Setup

APM is distributed as a Docker image. It contains Angie, the API backend (Node.js) and the
web interface.

## Running with SQLite

The simplest setup keeps everything in the `/data` volume, including the SQLite database:

```yml
services:
  app:
    image: ghcr.io/allastornin/angie-proxy-manager:latest
    restart: unless-stopped
    ports:
      # <host-port>:<container-port>
      - "80:80"       # HTTP, also used for the Let's Encrypt HTTP-01 challenge
      - "443:443"     # HTTPS
      - "81:81"       # Admin web interface
      - "53:53/udp"   # Only needed for DNS-01 (wildcard) certificates
      # Add any port you want to use for streams
      # - "21:21"
    environment:
      TZ: "Europe/Moscow"
      # Uncomment to change the location of the SQLite database inside the container
      # DB_SQLITE_FILE: "/data/database.sqlite"
      # Uncomment if IPv6 is not enabled on your host
      # DISABLE_IPV6: "true"
    volumes:
      - ./data:/data
```

```bash
docker compose up -d
```

Open `http://<server>:81`. On the first start the setup page asks you to create the first
administrator. To skip it, set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (see
[Advanced configuration](advanced-config.md#initial-administrator)).

The email address of your user account is also used as the Let's Encrypt account email for the
certificates you create, so use a real address.

## What is stored in `/data`

| Path | Contents |
| --- | --- |
| `/data/database.sqlite` | Database (SQLite setup) |
| `/data/angie/` | Generated Angie configuration of all hosts, streams and access lists |
| `/data/angie/acme/` | ACME client configuration, one file per Let's Encrypt certificate |
| `/data/acme/` | Let's Encrypt account keys, certificates and private keys, managed by Angie |
| `/data/custom_ssl/` | Uploaded custom certificates |
| `/data/access/` | Access list password files |
| `/data/logs/` | Angie access and error logs per host |
| `/data/keys.json` | Keys used to sign login tokens |

Back up the whole `/data` folder.

## Using MySQL / MariaDB

You provide the database server yourself, for example as another container in the same stack:

```yml
services:
  app:
    image: ghcr.io/allastornin/angie-proxy-manager:latest
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
      - "81:81"
    environment:
      TZ: "Europe/Moscow"
      DB_MYSQL_HOST: "db"
      DB_MYSQL_PORT: 3306
      DB_MYSQL_USER: "apm"
      DB_MYSQL_PASSWORD: "apm"
      DB_MYSQL_NAME: "apm"
      # Optional TLS for the database connection
      # DB_MYSQL_SSL: "true"
      # DB_MYSQL_SSL_REJECT_UNAUTHORIZED: "true"
      # DB_MYSQL_SSL_VERIFY_IDENTITY: "true"
    volumes:
      - ./data:/data
    depends_on:
      - db

  db:
    image: mariadb:11
    restart: unless-stopped
    environment:
      MARIADB_ROOT_PASSWORD: "apm"
      MARIADB_DATABASE: "apm"
      MARIADB_USER: "apm"
      MARIADB_PASSWORD: "apm"
      TZ: "Europe/Moscow"
    volumes:
      - ./mariadb:/var/lib/mysql
```

`DB_MYSQL_*` variables take precedence over `DB_SQLITE_*`: as long as they are set, SQLite is not used.

Database TLS options:

- `DB_MYSQL_SSL`: enable TLS when set to `true`. Disabled when unset or `false`.
- `DB_MYSQL_SSL_REJECT_UNAUTHORIZED` (default `true`): validate the server certificate chain. Set to
  `false` to allow a self-signed or unknown CA.
- `DB_MYSQL_SSL_VERIFY_IDENTITY` (default `true`): verify the server host name.

## Using PostgreSQL

```yml
services:
  app:
    image: ghcr.io/allastornin/angie-proxy-manager:latest
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
      - "81:81"
    environment:
      TZ: "Europe/Moscow"
      DB_POSTGRES_HOST: "db"
      DB_POSTGRES_PORT: "5432"
      DB_POSTGRES_USER: "apm"
      DB_POSTGRES_PASSWORD: "apmpass"
      DB_POSTGRES_NAME: "apm"
    volumes:
      - ./data:/data
    depends_on:
      - db

  db:
    image: postgres:17
    restart: unless-stopped
    environment:
      POSTGRES_USER: "apm"
      POSTGRES_PASSWORD: "apmpass"
      POSTGRES_DB: "apm"
    volumes:
      - ./postgres:/var/lib/postgresql/data
```

A custom PostgreSQL schema is not supported, the `public` schema is used.

## Ports

| Port | Purpose |
| --- | --- |
| 80/tcp | HTTP. Must be reachable from the internet for HTTP-01 certificates. |
| 443/tcp | HTTPS |
| 81/tcp | Admin interface and API. Change it with `APM_ADMIN_PORT`. Don't expose it to the internet unless you have to. |
| 53/udp | Angie's DNS server for DNS-01 certificates. Only needed for wildcard or DNS validated certificates. |

## Architectures

Images are built for `linux/amd64` and `linux/arm64` (for example Raspberry Pi 4/5 with a 64-bit OS).

## Updating

```bash
docker compose pull
docker compose up -d
```

Database migrations run automatically on start.
