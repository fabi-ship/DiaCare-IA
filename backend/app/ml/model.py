

import pandas as pd
import numpy as np
from typing import Dict, List, Any, Optional
from dataclasses import dataclass

@dataclass
class PatientData:
    
    Pregnancies: int
    Glucose: float
    BloodPressure: float
    SkinThickness: float
    Insulin: float
    BMI: float
    DiabetesPedigreeFunction: float
    Age: int
    
    @classmethod
    def from_dict(cls, data_dict: Dict[str, Any]) -> 'PatientData':
        """Créer une instance à partir d'un dictionnaire"""
        return cls(**data_dict)

class DiabetesRiskModel:
    """Classe wrapper pour le modèle de prédiction du risque de diabète"""
    
    def __init__(self, model_data: Optional[Dict] = None):
        """
        Initialiser le modèle.
        """
        self.model = None
        self.scaler = None
        self.encoder = None
        self.features = None
        
        if model_data:
            self.load_from_dict(model_data)
    
    def load_from_dict(self, model_data: Dict):
        """Charger le modèle depuis un dictionnaire"""
        self.model = model_data['model']
        self.scaler = model_data['scaler']
        self.encoder = model_data['encoder']
        self.features = model_data['features']
    
    def preprocess_patient(self, patient_data: PatientData) -> np.ndarray:
        """
        Prétraiter les données d'un patient pour la prédiction.
        
        Args:
            patient_data: Données du patient
            
        Returns:
            Tableau numpy normalisé
        """
        # Convertir en DataFrame
        patient_dict = patient_data.__dict__
        df = pd.DataFrame([patient_dict])
        
        # S'assurer que toutes les features sont présentes et dans le bon ordre
        df = df[self.features]
        
        # Normaliser
        return self.scaler.transform(df)
    
    def predict(self, patient_data: PatientData) -> Dict[str, Any]:
        """
        Prédire le risque de diabète pour un patient.
        
        Args:
            patient_data: Données du patient
            
        Returns:
            Dictionnaire avec les résultats
        """
        if not all([self.model, self.scaler, self.encoder]):
            raise ValueError("Le modèle n'est pas chargé")
        
        # Prétraiter
        X = self.preprocess_patient(patient_data)
        
        # Prédire
        prediction_encoded = self.model.predict(X)[0]
        probabilities = self.model.predict_proba(X)[0]
        
        # Convertir en format lisible
        risk_level = self.encoder.inverse_transform([prediction_encoded])[0]
        
        # Créer le résultat
        result = {
            'risk_level': risk_level,
            'probabilities': {
                self.encoder.inverse_transform([i])[0]: float(prob)
                for i, prob in enumerate(probabilities)
            },
            'prediction_numeric': int(prediction_encoded),
            'features_used': self.features,
            'patient_values': patient_data.__dict__
        }
        
        return result
    
    def get_risk_interpretation(self, risk_level: str, probability: float) -> Dict[str, Any]:
        """
        Fournir une interprétation du niveau de risque.
        
        Args:
            risk_level: Niveau de risque (0 ou 1)
            probability: Probabilité associée
            
        Returns:
            Dictionnaire avec l'interprétation
        """
        if risk_level == '1':
            risk_text = "Risque élevé de diabète"
            recommendation = "Consulter un médecin rapidement pour des examens complémentaires."
            color = "red"
        else:
            risk_text = "Risque faible de diabète"
            recommendation = "Maintenir un mode de vie sain avec une alimentation équilibrée et de l'exercice régulier."
            color = "green"
        
        return {
            'risk_text': risk_text,
            'probability_percentage': f"{probability:.1%}",
            'recommendation': recommendation,
            'color': color,
            'severity': 'high' if risk_level == '1' else 'low'
        }
    
    def validate_patient_data(self, patient_data: Dict[str, Any]) -> List[str]:
        """
        Valider les données d'un patient.
        
        Args:
            patient_data: Données du patient à valider
            
        Returns:
            Liste des messages d'erreur (vide si tout est valide)
        """
        errors = []
        
        # Vérifier les champs requis
        required_fields = self.features if self.features else [
            'Pregnancies', 'Glucose', 'BloodPressure', 'SkinThickness',
            'Insulin', 'BMI', 'DiabetesPedigreeFunction', 'Age'
        ]
        
        for field in required_fields:
            if field not in patient_data:
                errors.append(f"Champ manquant: {field}")
        
        # Vérifier les valeurs numériques
        numeric_fields = required_fields
        for field in numeric_fields:
            if field in patient_data:
                try:
                    value = float(patient_data[field])
                    if value < 0 and field not in ['DiabetesPedigreeFunction']:
                        errors.append(f"{field} ne peut pas être négatif")
                except (ValueError, TypeError):
                    errors.append(f"{field} doit être un nombre")
        
        # Vérifications spécifiques
        if 'Glucose' in patient_data:
            glucose = float(patient_data['Glucose'])
            if glucose < 20 or glucose > 300:
                errors.append("Glucose en dehors des plages plausibles (20-300 mg/dL)")
        
        if 'BMI' in patient_data:
            bmi = float(patient_data['BMI'])
            if bmi < 10 or bmi > 60:
                errors.append("BMI en dehors des plages plausibles (10-60)")
        
        if 'Age' in patient_data:
            age = int(patient_data['Age'])
            if age < 0 or age > 120:
                errors.append("Âge en dehors des plages plausibles (0-120)")
        
        return errors

# Exemple d'utilisation
if __name__ == "__main__":
    # Créer un exemple de patient
    patient = PatientData(
        Pregnancies=2,
        Glucose=120,
        BloodPressure=70,
        SkinThickness=25,
        Insulin=80,
        BMI=28.5,
        DiabetesPedigreeFunction=0.45,
        Age=35
    )
    
    print("Exemple de données patient:")
    print(patient)
    
    # Validation
    errors = DiabetesRiskModel().validate_patient_data(patient.__dict__)
    if errors:
        print("Erreurs de validation:", errors)
    else:
        print("✓ Données patient valides")