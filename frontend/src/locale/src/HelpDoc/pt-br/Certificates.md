## Ajuda sobre Certificados

Os certificados Let's Encrypt são solicitados e renovados pelo módulo ACME integrado do Angie.
Eles sempre usam uma chave ECDSA P-384 e são renovados automaticamente cerca de 30 dias antes
de expirarem.

### Certificado HTTP

Um certificado validado por HTTP significa que os servidores do Let's Encrypt
tentarão acessar seus domínios via HTTP (não HTTPS!) na porta 80 e, se conseguirem,
emitirão o seu certificado. O próprio Angie responde a essas requisições.

Para este método, o(s) seu(s) domínio(s) precisa(m) apontar para este servidor e a porta 80
precisa estar acessível pela internet. Não é necessário criar um _Proxy Host_ antes, e os hosts
que forçam HTTPS continuam funcionando.

Este processo _não_ suporta domínios curinga (wildcard).

### Certificado DNS

Um certificado validado por DNS é confirmado pelo servidor DNS integrado do Angie, então não é
preciso ter conta nem chaves de API de um provedor de DNS. Delegue o subdomínio `_acme-challenge`
de cada domínio para este servidor com um registro NS e verifique se a porta UDP 53 deste servidor
está acessível pela internet.

Não é necessário ter um _Proxy Host_ criado antes de solicitar este tipo de
certificado. Também não é necessário que o seu _Proxy Host_ esteja configurado para acesso via HTTP.

Este processo _suporta_ domínios curinga (wildcard).

### Certificado Personalizado

Use esta opção para enviar o seu próprio Certificado SSL, fornecido pela sua própria
Autoridade Certificadora.
