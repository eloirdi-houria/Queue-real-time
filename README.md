## Auteur - Houria El Oirdi - Développeuse Symfony, Angular, node.js

# Borne + Écran TV — Application de File d'Attente en Temps Réel

Application de démonstration pour la gestion de file d'attente en temps réel, développée pour un hôpital, avec Borne : une **borne d'accueil** (`Borne`) génère les tickets et un **écran salle d'attente** (`TV`) affiche les tickets en direct sur **3 colonnes** (**En attente**, **En cours d'appel**, **Terminés**).

---

## Architecture

| Service | Stack | Rôle | Port |
| :--- | :--- | :--- | :--- |
| **Frontend** | Angular, Bootstrap 5, SCSS | Interface de la borne (`/borne`) et écran salle d'attente (`/tv`) | `4201` *(ou port libre ex. `65133`)* |
| **Backend** | Symfony, Doctrine ORM, SQLite | API REST (`tickets`, `call-next`), gestion des statuts et publication Mercure | `8100` |
| **Temps réel** | Mercure Hub (`mercure.exe` / Caddy) | Diffusion instantanée via `EventSource` (SSE), avec fallback polling toutes les 10s | `3002` |
| **Impression** | Microservice Node.js | Impression des tickets (avec gestion du mode secours si l'imprimante est indisponible) | `3001` |

---

## Fonctionnalités

- **Sur la borne (`/borne`) :**
  - Popup 1 : choix du motif (**Consultation** ou **Contrôle**).
  - Popup 2 : choix du paiement (**TPE** ou **Payer à la caisse**).
  - Si **TPE** est choisi : affichage d'un message d'erreur indiquant que le TPE est indisponible.
  - Si **Payer à la caisse** est choisi : création du ticket et affichage du reçu (avec alerte invitant à prendre le numéro en photo si l'imprimante est indisponible).
- **Sur l'écran TV (`/tv`) :**
  - Affichage réparti en **3 colonnes** : **En attente** (`WAITING`), **En cours d'appel** (`CALLED`) et **Terminés** (`DONE`).
  - Bouton **« Appeler suivant »** pour clôturer le ticket en cours et appeler le prochain ticket en attente.
  - Connexion temps réel **Mercure** avec indicateur d'état et fallback automatique toutes les 10 secondes.

---

*- *"## Démonstration"__
*- *"### Screenshots"__

*- *"Borne"__
![Borne](secreenshots/borne.png)

*- *"TV"__
![TV](secreenshots/tv.png)

*- *"### Vidéo"__
 [Voir la démonstration vidéo](https://github.com/eloirdi-houria/Queue-real-time/releases/download/v1.0.0/Queue.real.time.demo.video.mp4)
## Installation et démarrage en local

### 1. Backend Symfony (WSL2)

Pour éviter la lenteur d'accès disque entre WSL2 et Windows, le projet backend est exécuté dans l'environnement natif Linux (`~/`), avec une base SQLite locale et un timeout HTTP plafonné à `1.5s` :

```bash
mkdir -p ~/queue-backend-demo
cp -r backend-symfony/* ~/queue-backend-demo/
cp backend-symfony/.env ~/queue-backend-demo/
cd ~/queue-backend-demo

echo 'DATABASE_URL="sqlite:///%kernel.project_dir%/var/data.db"' > .env.local
php bin/console doctrine:schema:create
php bin/console cache:clear

```

Démarrer le serveur PHP multi-workers avec l'IP Windows détectée dynamiquement pour Mercure :

```bash
WIN_IP=$(ip route show default | awk '{print $3}')
MERCURE_URL="http://${WIN_IP}:3002/.well-known/mercure" PHP_CLI_SERVER_WORKERS=4 php -S 0.0.0.0:8100 -t public

```

### 2. Frontend Angular (PowerShell)

```powershell
cd frontend-angular
npm install
ng serve --port 4201

```

* **Borne :** `http://localhost:4201/borne`
* **Écran TV :** `http://localhost:4201/tv`

### 3. Hub Mercure (PowerShell)

Configuration dans `mercure-hub/Caddyfile.demo` :

```caddyfile
{
    auto_https off
}

:3002 {
    mercure {
        protocol_version_compatibility 8
        publisher_jwt !ChangeThisMercureHubJWTSecretKey!
        subscriber_jwt !ChangeThisMercureHubJWTSecretKey!
        cors_origins http://localhost:4201 http://localhost:65133
        anonymous
    }
}

```

Lancer Mercure :

```powershell
cd mercure-hub
.\mercure.exe run --config Caddyfile.demo

```

### 4. Microservice d'impression Node.js (PowerShell)

```powershell
cd realtime-node
npm install
.\server.bat

```

### Réinitialiser les données de démo

```bash
php bin/console dbal:run-sql "DELETE FROM ticket; DELETE FROM sqlite_sequence WHERE name='ticket';"

```

```