

import sys
import os
import joblib
import pandas as pd
import numpy as np
from typing import Dict, Any, Optional, List
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class AIService:
    """Service centralisé pour les prédictions IA (Flask version)"""
    
    def __init__(self):
        self.models = {}
      #  self.load_models()
    
    def load_models(self):
        """Charger tous les modèles IA disponibles"""
        try:
            # Chemin vers les modèles
            current_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
            ml_dir = os.path.join(current_dir, 'app', 'ml', 'model')
            
            # Diabetes Risk Model
            diabetes_path = os.path.join(ml_dir, 'diabetes_risk_model.joblib')
            
            if os.path.exists(diabetes_path):
                logger.info(f"Chargement du modèle diabète: {diabetes_path}")
                model_data = joblib.load(diabetes_path)
                
                self.models['diabetes'] = {
                    'name': 'Diabetes Risk Predictor',
                    'model': model_data.get('model'),
                    'scaler': model_data.get('scaler'),
                    'encoder': model_data.get('encoder'),
                    'features': model_data.get('features', []),
                    'metadata': model_data.get('metadata', {}),
                    'version': model_data.get('metadata', {}).get('version', '1.0.0')
                }
                logger.info(f"✓ Modèle 'diabetes' chargé avec succès")
                
            else:
                logger.warning(f"⚠️  Modèle non trouvé: {diabetes_path}")
                # Créer un modèle factice pour le développement
                self._create_mock_model()
                
        except Exception as e:
            logger.error(f"❌ Erreur chargement modèles: {e}")
            self._create_mock_model()
    
    def _create_mock_model(self):
        """Créer un modèle factice pour le développement"""
        logger.info("Création d'un modèle factice pour le développement")
        
        class MockModel:
            def predict(self, X):
                return np.array([0 if np.random.random() > 0.5 else 1 for _ in range(len(X))])
            
            def predict_proba(self, X):
                n = len(X)
                return np.array([[0.7, 0.3] if np.random.random() > 0.5 else [0.3, 0.7] for _ in range(n)])
        
        class MockEncoder:
            classes_ = ['0', '1']
            def inverse_transform(self, X):
                return [str(x) for x in X]
        
        class MockScaler:
            def transform(self, X):
                return X
        
        self.models['diabetes'] = {
            'name': 'Diabetes Risk Predictor (Mock)',
            'model': MockModel(),
            'scaler': MockScaler(),
            'encoder': MockEncoder(),
            'features': ['Pregnancies', 'Glucose', 'BloodPressure', 'SkinThickness',
                        'Insulin', 'BMI', 'DiabetesPedigreeFunction', 'Age'],
            'metadata': {'accuracy': 0.75, 'version': '1.0.0-mock'},
            'version': '1.0.0-mock'
        }
    
    def predict_diabetes(self, patient_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Prédire le risque de diabète
        
        Args:
            patient_data: Dictionnaire avec les données du patient
            
        Returns:
            Dict avec prédiction et métadonnées
        """
        if 'diabetes' not in self.models:
            return {
                "success": False,
                "error": "Modèle diabète non disponible",
                "code": "MODEL_NOT_LOADED"
            }
        
        try:
            model_info = self.models['diabetes']
            features = model_info['features']
            
            # Validation
            validation = self._validate_patient_data(patient_data, features)
            if not validation["valid"]:
                return {
                    "success": False,
                    "error": "Données invalides",
                    "validation_errors": validation["errors"],
                    "code": "VALIDATION_ERROR"
                }
            
            # Préparer les données
            input_data = []
            for feature in features:
                if feature in patient_data:
                    input_data.append(float(patient_data[feature]))
                else:
                    input_data.append(0.0)  # Valeur par défaut
            
            # Créer DataFrame
            input_df = pd.DataFrame([input_data], columns=features)
            
            # Normaliser
            X_scaled = model_info['scaler'].transform(input_df)
            
            # Prédire
            model = model_info['model']
            prediction_encoded = model.predict(X_scaled)[0]
            probabilities = model.predict_proba(X_scaled)[0]
            
            # Décoder
            encoder = model_info['encoder']
            prediction_label = encoder.inverse_transform([prediction_encoded])[0]
            
            # Formater les probabilités
            prob_dict = {}
            for i, prob in enumerate(probabilities):
                class_name = encoder.classes_[i] if i < len(encoder.classes_) else str(i)
                prob_dict[class_name] = float(prob)
            
            # Interprétation
            interpretation = self._interpret_prediction(prediction_label, prob_dict)
            
            # Résultat
            return {
                "success": True,
                "prediction": str(prediction_label),
                "probabilities": prob_dict,
                "confidence": float(max(probabilities)),
                "interpretation": interpretation,
                "model_info": {
                    "name": model_info['name'],
                    "version": model_info['version'],
                    "accuracy": model_info['metadata'].get('accuracy', 'N/A')
                },
                "timestamp": datetime.now().isoformat(),
                "warnings": validation["warnings"]
            }
            
        except Exception as e:
            logger.error(f"Erreur prédiction: {e}")
            return {
                "success": False,
                "error": str(e),
                "code": "PREDICTION_ERROR"
            }
    
    def _validate_patient_data(self, data: Dict[str, Any], features: List[str]) -> Dict[str, Any]:
        """Valider les données du patient"""
        errors = []
        warnings = []
        
        # Vérifier les features requises
        for feature in features:
            if feature not in data:
                errors.append(f"Champ manquant: {feature}")
            else:
                try:
                    value = float(data[feature])
                    # Vérifications spécifiques
                    if feature == 'Glucose' and (value < 20 or value > 300):
                        warnings.append(f"Glucose {value} hors plage normale (20-300)")
                    elif feature == 'BMI' and (value < 10 or value > 60):
                        warnings.append(f"BMI {value} hors plage plausible (10-60)")
                    elif feature == 'Age' and (value < 0 or value > 120):
                        warnings.append(f"Âge {value} hors plage plausible (0-120)")
                except (ValueError, TypeError):
                    errors.append(f"{feature} doit être numérique")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors,
            "warnings": warnings
        }
    
    def _interpret_prediction(self, prediction: str, probabilities: Dict[str, float]) -> Dict[str, Any]:
        """Interpréter la prédiction"""
        risk_prob = probabilities.get('1', 0.0)
        
        if prediction == '1':  # Risque
            if risk_prob > 0.7:
                level = "high"
                color = "#dc3545"
                icon = "⚠️"
                message = "Risque élevé de diabète détecté"
                recommendation = "Consultez un médecin rapidement pour un examen approfondi."
            else:
                level = "medium"
                color = "#ffc107"
                icon = "🔸"
                message = "Risque modéré de diabète"
                recommendation = "Surveillance recommandée. Adoptez un mode de vie sain."
        else:  # Pas de risque
            if risk_prob < 0.2:
                level = "low"
                color = "#28a745"
                icon = "✅"
                message = "Risque faible de diabète"
                recommendation = "Continuez vos bonnes habitudes de vie."
            else:
                level = "low_medium"
                color = "#20c997"
                icon = "✅"
                message = "Risque très faible de diabète"
                recommendation = "Excellent! Maintenez votre mode de vie actuel."
        
        return {
            "level": level,
            "color": color,
            "icon": icon,
            "message": message,
            "recommendation": recommendation,
            "risk_probability": risk_prob
        }
    
    def get_health_status(self) -> Dict[str, Any]:
        """Obtenir le statut du service"""
        return {
            "status": "healthy" if self.models else "unavailable",
            "models_loaded": list(self.models.keys()),
            "timestamp": datetime.now().isoformat()
        }

# Instance globale
ai_service = AIService()