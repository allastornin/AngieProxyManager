## Certificaten Hulp

Let's Encrypt certificaten worden aangevraagd en verlengd door de ingebouwde ACME-module
van Angie. Ze gebruiken altijd een ECDSA P-384 sleutel en worden ongeveer 30 dagen voor
het verlopen automatisch verlengd.

### HTTP Certificaat

Een HTTP gevalideerd certificaat betekent dat Let's Encrypt servers
zullen proberen jouw domeinen over HTTP (niet HTTPS!) op poort 80 te bereiken en als dat lukt, zal
jouw certificaat worden uitgegeven. Angie beantwoordt deze verzoeken zelf.

Voor deze methode moeten jouw domein(en) naar deze server wijzen en moet poort 80
bereikbaar zijn vanaf internet. Je hoeft niet eerst een _Proxy Host_ aan te maken, en
hosts die HTTPS afdwingen blijven gewoon werken.

Dit proces ondersteunt geen domeinen met wildcards.

### DNS Certificaat

Een DNS gevalideerd certificaat wordt bevestigd door de ingebouwde DNS-server van Angie,
dus je hebt geen account of API-sleutels bij een DNS Provider nodig. Delegeer het
subdomein `_acme-challenge` van elk domein met een NS-record naar deze server en zorg
dat UDP-poort 53 van deze server bereikbaar is vanaf internet.

Je hebt geen _Proxy Host_ nodig om dit soort certificaat aan te vragen. Je hebt dus
geen HTTP _Proxy Host_ nodig.

Dit proces ondersteunt _wel_ domeinen met wildcards.

### Aangepast Certificaat

Gebruik deze optie om jouw eigen SSL Certificaat te uploaden, zoals
geleverd door jouw eigen Certificate Authority.
