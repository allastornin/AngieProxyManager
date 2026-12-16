## Guida sui Certificati

I certificati Let's Encrypt vengono richiesti e rinnovati dal modulo ACME integrato di Angie. Usano sempre una chiave ECDSA P-384 e vengono rinnovati automaticamente circa 30 giorni prima della scadenza.

### Certificato HTTP

Un certificato convalidato HTTP significa che i server Let's Encrypt tenteranno di raggiungere i tuoi domini tramite HTTP (non HTTPS!) sulla porta 80 e, in caso di esito positivo, emetteranno il tuo certificato. Angie risponde direttamente a queste richieste.

Per questo metodo, i tuoi domini devono puntare a questo server e la porta 80 deve essere raggiungibile da internet.
Non è necessario creare prima un _Proxy Host_, e gli host che forzano HTTPS continuano a funzionare.

Questo processo _non_ supporta i domini wildcard.

### Certificato DNS

Un certificato convalidato dal DNS viene confermato dal server DNS integrato di Angie, quindi non servono un account né chiavi API di un provider DNS.
Delega il sottodominio `_acme-challenge` di ogni dominio a questo server con un record NS e assicurati che la porta UDP 53 di questo server sia raggiungibile da internet.

Non è necessario creare un _Proxy Host_ prima di richiedere questo tipo di certificato. Non è nemmeno necessario configurare il tuo _proxy host_ per l'accesso HTTP.

Questo processo _supporta_ i domini wildcard.

### Certificato personalizzato

Utilizza questa opzione per caricare il tuo certificato SSL, fornito dalla tua autorità di certificazione.
