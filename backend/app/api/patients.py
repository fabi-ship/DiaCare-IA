from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.Patients import Patient
from app.models.Utilisateurs import Utilisateur
from app.models.Parametres_Patients import ParametrePatient
from app.models.Alertes import Alerte
from app.models.Assignations_Patients import AssignationPatient
from app.database import db
from datetime import datetime
import random
import string

patients_bp = Blueprint('patients', __name__)

def generate_patient_code():
    """Générer un code patient unique"""
    while True:
        code = 'PAT' + ''.join(random.choices(string.digits, k=6))
        if not Patient.query.filter_by(code_patient=code).first():
            return code

@patients_bp.route('', methods=['GET'])
@jwt_required()
def get_patients():
    """Obtenir la liste des patients"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user:
            return jsonify({'error': 'Utilisateur non trouvé'}), 404
        
        search = request.args.get('search', '')
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 20))
        offset = (page - 1) * limit
        
        # Construire la requête selon le rôle
        if current_user.is_admin():
            query = Patient.query
        elif current_user.is_medecin():
            # Médecin voit tous ses patients référents
            query = Patient.query.filter_by(id_medecin_referent=current_user_id)
        elif current_user.is_infirmier():
            # Infirmier voit les patients qui lui sont assignés
            query = Patient.query.join(AssignationPatient).filter(
                AssignationPatient.id_infirmier == current_user_id,
                AssignationPatient.statut == 'actif'
            )
        else:
            return jsonify({'error': 'Non autorisé'}), 403
        
        # Recherche
        if search:
            query = query.filter(
                (Patient.nom.ilike(f'%{search}%')) |
                (Patient.prenom.ilike(f'%{search}%')) |
                (Patient.code_patient.ilike(f'%{search}%')) |
                (Patient.telephone.ilike(f'%{search}%'))
            )
        
        total = query.count()
        patients = query.order_by(Patient.nom).offset(offset).limit(limit).all()
        
        return jsonify({
            'patients': [p.to_dict() for p in patients],
            'total': total,
            'page': page,
            'pages': (total + limit - 1) // limit
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@patients_bp.route('', methods=['POST'])
@jwt_required()
def create_patient():
    """Créer un nouveau patient"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not (current_user.is_admin() or current_user.is_medecin()):
            return jsonify({'error': 'Seuls les médecins et administrateurs peuvent créer des patients'}), 403
        
        data = request.get_json()
        
        # Validation des champs requis
        required_fields = ['nom', 'prenom', 'date_naissance', 'date_diagnostic']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Champ requis: {field}'}), 400
        
        # Créer le patient
        patient = Patient(
            code_patient=generate_patient_code(),
            nom=data['nom'],
            prenom=data['prenom'],
            date_naissance=datetime.strptime(data['date_naissance'], '%Y-%m-%d').date(),
            genre=data.get('genre'),
            date_diagnostic=datetime.strptime(data['date_diagnostic'], '%Y-%m-%d').date(),
            type_diabete=data.get('type_diabete'),
            taille=data.get('taille'),
            adresse=data.get('adresse'),
            ville=data.get('ville'),
            telephone=data.get('telephone'),
            email=data.get('email'),
            contact_urgence=data.get('contact_urgence'),
            tel_urgence=data.get('tel_urgence'),
            notes_medicales=data.get('notes_medicales'),
            id_medecin_referent=current_user_id if current_user.is_medecin() else data.get('id_medecin_referent')
        )
        
        db.session.add(patient)
        db.session.commit()
        
        return jsonify({
            'message': 'Patient créé avec succès',
            'patient': patient.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@patients_bp.route('/<int:patient_id>', methods=['GET'])
@jwt_required()
def get_patient(patient_id):
    """Obtenir les détails d'un patient"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient non trouvé'}), 404
        
        # Vérifier les droits d'accès
        if not current_user.is_admin():
            if current_user.is_medecin() and patient.id_medecin_referent != current_user_id:
                return jsonify({'error': 'Non autorisé'}), 403
            elif current_user.is_infirmier():
                assigned = AssignationPatient.query.filter_by(
                    id_patient=patient_id,
                    id_infirmier=current_user_id,
                    statut='actif'
                ).first()
                if not assigned:
                    return jsonify({'error': 'Non autorisé'}), 403
        
        return jsonify({
            'patient': patient.to_dict(include_details=True)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@patients_bp.route('/<int:patient_id>', methods=['PUT'])
@jwt_required()
def update_patient(patient_id):
    """Mettre à jour un patient"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient non trouvé'}), 404
        
        # Vérifier les droits
        if not (current_user.is_admin() or 
                (current_user.is_medecin() and patient.id_medecin_referent == current_user_id)):
            return jsonify({'error': 'Non autorisé'}), 403
        
        data = request.get_json()
        
        # Mettre à jour les champs
        for field in ['nom', 'prenom', 'genre', 'type_diabete', 'taille', 
                      'adresse', 'ville', 'telephone', 'email', 
                      'contact_urgence', 'tel_urgence', 'notes_medicales']:
            if field in data:
                setattr(patient, field, data[field])
        
        if 'date_naissance' in data:
            patient.date_naissance = datetime.strptime(data['date_naissance'], '%Y-%m-%d').date()
        
        if 'date_diagnostic' in data:
            patient.date_diagnostic = datetime.strptime(data['date_diagnostic'], '%Y-%m-%d').date()
        
        patient.date_mise_a_jour = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Patient mis à jour',
            'patient': patient.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@patients_bp.route('/<int:patient_id>/parameters', methods=['POST'])
@jwt_required()
def add_parameters(patient_id):
    """Ajouter des paramètres pour un patient"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient non trouvé'}), 404
        
        # Vérifier les droits
        if current_user.is_infirmier():
            assigned = AssignationPatient.query.filter_by(
                id_patient=patient_id,
                id_infirmier=current_user_id,
                statut='actif'
            ).first()
            if not assigned:
                return jsonify({'error': 'Non autorisé'}), 403
        
        data = request.get_json()
        
        # Calculer IMC si poids et taille disponibles
        imc = None
        if data.get('poids') and patient.taille:
            taille_m = float(patient.taille) / 100
            imc = float(data['poids']) / (taille_m * taille_m)
        
        # Créer les paramètres
        params = ParametrePatient(
            id_patient=patient_id,
            id_utilisateur=current_user_id,
            glycemie_a_jeun=data.get('glycemie_a_jeun'),
            glycemie_post_prandiale=data.get('glycemie_post_prandiale'),
            hba1c=data.get('hba1c'),
            tension_systolique=data.get('tension_systolique'),
            tension_diastolique=data.get('tension_diastolique'),
            poids=data.get('poids'),
            taille=data.get('taille') or patient.taille,
            imc=imc,
            frequence_cardiaque=data.get('frequence_cardiaque'),
            cholesterol_total=data.get('cholesterol_total'),
            cholesterol_ldl=data.get('cholesterol_ldl'),
            cholesterol_hdl=data.get('cholesterol_hdl'),
            triglycerides=data.get('triglycerides'),
            notes=data.get('notes')
        )
        
        db.session.add(params)
        db.session.commit()
        
        # Vérifier les seuils critiques et créer des alertes si nécessaire
        from app.services.alert_service import AlertService
        alerts = AlertService.check_parameters(params, current_user_id)
        
        return jsonify({
            'message': 'Paramètres enregistrés',
            'parameters': params.to_dict(),
            'alerts_created': len(alerts)
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@patients_bp.route('/<int:patient_id>/parameters', methods=['GET'])
@jwt_required()
def get_parameters(patient_id):
    """Obtenir l'historique des paramètres"""
    try:
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 30))
        offset = (page - 1) * limit
        
        params = ParametrePatient.query.filter_by(id_patient=patient_id)\
            .order_by(ParametrePatient.date_prise.desc())\
            .offset(offset)\
            .limit(limit)\
            .all()
        
        total = ParametrePatient.query.filter_by(id_patient=patient_id).count()
        
        return jsonify({
            'parameters': [p.to_dict() for p in params],
            'total': total,
            'page': page,
            'pages': (total + limit - 1) // limit
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@patients_bp.route('/<int:patient_id>/assign', methods=['POST'])
@jwt_required()
def assign_nurse(patient_id):
    """Assigner un infirmier à un patient"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        data = request.get_json()
        
        if not data or 'infirmier_id' not in data:
            return jsonify({'error': 'ID infirmier requis'}), 400
        
        # Vérifier si l'assignation existe déjà
        existing = AssignationPatient.query.filter_by(
            id_patient=patient_id,
            id_infirmier=data['infirmier_id'],
            statut='actif'
        ).first()
        
        if existing:
            return jsonify({'error': 'Infirmier déjà assigné'}), 400
        
        assignation = AssignationPatient(
            id_patient=patient_id,
            id_infirmier=data['infirmier_id'],
            id_medecin=data.get('medecin_id'),
            notes=data.get('notes')
        )
        
        db.session.add(assignation)
        db.session.commit()
        
        return jsonify({
            'message': 'Infirmier assigné avec succès',
            'assignation': assignation.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500