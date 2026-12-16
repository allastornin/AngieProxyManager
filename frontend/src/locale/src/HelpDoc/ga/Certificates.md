## Cabhair le Deimhnithe

Iarrann agus athnuann modúl ACME ionsuite Angie teastais Let's Encrypt. Úsáideann siad eochair ECDSA P-384 i gcónaí agus athnuaitear go huathoibríoch iad timpeall 30 lá sula rachaidh siad in éag.

### Teastas HTTP

Ciallaíonn deimhniú bailíochtaithe HTTP go ndéanfaidh freastalaithe Let's Encrypt iarracht teacht ar do fhearainn thar HTTP (ní HTTPS!) ar phort 80 agus má éiríonn leo, eiseoidh siad do theastas. Freagraíonn Angie féin na hiarratais seo.

Chun an modh seo a úsáid, caithfidh do fhearann(a) pointeáil chuig an bhfreastalaí seo agus caithfidh port 80 a bheith inrochtana ón idirlíon. Ní gá duit _Óstach Proxy_ a chruthú ar dtús, agus leanann óstaigh a chuireann HTTPS i bhfeidhm orthu ag obair.

_Ní thacaíonn_ an próiseas seo le fearainn fiáine.

### Teastas DNS

Deimhníonn freastalaí DNS ionsuite Angie teastas bailíochtaithe DNS, mar sin níl cuntas ná eochracha API ó sholáthraí DNS ag teastáil. Tarmligh fofhearann `_acme-challenge` gach fearainn chuig an bhfreastalaí seo le taifead NS, agus cinntigh go bhfuil port UDP 53 an fhreastalaí seo inrochtana ón idirlíon.

Ní gá duit _Óstach Proxy_ a chruthú sula n-iarrann tú an cineál seo teastais. Ní gá duit do _Óstach Proxy_ a chumrú le haghaidh rochtana HTTP ach an oiread.

_Tacaíonn_ an próiseas seo le fearainn fiáine.

### Teastas Saincheaptha

Úsáid an rogha seo chun do Theastas SSL féin a uaslódáil, mar a sholáthraíonn d'Údarás Deimhnithe féin é.
