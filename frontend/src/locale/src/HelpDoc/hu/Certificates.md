## Tanúsítványok súgó

A Let's Encrypt tanúsítványokat az Angie beépített ACME modulja igényli és újítja meg. Mindig ECDSA P-384 kulcsot használnak, és lejáratuk előtt körülbelül 30 nappal automatikusan megújulnak.

### HTTP tanúsítvány

A HTTP érvényes tanúsítvány azt jelenti, hogy a Let's Encrypt szerverek megpróbálják elérni a domaineket HTTP-n keresztül (nem HTTPS-en!) a 80-as porton, és ha sikerül, kiállítják a tanúsítványt. Ezekre a kérésekre maga az Angie válaszol.

Ehhez a módszerhez a domain(ek)nek erre a szerverre kell mutatniuk, és a 80-as portnak elérhetőnek kell lennie az internetről. Nem kell előre _Proxy Kiszolgáló_-t létrehoznod, és a HTTPS-t kikényszerítő kiszolgálók továbbra is működnek.

Ez a folyamat _nem_ támogatja a helyettesítő karakteres domaineket.

### DNS tanúsítvány

A DNS érvényes tanúsítványt az Angie beépített DNS szervere igazolja, így nincs szükség DNS szolgáltatói fiókra vagy API kulcsokra. Delegáld minden domain `_acme-challenge` aldomainjét erre a szerverre egy NS rekorddal, és győződj meg róla, hogy a szerver 53-as UDP portja elérhető az internetről.

Nem szükséges előzetesen _Proxy Kiszolgáló_-t létrehozni az ilyen típusú tanúsítvány igényléséhez. Nem is kell a _Proxy Kiszolgáló_-t HTTP hozzáférésre konfigurálni.

Ez a folyamat _támogatja_ a helyettesítő karakteres domaineket.

### Egyéni tanúsítvány

Ezt az opciót használd a saját SSL tanúsítvány feltöltéséhez, amelyet a saját tanúsítványkibocsátód biztosított.
