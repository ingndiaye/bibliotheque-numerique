-- Création des tables

-- Table des livres
CREATE TABLE IF NOT EXISTS livres (
    id SERIAL PRIMARY KEY,
    titre VARCHAR(200) NOT NULL,
    auteur VARCHAR(100) NOT NULL,
    isbn VARCHAR(13) UNIQUE NOT NULL,
    categorie VARCHAR(50) NOT NULL,
    annee_publication INTEGER,
    quantite INTEGER DEFAULT 1,
    editeur VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS utilisateurs (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    type VARCHAR(20) CHECK (type IN ('Etudiant', 'Professeur', 'Personnel')) NOT NULL,
    adresse TEXT,
    telephone VARCHAR(20),
    date_inscription DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des emprunts
CREATE TABLE IF NOT EXISTS emprunts (
    id SERIAL PRIMARY KEY,
    utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE CASCADE,
    livre_id INTEGER REFERENCES livres(id) ON DELETE CASCADE,
    date_emprunt DATE NOT NULL DEFAULT CURRENT_DATE,
    date_retour_prevue DATE NOT NULL,
    date_retour_effective DATE,
    statut VARCHAR(20) DEFAULT 'ACTIF' CHECK (statut IN ('ACTIF', 'RETOURNE', 'EN_RETARD')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index pour les performances
CREATE INDEX idx_emprunts_utilisateur ON emprunts(utilisateur_id);
CREATE INDEX idx_emprunts_livre ON emprunts(livre_id);
CREATE INDEX idx_emprunts_statut ON emprunts(statut);
CREATE INDEX idx_livres_titre ON livres(titre);
CREATE INDEX idx_livres_auteur ON livres(auteur);
CREATE INDEX idx_livres_isbn ON livres(isbn);
CREATE INDEX idx_utilisateurs_email ON utilisateurs(email);

-- Insertion de données de test
INSERT INTO livres (titre, auteur, isbn, categorie, annee_publication, quantite, editeur, description) VALUES
('Intelligence Artificielle', 'Stuart Russell', '9780134610993', 'Informatique', 2020, 5, 'Pearson', 'Référence sur l''IA moderne'),
('Deep Learning', 'Ian Goodfellow', '9780262035613', 'Informatique', 2016, 3, 'MIT Press', 'Fondamentaux du deep learning'),
('Clean Code', 'Robert Martin', '9780132350884', 'Programmation', 2008, 4, 'Prentice Hall', 'Bonnes pratiques de développement'),
('Design Patterns', 'Erich Gamma', '9780201633610', 'Programmation', 1994, 2, 'Addison-Wesley', 'Patrons de conception'),
('The Pragmatic Programmer', 'David Thomas', '9780201616224', 'Programmation', 1999, 3, 'Addison-Wesley', 'Conseils pratiques pour développeurs');

INSERT INTO utilisateurs (nom, email, type, adresse, telephone) VALUES
('Alice Diop', 'alice.diop@dit.sn', 'Etudiant', 'Dakar, Sénégal', '77 123 45 67'),
('Babacar Ndiaye', 'babacar.ndiaye@dit.sn', 'Professeur', 'Dakar, Sénégal', '78 234 56 78'),
('Claire Mendy', 'claire.mendy@dit.sn', 'Etudiant', 'Dakar, Sénégal', '76 345 67 89'),
('David Sow', 'david.sow@dit.sn', 'Personnel', 'Dakar, Sénégal', '70 456 78 90'),
('Fatou Sarr', 'fatou.sarr@dit.sn', 'Etudiant', 'Dakar, Sénégal', '77 567 89 01');

-- Insertion d'emprunts de test
INSERT INTO emprunts (utilisateur_id, livre_id, date_emprunt, date_retour_prevue, date_retour_effective, statut) VALUES
(1, 1, '2026-04-01', '2026-04-15', '2026-04-14', 'RETOURNE'),
(1, 3, '2026-04-10', '2026-04-24', NULL, 'ACTIF'),
(2, 2, '2026-03-15', '2026-03-29', '2026-03-28', 'RETOURNE'),
(2, 4, '2026-04-05', '2026-04-19', NULL, 'ACTIF'),
(3, 1, '2026-04-12', '2026-04-26', NULL, 'ACTIF'),
(3, 5, '2026-03-20', '2026-04-03', '2026-04-02', 'RETOURNE'),
(4, 3, '2026-04-08', '2026-04-22', '2026-04-21', 'RETOURNE'),
(5, 2, '2026-04-14', '2026-04-28', NULL, 'ACTIF'),
(5, 4, '2026-03-25', '2026-04-08', '2026-04-07', 'RETOURNE');

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_livres_updated_at BEFORE UPDATE ON livres FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_utilisateurs_updated_at BEFORE UPDATE ON utilisateurs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_emprunts_updated_at BEFORE UPDATE ON emprunts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();