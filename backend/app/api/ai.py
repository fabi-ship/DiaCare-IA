from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.Patients import Patient
from app.models.Utilisateurs import Utilisateur
from app.models.Parametres_Patients import ParametrePatient
from app.models.Evaluations_Risques import EvaluationRisque
from app.models.Configuration_IA import ConfigurationIA
from app.models.Historique_Entrainement_IA import HistoriqueEntrainementIA
from app.database import db
from datetime import datetime
import numpy as np
import joblib
import os

ai_bp = Blueprint('ai', __name__)

# Charger le modèle de prédiction
MODEL_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'ml', 'model', 'diabetes_risk_model.joblib')

try:
    model_data = joblib.load(MODEL_PATH)
    model = model_data['model']
    scaler = model_data['scaler']
    encoder = model_data['encoder']
    features = model_data['features']
    model_loaded = True
    print("✅ Modèle IA chargé avec succès")
except Exception as e:
    print(f"❌ Erreur chargement modèle IA: {e}")
    model_loaded = False
    model = None
    scaler = None
    encoder = None
    features = None

@ai_bp.route('/health', methods=['GET'])
def ai_health():
    """Vérifier l'état du service IA"""
    return jsonify({
        'status': 'healthy' if model_loaded else 'degraded',
        'model_loaded': model_loaded,
        'features': features,
        'message': 'Modèle IA prêt' if model_loaded else 'Modèle IA non disponible'
    }), 200 if model_loaded else 503

@ai_bp.route('/predict', methods=['POST'])
@jwt_required()
def predict():
    """Prédire le risque de diabète"""
    try:
        if not model_loaded:
            return jsonify({'error': 'Modèle IA non disponible'}), 503
        
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'Données requises'}), 400
        
        # Vérifier que toutes les features sont présentes
        missing_features = [f for f in features if f not in data]
        if missing_features:
            return jsonify({'error': f'Features manquantes: {missing_features}'}), 400
        
        # Préparer les données
        X = np.array([[float(data[f]) for f in features]])
        X_scaled = scaler.transform(X)
        
        # Prédire
        prediction = model.predict(X_scaled)[0]
        probabilities = model.predict_proba(X_scaled)[0]
        
        # Convertir en label
        risk_level = encoder.inverse_transform([prediction])[0]
        
        # Interprétation
        if risk_level == '1':
            interpretation = "Risque élevé de diabète"
            recommendation = "Consulter un médecin rapidement pour des examens complémentaires."
            color = "red"
            severity = "high"
        else:
            interpretation = "Risque faible de diabète"
            recommendation = "Maintenir un mode de vie sain avec une alimentation équilibrée et de l'exercice régulier."
            color = "green"
            severity = "low"
        
        result = {
            'risk_level': risk_level,
            'risk_label': "Élevé" if risk_level == '1' else "Faible",
            'probabilities': {
                encoder.inverse_transform([i])[0]: float(prob)
                for i, prob in enumerate(probabilities)
            },
            'interpretation': interpretation,
            'recommendation': recommendation,
            'color': color,
            'severity': severity,
            'features_used': features
        }
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@ai_bp.route('/predict/patient/<int:patient_id>', methods=['POST'])
@jwt_required()
def predict_patient(patient_id):
    """Prédire le risque pour un patient existant"""
    try:
        current_user_id = get_jwt_identity()
        
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient non trouvé'}), 404
        
        # Récupérer les derniers paramètres
        last_params = patient.get_last_parameters()
        if not last_params:
            return jsonify({'error': 'Aucun paramètre disponible pour ce patient'}), 400
        
        # Préparer les données pour la prédiction
        # Note: Cette conversion dépend de ton modèle
        # Adapte selon les features de ton modèle
        data = {
            'Pregnancies': 0,  # Valeur par défaut ou à calculer
            'Glucose': float(last_params.glycemie_a_jeun or 0) * 100,  # Conversion si nécessaire
            'BloodPressure': float(last_params.tension_systolique or 0),
            'SkinThickness': 0,  # Valeur par défaut
            'Insulin': 0,  # Valeur par défaut
            'BMI': float(last_params.imc or 0),
            'DiabetesPedigreeFunction': 0.5,  # Valeur par défaut
            'Age': patient.get_age() or 0
        }
        
        # Appeler la prédiction
        if not model_loaded:
            return jsonify({'error': 'Modèle IA non disponible'}), 503
        
        X = np.array([[float(data[f]) for f in features]])
        X_scaled = scaler.transform(X)
        
        prediction = model.predict(X_scaled)[0]
        probabilities = model.predict_proba(X_scaled)[0]
        
        risk_level = encoder.inverse_transform([prediction])[0]
        
        # Sauvegarder l'évaluation
        evaluation = EvaluationRisque(
            id_patient=patient_id,
            id_utilisateur=current_user_id,
            niveau_risque='eleve' if risk_level == '1' else 'faible',
            score_risque=float(probabilities[prediction]),
            probabilite_complication=float(probabilities[prediction]),
            facteurs_influence={},
            modele_version='v1.0',
            recommendations="Consulter un médecin" if risk_level == '1' else "Continuer le suivi",
            date_evaluation=datetime.utcnow()
        )
        
        db.session.add(evaluation)
        db.session.commit()
        
        return jsonify({
            'patient_id': patient_id,
            'evaluation': evaluation.to_dict(),
            'prediction': {
                'risk_level': risk_level,
                'probabilities': {
                    encoder.inverse_transform([i])[0]: float(prob)
                    for i, prob in enumerate(probabilities)
                }
            }
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@ai_bp.route('/features', methods=['GET'])
def get_features():
    """Obtenir la liste des features du modèle"""
    return jsonify({
        'features': features,
        'descriptions': {
            'Pregnancies': 'Nombre de grossesses',
            'Glucose': 'Taux de glucose (mg/dL)',
            'BloodPressure': 'Pression artérielle (mm Hg)',
            'SkinThickness': 'Épaisseur de la peau (mm)',
            'Insulin': 'Insuline (mu U/ml)',
            'BMI': 'Indice de masse corporelle',
            'DiabetesPedigreeFunction': 'Fonction pedigree du diabète',
            'Age': 'Âge (années)'
        }
    }), 200

@ai_bp.route('/training/start', methods=['POST'])
@jwt_required()
def start_training():
    """Démarrer l'entraînement du modèle"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        data = request.get_json() or {}
        
        # Créer une entrée d'historique
        training = HistoriqueEntrainementIA(
            id_config=data.get('config_id'),
            date_debut=datetime.utcnow(),
            statut='en_cours',
            nb_patients_entrainement=data.get('train_size', 100),
            nb_patients_validation=data.get('val_size', 30)
        )
        
        db.session.add(training)
        db.session.commit()
        
        # Ici, lancer l'entraînement en arrière-plan
        # Pour le moment, on simule
        
        return jsonify({
            'message': 'Entraînement démarré',
            'training_id': training.id_entrainement
        }), 202
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@ai_bp.route('/training/status', methods=['GET'])
@jwt_required()
def get_training_status():
    """Obtenir le statut de l'entraînement"""
    try:
        latest = HistoriqueEntrainementIA.query\
            .order_by(HistoriqueEntrainementIA.date_debut.desc())\
            .first()
        
        if not latest:
            return jsonify({
                'status': 'no_training',
                'message': 'Aucun entraînement effectué'
            }), 200
        
        return jsonify(latest.to_dict()), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@ai_bp.route('/config', methods=['GET'])
@jwt_required()
def get_config():
    """Obtenir la configuration du modèle"""
    try:
        config = ConfigurationIA.query.filter_by(statut='actif').first()
        
        if not config:
            # Configuration par défaut
            return jsonify({
                'version': '1.0',
                'algorithm': 'Random Forest',
                'hyperparameters': {
                    'n_estimators': 100,
                    'max_depth': 10,
                    'random_state': 42
                },
                'features': features,
                'accuracy': 85.0
            }), 200
        
        return jsonify(config.to_dict()), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@ai_bp.route('/config', methods=['POST'])
@jwt_required()
def update_config():
    """Mettre à jour la configuration"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        data = request.get_json()
        
        # Désactiver l'ancienne config
        ConfigurationIA.query.filter_by(statut='actif').update({'statut': 'inactif'})
        
        # Créer nouvelle config
        config = ConfigurationIA(
            version_modele=data.get('version', '1.0'),
            nom_modele=data.get('nom', 'Random Forest'),
            description=data.get('description'),
            hyperparametres=data.get('hyperparameters', {}),
            caracteristiques=data.get('features', features),
            algorithme=data.get('algorithm', 'Random Forest'),
            statut='actif'
        )
        
        db.session.add(config)
        db.session.commit()
        
        return jsonify({
            'message': 'Configuration mise à jour',
            'config': config.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500