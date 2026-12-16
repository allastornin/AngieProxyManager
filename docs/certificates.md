# Let's Encrypt certificates

APM does not run a separate ACME client. Certificates are requested and renewed by the ACME
module built into Angie; the backend only writes Angie configuration and waits for the result.

- Every certificate uses an **ECDSA P-384** (secp384r1) key. Other key types are not offered.
- Angie renews certificates automatically 30 days before they expire. No reload or cron job is involved.
- The Let's Encrypt account email is the email address of the user who owns the certificate.

## How it works

For every Let's Encrypt certificate APM writes `/data/angie/acme/cert_<id>.conf`:

```
acme_client apm_<id> https://acme-v02.api.letsencrypt.org/directory key_type=ecdsa key_bits=384 email=<owner email>;

server {
  listen unix:/run/angie/acme_<id>.sock;   # never receives traffic, only lists the domains
  server_name example.com www.example.com;
  acme apm_<id>;
}
```

Hosts that use the certificate refer to it through Angie variables:

```
ssl_certificate     $acme_cert_apm_<id>;
ssl_certificate_key $acme_cert_key_apm_<id>;
```

When the configuration is loaded, Angie requests the certificate, stores it in
`/data/acme/apm_<id>/` and from then on renews it by itself. When you create a certificate in the
interface, the request waits until Angie has the certificate (up to `ACME_TIMEOUT` seconds, 180 by
default). If Angie reports an error, the certificate is not saved and the error is shown.

**Renew** in the certificate list makes Angie obtain a new certificate immediately. It is not needed
in normal operation.

**Deleting** a certificate removes its ACME client and files. Certificates still used by a host
can't be deleted. Angie has no revocation, so the certificate is not revoked; it simply expires.

## HTTP-01 (HTTP certificate)

Let's Encrypt connects to `http://<domain>/.well-known/acme-challenge/...` on port 80 and Angie
answers. Requirements:

- every domain of the certificate points (A/AAAA record) to this server;
- port 80 is reachable from the internet (forwarded in your router or firewall);
- no other proxy in front of APM blocks `/.well-known/acme-challenge/`.

You don't need to create a proxy host first, and hosts with **Force SSL** keep working. The
**Test** button in the HTTP certificate dialog checks the first two points from the outside.

HTTP-01 can't be used for wildcard domains.

## DNS-01 (DNS certificate, wildcards)

Angie has its own DNS server for the DNS-01 challenge, so no DNS provider account or API keys are
stored in APM. Instead, the `_acme-challenge` name of every domain is delegated to the APM server
once:

```
; in the zone of example.com
_acme-challenge.example.com.  IN  NS  apm.example.com.
apm.example.com.              IN  A   203.0.113.10
```

- One NS record covers both `example.com` and `*.example.com`.
- `apm.example.com` can be any host name that resolves to the APM server.
- Publish UDP port 53 of the container (`"53:53/udp"`) and allow it in your firewall.

After that, create the certificate as a **DNS** certificate (or enable **Use DNS Challenge**). DNS-01 works for
wildcard domains and for servers whose port 80 is not reachable.

## Other ACME servers

| Variable | Effect |
| --- | --- |
| `LE_STAGING=true` | Use the Let's Encrypt staging directory (untrusted test certificates, higher rate limits) |
| `LE_SERVER=<url>` | Use any other ACME directory URL, e.g. a private step-ca. Takes precedence over `LE_STAGING`. |
| `ACME_TIMEOUT=<seconds>` | How long to wait for the first certificate when creating or renewing (default 180) |

## Troubleshooting

- The error from Angie is shown when creating or renewing fails. Angie also logs ACME errors to
  the **Angie / ACME** log in the log viewer (`/data/logs/fallback_error.log`).
- `The server could not connect to validation target`: Let's Encrypt can't reach port 80 of the domain.
  Check the DNS records, port forwarding and firewall.
- DNS-01 fails with `NXDOMAIN` or a timeout: check the NS delegation with
  `dig NS _acme-challenge.example.com` and that UDP port 53 is reachable.
- Let's Encrypt rate limits apply: test with `LE_STAGING=true` first if you are experimenting.
