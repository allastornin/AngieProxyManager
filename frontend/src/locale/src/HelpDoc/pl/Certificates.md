## Pomoc dotycząca certyfikatów

Certyfikaty Let's Encrypt są zamawiane i odnawiane przez wbudowany moduł ACME Angie. Zawsze używają klucza ECDSA P-384 i są automatycznie odnawiane około 30 dni przed wygaśnięciem.

### Certyfikat HTTP

Certyfikat weryfikowany przez HTTP oznacza, że serwery Let's Encrypt będą próbowały połączyć się z twoimi domenami przez HTTP (nie HTTPS!) na porcie 80 i jeśli się to powiedzie, wydadzą twój certyfikat. Angie sam odpowiada na te żądania.

W przypadku tej metody twoje domeny muszą wskazywać na ten serwer, a port 80 musi być dostępny z internetu. Nie musisz wcześniej tworzyć Hosta proxy, a hosty wymuszające HTTPS nadal działają.

Ten proces nie obsługuje domen wieloznacznych (wildcard).

### Certyfikat DNS

Certyfikat weryfikowany przez DNS jest potwierdzany przez wbudowany serwer DNS Angie, więc nie potrzebujesz konta ani kluczy API u dostawcy DNS. Deleguj subdomenę `_acme-challenge` każdej domeny na ten serwer za pomocą rekordu NS i upewnij się, że port UDP 53 tego serwera jest dostępny z internetu.

Nie musisz mieć utworzonego Hosta proxy przed wystąpieniem o ten typ certyfikatu. Nie musisz również mieć skonfigurowanego Hosta proxy do dostępu przez HTTP.

Ten proces obsługuje domeny wieloznaczne (wildcard).

### Własny certyfikat

Użyj tej opcji, aby przesłać własny certyfikat SSL, dostarczony przez twój własny urząd certyfikacji.
