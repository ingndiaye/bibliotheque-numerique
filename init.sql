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

-- ============================================
-- INSERTION DE 150+ LIVRES
-- ============================================

-- Informatique / Programmation (50 livres)
DO $$
DECLARE
    i INTEGER;
    categories TEXT[] := ARRAY['Informatique', 'Programmation', 'Intelligence Artificielle', 'Réseaux', 'Base de Données', 'Mathématiques', 'Physique', 'Gestion', 'Marketing', 'Droit'];
    titres_informatique TEXT[] := ARRAY[
        'Algorithmique Avancée', 'Structures de Données', 'Complexité Algorithmique', 'Programmation Orientée Objet',
        'Langage Python', 'Langage Java', 'Langage C++', 'Langage JavaScript', 'Langage Go', 'Langage Rust',
        'Développement Web Full Stack', 'React.js', 'Angular', 'Vue.js', 'Node.js', 'Django', 'Spring Boot',
        'Sécurité Informatique', 'Cybersécurité', 'Cryptographie', 'Blockchain', 'Cloud Computing',
        'AWS', 'Azure', 'Google Cloud', 'DevOps', 'CI/CD', 'Docker', 'Kubernetes'
    ];
    auteurs TEXT[] := ARRAY[
        'Jean Dupont', 'Marie Sow', 'Amadou Diop', 'Fatima Diallo', 'Claire Mendy',
        'David Diop', 'Sophie Ndiaye', 'Mamadou Fall', 'Aissatou Ba', 'Ibrahima Sarr',
        'Lucien Mendy', 'Oumy Gueye', 'Cheikh Diouf', 'Ndeye Thiam', 'Papa Seck'
    ];
    editeurs TEXT[] := ARRAY['Dunod', 'Eyrolles', 'O''Reilly', 'Pearson', 'MIT Press', 'Springer', 'Wiley', 'Cambridge Press'];
    categories_list TEXT[] := ARRAY['Informatique', 'Programmation', 'Intelligence Artificielle', 'Réseaux', 'Base de Données'];
BEGIN
    -- 50 livres d'informatique
    FOR i IN 1..50 LOOP
        INSERT INTO livres (titre, auteur, isbn, categorie, annee_publication, quantite, editeur) VALUES (
            titres_informatique[1 + ((i-1) % array_length(titres_informatique, 1))] || ' ' || i,
            auteurs[1 + ((i-1) % array_length(auteurs, 1))],
            '978' || LPAD((1000000000 + i)::TEXT, 10, '0'),
            categories_list[1 + ((i-1) % array_length(categories_list, 1))],
            2000 + (i % 24),
            1 + (i % 10),
            editeurs[1 + ((i-1) % array_length(editeurs, 1))]
        );
    END LOOP;
END $$;

-- 50 livres de mathématiques et physique
DO $$
DECLARE
    i INTEGER;
    categories_science TEXT[] := ARRAY['Mathématiques', 'Physique', 'Chimie', 'Biologie'];
    titres_science TEXT[] := ARRAY[
        'Calcul Différentiel', 'Algèbre Linéaire', 'Statistiques', 'Probabilités', 'Analyse Numérique',
        'Physique Quantique', 'Mécanique Classique', 'Thermodynamique', 'Électromagnétisme', 'Relativité Générale',
        'Biochimie', 'Génétique', 'Neurosciences', 'Écologie', 'Biologie Moléculaire'
    ];
BEGIN
    FOR i IN 1..50 LOOP
        INSERT INTO livres (titre, auteur, isbn, categorie, annee_publication, quantite, editeur) VALUES (
            titres_science[1 + ((i-1) % array_length(titres_science, 1))] || ' - Tome ' || (1 + (i % 5)),
            CASE (i % 7)
                WHEN 0 THEN 'Albert Einstein'
                WHEN 1 THEN 'Marie Curie'
                WHEN 2 THEN 'Isaac Newton'
                WHEN 3 THEN 'Stephen Hawking'
                WHEN 4 THEN 'Richard Feynman'
                WHEN 5 THEN 'Alan Turing'
                ELSE 'Leonardo Fibonacci'
            END,
            '979' || LPAD((2000000000 + i)::TEXT, 10, '0'),
            categories_science[1 + ((i-1) % array_length(categories_science, 1))],
            1990 + (i % 35),
            1 + (i % 8),
            CASE (i % 5)
                WHEN 0 THEN 'Dunod'
                WHEN 1 THEN 'Ellipses'
                ELSE 'De Boeck'
            END
        );
    END LOOP;
END $$;

-- 50 livres de gestion, économie, droit
DO $$
DECLARE
    i INTEGER;
    categories_gestion TEXT[] := ARRAY['Gestion', 'Marketing', 'Droit', 'Économie', 'Finance', 'RH'];
    titres_gestion TEXT[] := ARRAY[
        'Marketing Digital', 'Stratégie d''Entreprise', 'Gestion de Projet', 'Comptabilité Financière', 'Analyse Financière',
        'Droit des Affaires', 'Droit du Travail', 'Économie Internationale', 'Microéconomie', 'Macroéconomie',
        'Leadership', 'Management des Ressources Humaines', 'Négociation Commerciale', 'Commerce International'
    ];
BEGIN
    FOR i IN 1..50 LOOP
        INSERT INTO livres (titre, auteur, isbn, categorie, annee_publication, quantite, editeur) VALUES (
            titres_gestion[1 + ((i-1) % array_length(titres_gestion, 1))] || ' ' || (2015 + (i % 10)),
            CASE (i % 6)
                WHEN 0 THEN 'Peter Drucker'
                WHEN 1 THEN 'Michael Porter'
                WHEN 2 THEN 'Philip Kotler'
                WHEN 3 THEN 'Henry Mintzberg'
                WHEN 4 THEN 'Jim Collins'
                ELSE 'Simon Sinek'
            END,
            '978' || LPAD((3000000000 + i)::TEXT, 10, '0'),
            categories_gestion[1 + ((i-1) % array_length(categories_gestion, 1))],
            2005 + (i % 20),
            1 + (i % 12),
            CASE (i % 4)
                WHEN 0 THEN 'Vuibert'
                WHEN 1 THEN 'Economica'
                ELSE 'Larcier'
            END
        );
    END LOOP;
END $$;

-- ============================================
-- INSERTION DE 200+ UTILISATEURS
-- ============================================

DO $$
DECLARE
    i INTEGER;
    prenoms TEXT[] := ARRAY[
        'Amadou', 'Fatou', 'Mamadou', 'Aissatou', 'Ibrahima', 'Ndeye', 'Cheikh', 'Oumy', 'Papa', 'Marième',
        'Souleymane', 'Moussa', 'Khardiata', 'Babacar', 'Awa', 'Modou', 'Rokhaya', 'Mouhamed', 'Bineta', 'El Hadji',
        'Adama', 'Maimouna', 'Ousmane', 'Mame Diarra', 'Demba', 'Sokhna', 'Magatte', 'Coumba', 'Abdoulaye', 'Marianne'
    ];
    noms TEXT[] := ARRAY[
        'Diop', 'Ndiaye', 'Fall', 'Sarr', 'Diallo', 'Mendy', 'Diouf', 'Gueye', 'Ba', 'Thiam',
        'Sow', 'Faye', 'Seck', 'Ly', 'Sy', 'Kane', 'Camara', 'Touré', 'Mbaye', 'Ngom'
    ];
    types_user TEXT[] := ARRAY['Etudiant', 'Professeur', 'Personnel'];
    quartiers TEXT[] := ARRAY[
        'Ouakam', 'Yoff', 'Dakar Plateau', 'Mermoz', 'Fann', 'Point E', 'Sicap', 'Liberté',
        'Grand Dakar', 'Pikine', 'Guédiawaye', 'Rufisque', 'Thiès', 'Mbour', 'Kaolack'
    ];
BEGIN
    FOR i IN 1..220 LOOP
        INSERT INTO utilisateurs (nom, email, type, adresse, telephone) VALUES (
            prenoms[1 + ((i-1) % array_length(prenoms, 1))] || ' ' || noms[1 + ((i-1) % array_length(noms, 1))],
            'user' || i || '@dit.sn',
            types_user[1 + ((i-1) % array_length(types_user, 1))],
            quartiers[1 + ((i-1) % array_length(quartiers, 1))] || ', ' || CASE (i % 3) WHEN 0 THEN 'Dakar' WHEN 1 THEN 'Sénégal' ELSE 'Afrique' END,
            '77 ' || LPAD((i % 100)::TEXT, 2, '0') || ' ' || LPAD((i * 7 % 100)::TEXT, 2, '0') || ' ' || LPAD((i * 13 % 100)::TEXT, 2, '0')
        );
    END LOOP;
END $$;

-- ============================================
-- INSERTION DE 900+ EMPRUNTS
-- ============================================

DO $$
DECLARE
    i INTEGER;
    date_emprunt DATE;
    date_retour_prevue DATE;
    date_retour_effective DATE;
    statut TEXT;
    random_user INTEGER;
    random_livre INTEGER;
    random_days INTEGER;
BEGIN
    FOR i IN 1..950 LOOP
        -- Utilisateurs aléatoires (1 à 220)
        random_user := 1 + (i % 220);
        
        -- Livres aléatoires (1 à 150)
        random_livre := 1 + (i % 150);
        
        -- Date d'emprunt entre 2024-01-01 et 2026-05-01
        date_emprunt := DATE '2024-01-01' + (floor(random() * 850)) * INTERVAL '1 day';
        
        -- Durée d'emprunt aléatoire entre 7 et 30 jours
        random_days := 7 + (i % 24);
        date_retour_prevue := date_emprunt + random_days;
        
        -- 70% des emprunts sont retournés, 20% actifs, 10% en retard
        IF i % 10 <= 6 THEN
            -- Retourné
            statut := 'RETOURNE';
            -- Retour entre la date d'emprunt et date_retour_prevue
            IF date_emprunt + (random_days / 2) > date_emprunt THEN
                date_retour_effective := date_emprunt + (random_days / 2) + (i % 3);
            ELSE
                date_retour_effective := date_emprunt + 3;
            END IF;
            -- Limiter à date_retour_prevue
            IF date_retour_effective > date_retour_prevue THEN
                date_retour_effective := date_retour_prevue;
            END IF;
        ELSIF i % 10 <= 8 THEN
            -- Actif (non retourné)
            statut := 'ACTIF';
            date_retour_effective := NULL;
        ELSE
            -- En retard
            statut := 'EN_RETARD';
            date_retour_effective := NULL;
        END IF;
        
        INSERT INTO emprunts (utilisateur_id, livre_id, date_emprunt, date_retour_prevue, date_retour_effective, statut)
        VALUES (random_user, random_livre, date_emprunt, date_retour_prevue, date_retour_effective, statut);
    END LOOP;
END $$;

-- ============================================
-- VÉRIFICATION DES STATISTIQUES
-- ============================================

DO $$
DECLARE
    nb_livres INTEGER;
    nb_utilisateurs INTEGER;
    nb_emprunts INTEGER;
BEGIN
    SELECT COUNT(*) INTO nb_livres FROM livres;
    SELECT COUNT(*) INTO nb_utilisateurs FROM utilisateurs;
    SELECT COUNT(*) INTO nb_emprunts FROM emprunts;
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'STATISTIQUES DE LA BASE DE DONNÉES';
    RAISE NOTICE '========================================';
    RAISE NOTICE '📚 Livres: %', nb_livres;
    RAISE NOTICE '👥 Utilisateurs: %', nb_utilisateurs;
    RAISE NOTICE '📖 Emprunts: %', nb_emprunts;
    RAISE NOTICE '========================================';
    
    -- Afficher par catégorie
    RAISE NOTICE '';
    RAISE NOTICE 'Livres par catégorie:';
    FOR r IN (SELECT categorie, COUNT(*) as c FROM livres GROUP BY categorie ORDER BY c DESC) LOOP
        RAISE NOTICE '   - %: % livres', r.categorie, r.c;
    END LOOP;
    
    -- Afficher par type utilisateur
    RAISE NOTICE '';
    RAISE NOTICE 'Utilisateurs par type:';
    FOR r IN (SELECT type, COUNT(*) as c FROM utilisateurs GROUP BY type ORDER BY c DESC) LOOP
        RAISE NOTICE '   - %: % utilisateurs', r.type, r.c;
    END LOOP;
    
    -- Afficher par statut emprunt
    RAISE NOTICE '';
    RAISE NOTICE 'Emprunts par statut:';
    FOR r IN (SELECT statut, COUNT(*) as c FROM emprunts GROUP BY statut ORDER BY c DESC) LOOP
        RAISE NOTICE '   - %: % emprunts', r.statut, r.c;
    END LOOP;
    
    RAISE NOTICE '========================================';
END $$;