## Pomoc s certifikáty

Certifikáty Let's Encrypt získává a obnovuje vestavěný modul ACME serveru Angie. Vždy
používají klíč ECDSA P-384 a obnovují se automaticky přibližně 30 dní před
vypršením platnosti.

### Certifikát HTTP

Certifikát ověřený prostřednictvím protokolu HTTP znamená, že servery Let's Encrypt se
pokusí připojit k vašim doménám přes protokol HTTP (nikoli HTTPS!) na portu 80 a v případě
úspěchu vydají váš certifikát. Na tyto požadavky odpovídá přímo Angie.

Pro tuto metodu musí vaše domény směřovat na tento server a port 80 musí být
dostupný z internetu. _Proxy Host_ není potřeba vytvářet předem a hosty
s vynuceným HTTPS fungují dál.

Tento proces _nepodporuje_ domény se zástupnými znaky.

### Certifikát DNS

Certifikát ověřený DNS potvrzuje vestavěný DNS server Angie, takže není potřeba
účet ani API klíče u poskytovatele DNS. Delegujte subdoménu `_acme-challenge` každé
domény na tento server pomocí záznamu NS a ujistěte se, že UDP port 53 tohoto
serveru je dostupný z internetu.

Před požádáním o tento typ certifikátu není potřeba vytvořit _Proxy Host_.
Není také potřeba mít _Proxy Host_ nakonfigurovaný pro přístup HTTP.

Tento proces _podporuje_ domény se zástupnými znaky.

### Vlastní certifikát

Tuto možnost použijte na nahrání vlastního SSL certifikátu, který vám poskytla vaše
certifikační autorita.
