## Hjelp om sertifikater

Let's Encrypt‑sertifikater bestilles og fornyes av Angies innebygde ACME‑modul. De bruker
alltid en ECDSA P-384‑nøkkel og fornyes automatisk omtrent 30 dager før de utløper.

### HTTP‑sertifikat

Et HTTP‑validert sertifikat betyr at Let's Encrypt‑serverne vil forsøke å nå
domenene dine over HTTP (ikke HTTPS!) på port 80, og hvis det lykkes, vil de utstede sertifikatet.
Angie svarer selv på disse forespørslene.

For denne metoden må domenet/domenene dine peke til denne serveren, og port 80 må være
tilgjengelig fra internett. Du trenger ikke å opprette en `Proxy‑host` først, og verter som
tvinger HTTPS fortsetter å fungere.

Denne prosessen _støtter ikke_ wildcard‑domener.

### DNS‑sertifikat

Et DNS‑validert sertifikat bekreftes av Angies innebygde DNS‑server, så du trenger verken konto
eller API‑nøkler hos en DNS‑leverandør. Deleger underdomenet `_acme-challenge` for hvert domene
til denne serveren med en NS‑post, og sørg for at UDP‑port 53 på denne serveren er tilgjengelig
fra internett.

Du trenger ikke å ha en `Proxy‑host` opprettet før du ber om denne typen sertifikat. Du trenger heller
ikke at `Proxy‑host` er konfigurert for HTTP‑tilgang.

Denne prosessen _støtter_ wildcard‑domener.

### Egendefinert sertifikat

Bruk dette alternativet for å laste opp ditt eget SSL‑sertifikat, levert av din
egen sertifikatmyndighet (CA).
