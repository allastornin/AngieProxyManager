## Certificates Help

Let's Encrypt certificates are requested and renewed by Angie's built-in ACME
module. They always use an ECDSA P-384 key and are renewed automatically about
30 days before they expire.

### HTTP Certificate

A HTTP validated certificate means Let's Encrypt servers will
attempt to reach your domains over HTTP (not HTTPS!) on port 80 and if successful,
they will issue your certificate. Angie answers these requests itself.

For this method, your domain(s) must point to this server and port 80 must be
reachable from the internet. You do not need to create a _Proxy Host_ first, and
hosts that force HTTPS keep working.

This process _does not_ support wildcard domains.

### DNS Certificate

A DNS validated certificate is confirmed by Angie's built-in DNS server, so no
DNS provider account or API keys are needed. Delegate the `_acme-challenge`
subdomain of every domain to this server with an NS record, and make sure UDP
port 53 of this server is reachable from the internet.

You do not need a _Proxy Host_ to be created prior to requesting this type of
certificate. Nor do you need to have your _Proxy Host_ configured for HTTP access.

This process _does_ support wildcard domains.

### Custom Certificate

Use this option to upload your own SSL Certificate, as provided by your own
Certificate Authority.
