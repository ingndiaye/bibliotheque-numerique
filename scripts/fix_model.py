import pickle
import numpy as np
import os

def fix_model():
    """Convertit les np.matrix en np.array dans le modèle"""
    
    model_path = 'models/model.pkl'
    if not os.path.exists(model_path):
        print("❌ Modèle non trouvé")
        return
    
    with open(model_path, 'rb') as f:
        model = pickle.load(f)
    
    print(f"📦 Modèle chargé, type: {type(model)}")
    print(f"   Clés: {model.keys() if isinstance(model, dict) else 'N/A'}")
    
    # Convertir les matrices en arrays
    if isinstance(model, dict):
        for key, value in model.items():
            if isinstance(value, np.matrix):
                model[key] = np.asarray(value)
                print(f"   ✅ Converti {key}: matrix -> array")
            elif key == 'tfidf_matrix' and hasattr(value, 'toarray'):
                model[key] = value.toarray()
                print(f"   ✅ Converti tfidf_matrix en array dense")
    
    # Sauvegarder le modèle corrigé
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
    
    print(f"\n✅ Modèle corrigé et sauvegardé")

if __name__ == "__main__":
    fix_model()