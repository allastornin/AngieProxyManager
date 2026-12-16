## Sertifika Yardımı

Let's Encrypt sertifikaları Angie'nin yerleşik ACME modülü tarafından talep edilir ve yenilenir.
Her zaman ECDSA P-384 anahtarı kullanırlar ve süreleri dolmadan yaklaşık 30 gün önce otomatik olarak yenilenirler.

### HTTP Sertifikası

Bir HTTP doğrulanmış sertifika, Let's Encrypt sunucularının
alan adlarınıza HTTP (HTTPS değil!) üzerinden 80 numaralı porttan ulaşmaya çalışacağı ve başarılı olursa,
sertifikanızı verecekleri anlamına gelir. Bu isteklere Angie'nin kendisi yanıt verir.

Bu yöntem için alan adlarınız bu sunucuyu göstermeli ve 80 numaralı port internetten erişilebilir olmalıdır. Önceden bir _Proxy Host_ oluşturmanıza gerek yoktur ve HTTPS'i zorunlu kılan host'lar çalışmaya devam eder.

Bu işlem joker karakter alan adlarını _desteklemez_.

### DNS Sertifikası

Bir DNS doğrulanmış sertifika, Angie'nin yerleşik DNS sunucusu tarafından onaylanır; bu nedenle DNS sağlayıcı hesabına veya API anahtarlarına gerek yoktur. Her alan adının `_acme-challenge` alt alan adını bir NS kaydıyla bu sunucuya devredin ve bu sunucunun UDP 53 numaralı portunun internetten erişilebilir olduğundan emin olun.

Bu tür bir sertifika talep etmeden önce bir _Proxy Host_ oluşturulmasına gerek yoktur. Ayrıca _Proxy Host_'unuzun HTTP erişimi için yapılandırılmasına da gerek yoktur.

Bu işlem joker karakter alan adlarını _destekler_.

### Özel Sertifika

Kendi Sertifika Otoriteniz tarafından sağlanan kendi SSL Sertifikanızı yüklemek için bu seçeneği kullanın.
