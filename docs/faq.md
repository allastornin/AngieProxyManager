# FAQ

## Do I have to use Docker?

Yes, APM is only distributed as a Docker image. It pins the Angie version and its modules, and the
container layout is what the backend expects.

## Which key type do certificates use?

Let's Encrypt certificates always use an ECDSA P-384 key. It is supported by all current browsers
and operating systems. If you need an RSA certificate for a very old client, obtain it elsewhere
and upload it as a custom certificate.

## Do I need API keys of my DNS provider for wildcard certificates?

No. Delegate `_acme-challenge.<domain>` to the APM server with an NS record once and publish UDP
port 53. See [DNS-01](certificates.md#dns-01-dns-certificate-wildcards).

## Do certificates get renewed when the backend is stopped or broken?

Yes. Renewal is done by Angie itself, 30 days before expiry.

## Can I run it on a Raspberry Pi?

Yes, on a 64-bit OS. Images are built for `amd64` and `arm64`.

## After adding username/password access control to a proxy host I can't log in to the proxied app.

Access lists with users send credentials in the `Authorization` header with every request. If the
proxied application also uses this header for its own login, the two logins conflict: a request
can carry only one `Authorization` header
([RFC 9110](https://www.rfc-editor.org/rfc/rfc9110#section-11.6.2)). Use either the access list or
the application's own login, not both.
