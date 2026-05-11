import psycopg2
import pandas as pd
import os
from dotenv import load_dotenv

load_dotenv()

def export_loans_to_csv():
    """Exporte l'historique des emprunts depuis PostgreSQL vers CSV"""
    
    conn = psycopg2.connect(
        host=os.getenv('DB_HOST', 'localhost'),
        port=os.getenv('DB_PORT', '5432'),
        database=os.getenv('DB_NAME', 'bibliotheque'),
        user=os.getenv('DB_USER', 'admin'),
        password=os.getenv('DB_PASSWORD', 'admin123')
    )
    
    query = """
    SELECT 
        e.id as emprunt_id,
        e.utilisateur_id,
        e.livre_id,
        e.date_emprunt,
        e.date_retour_prevue,
        e.date_retour_effective,
        e.statut,
        u.nom as utilisateur_nom,
        u.type as utilisateur_type,
        u.email,
        l.titre as livre_titre,
        l.auteur as livre_auteur,
        l.categorie as livre_categorie,
        l.isbn
    FROM emprunts e
    JOIN utilisateurs u ON e.utilisateur_id = u.id
    JOIN livres l ON e.livre_id = l.id
    ORDER BY e.date_emprunt DESC
    """
    
    df = pd.read_sql(query, conn)
    conn.close()
    
    os.makedirs('data', exist_ok=True)
    df.to_csv('data/loans.csv', index=False)
    
    print(f"✅ Exporté {len(df)} emprunts vers data/loans.csv")
    print(f"📊 Utilisateurs: {df['utilisateur_id'].nunique()}, Livres: {df['livre_id'].nunique()}")
    
    return df

if __name__ == "__main__":
    export_loans_to_csv()