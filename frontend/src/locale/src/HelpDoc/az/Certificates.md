## Sertifikatlar üzrə kömək

Let's Encrypt sertifikatları Angie-nin daxili ACME modulu tərəfindən sorğulanır və yenilənir. Onlar həmişə
ECDSA P-384 açarından istifadə edir və müddəti bitməzdən təxminən 30 gün əvvəl avtomatik yenilənir.

### HTTP Sertifikatı

HTTP ilə doğrulanmış sertifikat o deməkdir ki, Let's Encrypt serverləri domenlərinizə
HTTP (HTTPS deyil!) üzərindən 80-ci portda çatmağa cəhd edəcək və uğurlu olarsa sertifikatınızı verəcək.
Bu sorğulara Angie özü cavab verir.

Bu üsul üçün domen(lər)iniz bu serverə yönləndirilməli və 80-ci port internetdən əlçatan olmalıdır.
Əvvəlcədən _Proksi Host_ yaratmağınıza ehtiyac yoxdur, HTTPS-i məcburi edən hostlar isə işləməyə davam edir.

Bu proses wildcard domenləri dəstəkləmir.

### DNS Sertifikatı

DNS ilə doğrulanmış sertifikat Angie-nin daxili DNS serveri tərəfindən təsdiqlənir, buna görə DNS provayderi
hesabı və ya API açarları tələb olunmur. Hər domenin `_acme-challenge` subdomenini NS qeydi ilə bu serverə
həvalə edin və bu serverin UDP 53 portunun internetdən əlçatan olduğuna əmin olun.

Bu tip sertifikatı sorğulamazdan əvvəl _Proksi Host_ yaratmağınıza ehtiyac yoxdur. Həmçinin
_Proksi Host_-unuzun HTTP girişi üçün konfiqurasiya edilməsinə də ehtiyac yoxdur.

Bu proses wildcard domenləri dəstəkləyir.

### Fərdi sertifikat

Öz Sertifikat Səlahiyyətinizin verdiyi öz SSL Sertifikatınızı yükləmək üçün bu seçimdən istifadə edin.
