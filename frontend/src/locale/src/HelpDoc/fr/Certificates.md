## Aide concernant les certificats

Les certificats Let's Encrypt sont demandés et renouvelés par le module ACME intégré d'Angie. Ils utilisent toujours une clé ECDSA P-384 et sont renouvelés automatiquement environ 30 jours avant leur expiration.

### Certificat HTTP

Un certificat HTTP validé signifie que les serveurs de Let's Encrypt tenteront d'accéder à vos domaines via HTTP (et non HTTPS !) sur le port 80. En cas de succès, ils émettront votre certificat. Angie répond lui-même à ces requêtes.

Pour cette méthode, votre ou vos domaines doivent pointer vers ce serveur et le port 80 doit être accessible depuis Internet. Il n'est pas nécessaire de créer un Hôte Proxy au préalable, et les hôtes qui forcent HTTPS continuent de fonctionner.

Ce processus ne prend pas en charge les domaines génériques.

### Certificat DNS

Un certificat DNS validé est confirmé par le serveur DNS intégré d'Angie : aucun compte ni clé d'API chez un fournisseur DNS n'est nécessaire. Déléguez le sous-domaine `_acme-challenge` de chaque domaine à ce serveur avec un enregistrement NS, et assurez-vous que le port UDP 53 de ce serveur est accessible depuis Internet.

Il n'est pas nécessaire de créer un Hôte Proxy avant de demander ce type de certificat.

Il n'est pas non plus nécessaire de configurer votre Hôte Proxy pour l'accès HTTP.

Ce processus prend en charge les domaines génériques.

### Certificat personnalisé

Utilisez cette option pour importer votre propre certificat SSL, fourni par votre autorité de certification.
