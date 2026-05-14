#  Bibliothèque Numérique avec Système de Recommandation

##  Présentation

Application de gestion de bibliothèque basée sur une architecture **microservices conteneurisée**, intégrant un **système de recommandation intelligent** basé sur l’historique des emprunts.

Elle permet de :
- Gérer les livres   
- Gérer les utilisateurs   
- Suivre les emprunts   
- Générer des recommandations personnalisées   

---

##  Architecture & Services

| Service            | Port       |
|-------------------|------------|
| Livres            | 3001       |
| Utilisateurs      | 3002       |
| Emprunts          | 3003       |
| Recommandation    | 8000       |
| Frontend          | 80 / 3000  |

---

##  Installation & Lancement

###  Prérequis

- Docker & Docker Compose  
- Python 3.11+  
- DVC  

```bash
pip install dvc dvc-gdrive
```

---

###  Lancer l'application

```bash
# Cloner le projet
git clone https://github.com/ingndiaye/bibliotheque-numerique.git

cd bibliotheque-numerique

# Lancer les services
docker-compose up -d --build
```

###  Accès

- Frontend : http://localhost  
- API Recommandation : http://localhost:8000/docs  

---

##  Base de Données

L’initialisation est **automatique au premier démarrage**.

Le script `init.sql` :
- Insère **150+ livres**
- Crée **220 utilisateurs**
- Génère **950 emprunts**

---

###  Vérification

```bash
docker exec -it bibliotheque_db \
psql -U admin -d bibliotheque \
-c "SELECT COUNT(*) FROM livres;"
```

---

##  Pipeline DVC

###  Initialisation

```bash
dvc init

dvc remote add -d storage gdrive://VOTRE_FOLDER_ID
```

---

###  Pipeline

Le pipeline est défini dans le fichier `dvc.yaml`.

---

###  Exécution

```bash
# Export des données
python scripts/export_loans.py

dvc add data/loans.csv

# Exécution du pipeline
dvc repro

# Affichage des métriques
dvc metrics show
```

---

###  Rôle de `dvc.lock`

Le fichier `dvc.lock` :
- Verrouille les versions exactes (MD5)
- Garantit la **reproductibilité**
- Permet à DVC d’optimiser les exécutions

---

##  Tests des Endpoints

###  Service Livres

```bash
curl http://localhost:3001/livres

curl http://localhost:3001/livres/search?q=intelligence
```

---

###  Service Utilisateurs

```bash
curl http://localhost:3002/utilisateurs

curl http://localhost:3002/utilisateurs/type/Etudiant
```

---

###  Service Emprunts

```bash
curl http://localhost:3003/emprunts

curl -X POST http://localhost:3003/emprunts \
  -H "Content-Type: application/json" \
  -d '{"utilisateur_id":1,"livre_id":5,"date_retour_prevue":"2026-05-28"}'
```

---

###  Service Recommandation

```bash
curl http://localhost:8000/health

curl http://localhost:8000/recommendations/1?n=5

curl -X POST http://localhost:8000/train
```

---

##  Commandes Utiles

###  Docker

```bash
docker-compose up -d
# Démarrer les services

docker-compose down
# Arrêter les services

docker-compose logs -f
# Voir les logs

docker-compose restart recommandation-service
# Redémarrer le service de recommandation
```

---

###  DVC

```bash
dvc repro
# Exécuter le pipeline

dvc metrics show
# Afficher les métriques

dvc metrics diff
# Comparer les versions

dvc push
# Envoyer les données vers le remote
```

---

##  Remarques

- Architecture **scalable et modulaire**
- Compatible **CI/CD**
- Idéal pour projet **Data Engineering + IA**
