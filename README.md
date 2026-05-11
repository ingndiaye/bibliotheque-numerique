# Bibliothèque Numérique avec Système de Recommandation

## Architecture du projet



## Prérequis

- Docker & Docker Compose
- Python 3.9+
- Node.js 18+
- DVC (Data Version Control)

## Installation

### 1. Cloner le projet
```bash
git clone https://github.com/ingndiaye/bibliotheque-numerique.git
cd bibliotheque-numerique


# 1. Cloner ou créer le projet
mkdir bibliotheque-numerique
cd bibliotheque-numerique

# 2. Copier tous les fichiers ci-dessus

# 3. Initialiser Git
git init
git add .
git commit -m "Initial commit"

# 4. Initialiser DVC
dvc init
git add .dvc
git commit -m "Initialize DVC"

# 5. Configurer remote DVC (Google Drive)
dvc remote add -d storage gdrive://VOTRE_FOLDER_ID_GOOGLE_DRIVE
git add .dvc/config
git commit -m "Add DVC remote"

# 6. Lancer avec Docker Compose
docker-compose up --build

# 7. Accéder à l'application
# Frontend: http://localhost
# API Livres: http://localhost:3001
# API Utilisateurs: http://localhost:3002
# API Emprunts: http://localhost:3003
# API Recommandation: http://localhost:8000/docs

# 8. Lancer le pipeline DVC
dvc repro

# 9. Versionner les données
dvc add data/loans.csv
dvc add models/model.pkl
git add data/loans.csv.dvc models/model.pkl.dvc
git commit -m "Version data and model"

# 10. Pousser vers DVC remote
dvc push