## Ayuda de Certificados

Los certificados de Let's Encrypt los solicita y renueva el módulo ACME integrado de Angie.
Siempre usan una clave ECDSA P-384 y se renuevan automáticamente unos 30 días antes
de que caduquen.

### Certificado HTTP

Un certificado validado por HTTP significa que los servidores de Let's Encrypt
intentarán acceder a tus dominios a través de HTTP (¡no HTTPS!) en el puerto 80 y, si tienen éxito,
emitirán tu certificado. Angie responde a estas solicitudes por sí mismo.

Para este método, tu(s) dominio(s) deben apuntar a este servidor y el puerto 80 debe ser
accesible desde internet. No necesitas crear antes un _Host Proxy_, y los hosts que
fuerzan HTTPS siguen funcionando.

Este proceso _no_ admite dominios comodín.

### Certificado DNS

Un certificado validado por DNS lo confirma el servidor DNS integrado de Angie, por lo que
no se necesita una cuenta ni claves API de un proveedor de DNS. Delega el subdominio
`_acme-challenge` de cada dominio a este servidor con un registro NS y asegúrate de que
el puerto UDP 53 de este servidor sea accesible desde internet.

No necesitas tener un _Host Proxy_ creado antes de solicitar este tipo de certificado.
Tampoco necesitas tener tu _Host Proxy_ configurado para acceso HTTP.

Este proceso _sí_ admite dominios comodín.

### Certificado Personalizado

Usa esta opción para cargar tu propio Certificado SSL, proporcionado por tu propia
Autoridad de Certificación.
