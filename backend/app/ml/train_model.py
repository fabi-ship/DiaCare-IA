"""
train_model.py - Version finale
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
import joblib
import os
import warnings
warnings.filterwarnings('ignore')

def train_diabetes_model():
    """Entraîner et sauvegarder le modèle"""
    
    print("=" * 60)
    print("ENTRAÎNEMENT DU MODÈLE DE RISQUE DE DIABÈTE")
    print("=" * 60)
    
    # 1. Charger les données
    print("\n1. Chargement des données...")
    
    current_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(current_dir, 'data', 'diabetes.csv')
    
    try:
        df = pd.read_csv(data_path)
        print(f"✓ Fichier chargé: {os.path.basename(data_path)}")
        print(f"✓ Dimensions: {df.shape[0]} patients, {df.shape[1]} caractéristiques")
    except Exception as e:
        print(f"❌ Erreur chargement: {e}")
        return
    
    # 2. Vérifier les colonnes
    if 'Outcome' not in df.columns:
        print("❌ Colonne 'Outcome' manquante")
        print(f"Colonnes disponibles: {list(df.columns)}")
        return
    
    # 3. Préparer les données
    print("\n2. Préparation des données...")
    
    X = df.drop('Outcome', axis=1)
    y = df['Outcome']
    
    print(f"✓ Features utilisées: {list(X.columns)}")
    print(f"✓ Distribution de Outcome:")
    print(y.value_counts())
    
    # 4. Encoder
    encoder = LabelEncoder()
    y_encoded = encoder.fit_transform(y)
    
    # 5. Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
    )
    
    print(f"\n3. Division des données:")
    print(f"✓ Entraînement: {X_train.shape[0]} échantillons")
    print(f"✓ Test: {X_test.shape[0]} échantillons")
    
    # 6. Normalisation
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # 7. Entraînement
    print("\n4. Entraînement du modèle Random Forest...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        random_state=42,
        class_weight='balanced',
        n_jobs=-1
    )
    
    model.fit(X_train_scaled, y_train)
    print("✓ Modèle entraîné!")
    
    # 8. Évaluation
    print("\n5. Évaluation du modèle...")
    
    y_pred = model.predict(X_test_scaled)
    accuracy = accuracy_score(y_test, y_pred)
    
    print(f"✓ Précision: {accuracy:.2%}")
    
    print(f"\n✓ Rapport détaillé:")
    print(classification_report(y_test, y_pred, 
                               target_names=[str(c) for c in encoder.classes_]))
    
    print(f"\n✓ Importance des caractéristiques:")
    for feature, importance in zip(X.columns, model.feature_importances_):
        print(f"  {feature}: {importance:.3f}")
    
    # 9. Sauvegarde
    print("\n6. Sauvegarde du modèle...")
    
    model_dir = os.path.join(current_dir, 'model')
    os.makedirs(model_dir, exist_ok=True)
    
    model_data = {
        'model': model,
        'scaler': scaler,
        'encoder': encoder,
        'features': list(X.columns)
    }
    
    model_path = os.path.join(model_dir, 'diabetes_risk_model.joblib')
    joblib.dump(model_data, model_path)
    
    print(f"✓ Modèle sauvegardé: {model_path}")
    
    # 10. Test rapide
    print("\n7. Test avec un exemple...")
    
    test_patient = {
        'Pregnancies': 3,
        'Glucose': 150,
        'BloodPressure': 80,
        'SkinThickness': 30,
        'Insulin': 100,
        'BMI': 32.0,
        'DiabetesPedigreeFunction': 0.6,
        'Age': 45
    }
    
    test_df = pd.DataFrame([test_patient])
    test_df = test_df[X.columns]
    test_scaled = scaler.transform(test_df)
    
    pred = model.predict(test_scaled)[0]
    proba = model.predict_proba(test_scaled)[0]
    
    print(f"\n✓ Résultat pour patient test:")
    print(f"  Prédiction: {encoder.inverse_transform([pred])[0]}")
    print(f"  Probabilités: {' / '.join([f'{c}: {p:.1%}' for c, p in zip(encoder.classes_, proba)])}")
    
    print("\n" + "=" * 60)
    print("✅ ENTRAÎNEMENT RÉUSSI!")
    print("=" * 60)
    
    return True

if __name__ == "__main__":
    try:
        train_diabetes_model()
    except Exception as e:
        print(f"\n❌ Erreur: {e}")
        import traceback
        traceback.print_exc()
    
    input("\nAppuyez sur Entrée pour quitter...")