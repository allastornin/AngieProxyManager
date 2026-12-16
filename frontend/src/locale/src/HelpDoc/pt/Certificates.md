## Ajuda de Certificados

Os certificados Let's Encrypt são pedidos e renovados pelo módulo ACME integrado do Angie.
Usam sempre uma chave ECDSA P-384 e são renovados automaticamente cerca de 30 dias antes
de expirarem.

### Certificado HTTP

Um certificado validado por HTTP significa que os servidores do Let's Encrypt irão
tentar aceder aos teus domínios via HTTP (não HTTPS!) na porta 80 e, se a ligação for bem-sucedida,
emitirão o certificado. É o próprio Angie que responde a estes pedidos.

Para este método, o(s) teu(s) domínio(s) têm de apontar para este servidor e a porta 80 tem de
estar acessível a partir da internet. Não precisas de criar primeiro um *Proxy Host*, e os hosts
que forçam HTTPS continuam a funcionar.

Este processo **não** suporta domínios wildcard.

### Certificado DNS

Um certificado validado por DNS é confirmado pelo servidor DNS integrado do Angie, pelo que não
precisas de conta nem de chaves de API de um fornecedor DNS. Delega o subdomínio `_acme-challenge`
de cada domínio para este servidor com um registo NS e garante que a porta UDP 53 deste servidor
está acessível a partir da internet.

Não é necessário ter um *Proxy Host* criado antes de pedir este tipo de certificado.
Também não é necessário que o *Proxy Host* tenha acesso HTTP configurado.

Este processo **suporta** domínios wildcard.

### Certificado Personalizado

Usa esta opção para carregar o teu próprio Certificado SSL, fornecido pela
tua Autoridade Certificadora.
