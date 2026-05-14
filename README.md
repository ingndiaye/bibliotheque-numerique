```txt
README - Bibliothèque Numérique avec Système de Recommandation

============================================================
PRÉSENTATION
============================================================

Application de gestion de bibliothèque avec système de
recommandation de livres basé sur l’historique des emprunts.

Architecture microservices conteneurisée.

------------------------------------------------------------
Services et ports
------------------------------------------------------------

| Service          | Port      |
|------------------|-----------|
| Livres           | 3001      |
| Utilisateurs     | 3002      |
| Emprunts         | 3003      |
| Recommandation   | 8000      |
| Frontend         | 80 / 3000 |

============================================================
INSTALLATION ET LANCEMENT
============================================================

------------------------------------------------------------
Prérequis
------------------------------------------------------------

- Docker & Docker Compose
- Python 3.11+
- DVC :
    pip install dvc dvc-gdrive

------------------------------------------------------------
Lancer l'application
------------------------------------------------------------

# Cloner et lancer
git clone https://github.com/ingndiaye/bibliotheque-numerique.git

cd bibliotheque-numerique

docker-compose up -d --build

Frontend :
http://localhost

API Recommandation :
http://localhost:8000/docs

============================================================
 BASE DE DONNÉES
============================================================

L’initialisation est automatique au premier démarrage.

Le script init.sql crée les tables et insère :

- 150+ livres
- 220 utilisateurs
- 950 emprunts

------------------------------------------------------------
Vérification
------------------------------------------------------------

docker exec -it bibliotheque_db \
psql -U admin -d bibliotheque \
-c "SELECT COUNT(*) FROM livres;"

============================================================
PIPELINE DVC 
============================================================

------------------------------------------------------------
1. Initialisation
------------------------------------------------------------

dvc init

dvc remote add -d storage gdrive://VOTRE_FOLDER_ID

------------------------------------------------------------
2. Pipeline DVC
------------------------------------------------------------

# dvc.yaml
Le piple est définit dans le fichier dvc.yaml
 
------------------------------------------------------------
3. Exécution du pipeline
------------------------------------------------------------

# Exporter les données depuis PostgreSQL
python scripts/export_loans.py

dvc add data/loans.csv

# Lancer le pipeline
dvc repro

# Voir les métriques
dvc metrics show

------------------------------------------------------------
Rôle de dvc.lock
------------------------------------------------------------

Le fichier dvc.lock verrouille les versions exactes
(MD5) de chaque dépendance et sortie.

Il garantit la reproductibilité complète du pipeline
et permet à DVC de détecter quelles étapes doivent
être réexécutées.

============================================================
TESTS DES ENDPOINTS
============================================================

------------------------------------------------------------
Service Livres
------------------------------------------------------------

curl http://localhost:3001/livres

curl http://localhost:3001/livres/search?q=intelligence

------------------------------------------------------------
Service Utilisateurs
------------------------------------------------------------

curl http://localhost:3002/utilisateurs

curl http://localhost:3002/utilisateurs/type/Etudiant

------------------------------------------------------------
Service Emprunts
------------------------------------------------------------

curl http://localhost:3003/emprunts

curl -X POST http://localhost:3003/emprunts \
  -H "Content-Type: application/json" \
  -d '{"utilisateur_id":1,"livre_id":5,"date_retour_prevue":"2026-05-28"}'

------------------------------------------------------------
Service Recommandation
------------------------------------------------------------

curl http://localhost:8000/health

curl http://localhost:8000/recommendations/1?n=5

curl -X POST http://localhost:8000/train

============================================================
COMMANDES UTILES
============================================================

------------------------------------------------------------
Docker
------------------------------------------------------------

docker-compose up -d
# Démarrer les services

docker-compose down
# Arrêter les services

docker-compose logs -f
# Voir les logs

docker-compose restart recommandation-service
# Redémarrer le service de recommandation

------------------------------------------------------------
DVC
------------------------------------------------------------

# Exécuter le pipeline
dvc repro

# Afficher les métriques
dvc metrics show

# Comparer les versions
dvc metrics diff

# Envoyer les données vers le remote DVC
dvc push 
```
