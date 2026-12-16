## Pomoc s certifikátmi

Certifikáty Let's Encrypt získava a obnovuje vstavaný modul ACME servera Angie. Vždy
používajú kľúč ECDSA P-384 a obnovujú sa automaticky približne 30 dní pred
uplynutím platnosti.

### Certifikát HTTP

Certifikát overený protokolom HTTP znamená, že servery Let's Encrypt sa
pokúsia pripojiť k vašim doménam cez protokol HTTP (nie HTTPS!) na porte 80 a v prípade
úspechu vydajú váš certifikát. Na tieto požiadavky odpovedá priamo Angie.

Pre túto metódu musia vaše domény smerovať na tento server a port 80 musí byť
dostupný z internetu. _Proxy Host_ netreba vytvárať vopred a hosty
s vynúteným HTTPS naďalej fungujú.

Tento proces _nepodporuje_ domény s divokými kartami.

### Certifikát DNS

Certifikát overený DNS potvrdzuje vstavaný DNS server Angie, takže nie je potrebný
účet ani API kľúče u poskytovateľa DNS. Delegujte subdoménu `_acme-challenge` každej
domény na tento server pomocou záznamu NS a uistite sa, že UDP port 53 tohto
servera je dostupný z internetu.

Pred požiadaním o tento typ certifikátu nie je potrebné vytvoriť _Proxy Host_.
Tiež nie je potrebné mať _Proxy Host_ nakonfigurovaný pre prístup HTTP.

Tento proces _podporuje_ domény s divokými kartami.

### Vlastný certifikát

Túto možnosť použite na nahratie vlastného SSL certifikátu, ktorý vám poskytla vaša
certifikačná autorita.
