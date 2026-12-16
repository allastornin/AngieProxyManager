## Sertifikaatide abi

Let's Encrypti sertifikaate taotleb ja uuendab Angie sisseehitatud ACME-moodul. Need kasutavad alati ECDSA P-384 võtit ja uuenevad automaatselt umbes 30 päeva enne aegumist.

### HTTP-sertifikaat

HTTP-ga kinnitatud sertifikaadi puhul üritavad Let's Encrypti serverid su domeenidele ligi saada HTTP kaudu (mitte HTTPS!) pordil 80 ja õnnestumise korral väljastavad sertifikaadi. Neile päringutele vastab Angie ise.

Selleks peavad su domeenid osutama sellele serverile ja port 80 peab olema internetist kättesaadav. Puhverserverit pole vaja eelnevalt luua ning HTTPS-i nõudvad hostid töötavad edasi.

Metamärgid (wildcard) selle meetodiga ei tööta.

### DNS-sertifikaat

DNS-iga kinnitatud sertifikaadi kinnitab Angie sisseehitatud DNS-server, seega pole DNS-teenuse pakkuja kontot ega API-võtmeid vaja. Delegeeri iga domeeni alamdomeen `_acme-challenge` NS-kirjega sellele serverile ja veendu, et selle serveri UDP-port 53 on internetist kättesaadav.

Puhverserverit enne taotlust looma ei pea. HTTP-ligipääsu ka ei nõuta.

See meetod toetab metamärke.

### Kohandatud sertifikaat

Siia saad üles laadida oma SSL-sertifikaadi, mille on väljastanud sinu sertifitseerija.
