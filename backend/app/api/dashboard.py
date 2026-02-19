from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.Utilisateurs import Utilisateur
from app.models.Patients import Patient
from app.models.Alertes import Alerte
from app.models.Evaluations_Risques import EvaluationRisque
from app.models.Parametres_Patients import ParametrePatient
from app.models.Assignations_Patients import AssignationPatient
from app.database import db
from datetime import datetime, timedelta
from sqlalchemy import func

# Créer le blueprint
dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_stats():
    """Obtenir les statistiques pour le dashboard"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user:
            return jsonify({'error': 'Utilisateur non trouvé'}), 404
        
        stats = {}
        today = datetime.utcnow().date()
        week_ago = today - timedelta(days=7)
        
        # Statistiques selon le rôle
        if current_user.is_admin():
            # Admin voit tout
            stats['total_patients'] = Patient.query.count()
            stats['total_users'] = Utilisateur.query.count()
            stats['active_users'] = Utilisateur.query.filter_by(statut='actif').count()
            stats['total_alerts'] = Alerte.query.count()
            stats['active_alerts'] = Alerte.query.filter_by(statut='active').count()
            stats['resolved_alerts'] = Alerte.query.filter_by(statut='resolue').count()
            stats['high_risk_patients'] = EvaluationRisque.query.filter(
                EvaluationRisque.niveau_risque == 'eleve',
                EvaluationRisque.date_evaluation >= week_ago
            ).count()
            
        elif current_user.is_medecin():
            # Médecin voit ses patients
            patient_ids = db.session.query(Patient.id_patient).filter(
                Patient.id_medecin_referent == current_user_id
            ).subquery()
            
            stats['total_patients'] = Patient.query.filter(
                Patient.id_medecin_referent == current_user_id
            ).count()
            
            stats['active_alerts'] = Alerte.query.filter(
                Alerte.id_patient.in_(patient_ids),
                Alerte.statut == 'active'
            ).count()
            
            stats['high_risk_patients'] = EvaluationRisque.query.filter(
                EvaluationRisque.id_patient.in_(patient_ids),
                EvaluationRisque.niveau_risque == 'eleve',
                EvaluationRisque.date_evaluation >= week_ago
            ).count()
            
        elif current_user.is_infirmier():
            # Infirmier voit ses patients assignés
            patient_ids = db.session.query(AssignationPatient.id_patient).filter(
                AssignationPatient.id_infirmier == current_user_id,
                AssignationPatient.statut == 'actif'
            ).subquery()
            
            stats['total_patients'] = db.session.query(Patient.id_patient).filter(
                Patient.id_patient.in_(patient_ids)
            ).count()
            
            stats['active_alerts'] = Alerte.query.filter(
                Alerte.id_patient.in_(patient_ids),
                Alerte.statut == 'active'
            ).count()
            
            stats['high_risk_patients'] = EvaluationRisque.query.filter(
                EvaluationRisque.id_patient.in_(patient_ids),
                EvaluationRisque.niveau_risque == 'eleve',
                EvaluationRisque.date_evaluation >= week_ago
            ).count()
        
        # Dernières alertes (limité à 5)
        recent_alerts_query = Alerte.query.order_by(Alerte.date_creation.desc()).limit(5)
        
        if current_user.is_medecin():
            patient_ids = db.session.query(Patient.id_patient).filter(
                Patient.id_medecin_referent == current_user_id
            ).subquery()
            recent_alerts_query = recent_alerts_query.filter(Alerte.id_patient.in_(patient_ids))
        elif current_user.is_infirmier():
            patient_ids = db.session.query(AssignationPatient.id_patient).filter(
                AssignationPatient.id_infirmier == current_user_id,
                AssignationPatient.statut == 'actif'
            ).subquery()
            recent_alerts_query = recent_alerts_query.filter(Alerte.id_patient.in_(patient_ids))
        
        recent_alerts = recent_alerts_query.all()
        
        # Dernières évaluations de risque
        recent_evaluations = EvaluationRisque.query\
            .order_by(EvaluationRisque.date_evaluation.desc())\
            .limit(5)\
            .all()
        
        return jsonify({
            'stats': stats,
            'recent_alerts': [a.to_dict() for a in recent_alerts],
            'recent_evaluations': [e.to_dict() for e in recent_evaluations]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@dashboard_bp.route('/charts/glucose', methods=['GET'])
@jwt_required()
def get_glucose_chart():
    """Données pour le graphique de glycémie"""
    try:
        current_user_id = get_jwt_identity()
        patient_id = request.args.get('patient_id')
        days = int(request.args.get('days', 30))
        
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        
        query = ParametrePatient.query.filter(
            ParametrePatient.date_prise >= start_date,
            ParametrePatient.date_prise <= end_date
        )
        
        if patient_id:
            query = query.filter_by(id_patient=patient_id)
        
        params = query.order_by(ParametrePatient.date_prise).all()
        
        # Formater pour le graphique
        dates = []
        glycemie_jeun = []
        glycemie_post = []
        hba1c = []
        
        for p in params:
            dates.append(p.date_prise.strftime('%Y-%m-%d'))
            if p.glycemie_a_jeun:
                glycemie_jeun.append(float(p.glycemie_a_jeun))
            if p.glycemie_post_prandiale:
                glycemie_post.append(float(p.glycemie_post_prandiale))
            if p.hba1c:
                hba1c.append(float(p.hba1c))
        
        return jsonify({
            'labels': dates,
            'datasets': [
                {
                    'label': 'Glycémie à jeun (g/L)',
                    'data': glycemie_jeun,
                    'borderColor': 'rgb(59, 130, 246)',
                    'backgroundColor': 'rgba(59, 130, 246, 0.1)'
                },
                {
                    'label': 'Glycémie post-prandiale (g/L)',
                    'data': glycemie_post,
                    'borderColor': 'rgb(16, 185, 129)',
                    'backgroundColor': 'rgba(16, 185, 129, 0.1)'
                },
                {
                    'label': 'HbA1c (%)',
                    'data': hba1c,
                    'borderColor': 'rgb(139, 92, 246)',
                    'backgroundColor': 'rgba(139, 92, 246, 0.1)',
                    'yAxisID': 'y1'
                }
            ]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@dashboard_bp.route('/alerts/recent', methods=['GET'])
@jwt_required()
def get_recent_alerts():
    """Obtenir les alertes récentes pour le dashboard"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        limit = int(request.args.get('limit', 10))
        
        query = Alerte.query.filter_by(statut='active')\
            .order_by(Alerte.date_creation.desc())
        
        # Filtrer selon le rôle
        if current_user.is_medecin():
            patient_ids = db.session.query(Patient.id_patient).filter(
                Patient.id_medecin_referent == current_user_id
            ).subquery()
            query = query.filter(Alerte.id_patient.in_(patient_ids))
        elif current_user.is_infirmier():
            patient_ids = db.session.query(AssignationPatient.id_patient).filter(
                AssignationPatient.id_infirmier == current_user_id,
                AssignationPatient.statut == 'actif'
            ).subquery()
            query = query.filter(Alerte.id_patient.in_(patient_ids))
        
        alerts = query.limit(limit).all()
        
        return jsonify({
            'alerts': [a.to_dict() for a in alerts],
            'count': len(alerts)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@dashboard_bp.route('/patients/risk-distribution', methods=['GET'])
@jwt_required()
def get_risk_distribution():
    """Obtenir la distribution des niveaux de risque"""
    try:
        week_ago = datetime.utcnow() - timedelta(days=7)
        
        # Dernière évaluation pour chaque patient
        subquery = db.session.query(
            EvaluationRisque.id_patient,
            func.max(EvaluationRisque.date_evaluation).label('max_date')
        ).filter(EvaluationRisque.date_evaluation >= week_ago)\
         .group_by(EvaluationRisque.id_patient).subquery()
        
        evaluations = db.session.query(EvaluationRisque).join(
            subquery,
            db.and_(
                EvaluationRisque.id_patient == subquery.c.id_patient,
                EvaluationRisque.date_evaluation == subquery.c.max_date
            )
        ).all()
        
        # Compter par niveau
        distribution = {
            'faible': 0,
            'modere': 0,
            'eleve': 0
        }
        
        for e in evaluations:
            if e.niveau_risque in distribution:
                distribution[e.niveau_risque] += 1
        
        return jsonify(distribution), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500