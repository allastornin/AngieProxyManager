## Hilfe zu Zertifikaten

Let's Encrypt-Zertifikate werden vom integrierten ACME-Modul von Angie angefordert und
erneuert. Sie verwenden immer einen ECDSA P-384-Schlüssel und werden etwa 30 Tage vor
Ablauf automatisch erneuert.

### HTTP-Zertifikat

Ein HTTP-validiertes Zertifikat bedeutet, dass Let's Encrypt-Server
versuchen, Ihre Domains über HTTP (nicht HTTPS!) auf Port 80 zu erreichen, und wenn dies erfolgreich ist,
stellen sie Ihr Zertifikat aus. Angie beantwortet diese Anfragen selbst.

Für diese Methode müssen Ihre Domain(s) auf diesen Server zeigen und Port 80 muss aus dem
Internet erreichbar sein. Sie müssen nicht zuerst einen _Proxy-Host_ erstellen, und Hosts mit
erzwungenem HTTPS funktionieren weiterhin.

Dieser Prozess unterstützt keine Wildcard-Domains.

### DNS-Zertifikat

Ein DNS-validiertes Zertifikat wird vom integrierten DNS-Server von Angie bestätigt, daher
werden weder ein Konto noch API-Schlüssel bei einem DNS-Provider benötigt. Delegieren Sie die
Subdomain `_acme-challenge` jeder Domain per NS-Eintrag an diesen Server und stellen Sie sicher,
dass UDP-Port 53 dieses Servers aus dem Internet erreichbar ist.

Sie müssen vor der Beantragung dieser Art von Zertifikat keinen _Proxy-Host_ erstellen.
Sie müssen Ihren _Proxy-Host_ auch nicht für den HTTP-Zugriff konfigurieren.

Dieser Prozess unterstützt Wildcard-Domains.

### Benutzerdefiniertes Zertifikat

Verwenden Sie diese Option, um Ihr eigenes SSL-Zertifikat hochzuladen, das Ihnen von Ihrer eigenen
Zertifizierungsstelle bereitgestellt wurde.
