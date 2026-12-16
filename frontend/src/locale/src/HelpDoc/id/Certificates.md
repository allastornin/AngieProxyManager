## Bantuan Sertifikat

Sertifikat Let's Encrypt diminta dan diperpanjang oleh modul ACME bawaan Angie. Sertifikat
selalu menggunakan kunci ECDSA P-384 dan diperpanjang secara otomatis sekitar 30 hari
sebelum kedaluwarsa.

### Sertifikat HTTP

Sertifikat yang divalidasi HTTP berarti server Let's Encrypt akan
mencoba menjangkau domain Anda melalui HTTP (bukan HTTPS!) pada port 80 dan jika berhasil, mereka
akan menerbitkan sertifikat Anda. Angie sendiri yang menjawab permintaan ini.

Untuk metode ini, domain Anda harus mengarah ke server ini dan port 80 harus dapat diakses
dari internet. Anda tidak perlu membuat _Host Proxy_ terlebih dahulu, dan host yang
memaksakan HTTPS tetap berfungsi.

Proses ini _tidak_ mendukung domain wildcard.

### Sertifikat DNS

Sertifikat yang divalidasi DNS dikonfirmasi oleh server DNS bawaan Angie, sehingga akun atau
kunci API penyedia DNS tidak diperlukan. Delegasikan subdomain `_acme-challenge` dari setiap
domain ke server ini dengan record NS, dan pastikan port UDP 53 server ini dapat diakses
dari internet.

Anda tidak perlu membuat _Host Proxy_ sebelum meminta jenis sertifikat ini.
Anda juga tidak perlu mengonfigurasi _Host Proxy_ untuk akses HTTP.

Proses ini _mendukung_ domain wildcard.

### Sertifikat Kustom

Gunakan opsi ini untuk mengunggah Sertifikat SSL Anda sendiri, sebagaimana disediakan oleh
Certificate Authority Anda.
