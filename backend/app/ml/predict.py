import joblib
import pandas as pd
import os

# Chemin vers le modèle
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, 'ml', 'model', 'diabetes_risk_model.joblib')

print(f"Chargement du modèle depuis: {MODEL_PATH}")

# Charger le modèle
model_data = joblib.load(MODEL_PATH)
model = model_data['model']
scaler = model_data['scaler']
encoder = model_data['encoder']
features = model_data['features']

print(f" Modèle chargé. Features: {features}")

def predict_risk_for_patient(patient_data):
    
    # Créer un DataFrame avec les données du patient
    patient_df = pd.DataFrame([patient_data])
    
    # S'assurer que toutes les features sont présentes
    for feature in features:
        if feature not in patient_df.columns:
            raise ValueError(f"Feature manquante : {feature}")
    
    # Sélectionner les features dans le bon ordre
    X_patient = patient_df[features]
    
    # Normaliser les données
    X_patient_scaled = scaler.transform(X_patient)
    
    # Faire la prédiction
    prediction_encoded = model.predict(X_patient_scaled)[0]
    
    # Convertir en label lisible
    risk_level = encoder.inverse_transform([prediction_encoded])[0]
    
    # Récupérer les probabilités pour chaque classe
    probabilities = model.predict_proba(X_patient_scaled)[0]
    
    # Créer un dictionnaire avec les résultats
    result = {
        'risk_level': risk_level,
        'probabilities': {
            encoder.inverse_transform([i])[0]: f"{prob:.1%}"
            for i, prob in enumerate(probabilities)
        },
        'features_used': features,
        'patient_values': patient_data
    }
    
    return result


if __name__ == "__main__":
    # Exemple de patient
    sample_patient = {
        'Pregnancies': 2,
        'Glucose': 120,
        'BloodPressure': 70,
        'SkinThickness': 25,
        'Insulin': 80,
        'BMI': 28.5,
        'DiabetesPedigreeFunction': 0.45,
        'Age': 35
    }
    
    # Faire la prédiction
    try:
        result = predict_risk_for_patient(sample_patient)
        print("\n" + "="*50)
        print("RÉSULTAT DE LA PRÉDICTION")
        print("="*50)
        print(f"Niveau de risque: {result['risk_level']}")
        print("\nProbabilités:")
        for risk, prob in result['probabilities'].items():
            print(f"  {risk}: {prob}")
        print("\nValeurs du patient:")
        for feature, value in result['patient_values'].items():
            print(f"  {feature}: {value}")
    except Exception as e:
        print(f"Erreur: {e}")


    