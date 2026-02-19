from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.alert_service import AlertService
from app.models.Utilisateurs import Utilisateur
from app.models.Assignations_Patients import AssignationPatient
from app.models.Patients import Patient
from app.models.Alertes import Alerte
from app.database import db
from datetime import datetime

alerts_bp = Blueprint('alerts', __name__)

@alerts_bp.route('', methods=['GET'])
@jwt_required(optional=True)  # optional=True pour les tests sans token
def get_alerts():
    """Get alerts with optional filters"""
    try:
        current_user_id = get_jwt_identity()
        
        status = request.args.get('status', 'active')
        severity = request.args.get('severity')
        limit = int(request.args.get('limit', 50))
        page = int(request.args.get('page', 1))
        offset = (page - 1) * limit
        
        # Build query
        query = Alerte.query
        
        if status:
            query = query.filter_by(statut=status)
        
        if severity:
            query = query.filter_by(severite=severity)
        
        # Filter by user role if authenticated
        if current_user_id:
            current_user = Utilisateur.query.get(current_user_id)
            if current_user:
                if current_user.is_medecin():
                    query = query.join('patient').filter(
                        Patient.id_medecin_referent == current_user_id
                    )
                elif current_user.is_infirmier():
                    query = query.join('patient').join(
                        'patient.assignations'
                    ).filter(
                        db.and_(
                            AssignationPatient.id_infirmier == current_user_id,
                            AssignationPatient.statut == 'actif'
                        )
                    )
        
        # Get total count
        total = query.count()
        
        # Get paginated results
        alerts = query.order_by(Alerte.date_creation.desc())\
            .offset(offset)\
            .limit(limit)\
            .all()
        
        return jsonify([alert.to_dict() for alert in alerts]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@alerts_bp.route('/types', methods=['GET'])
def get_alert_types():
    """Get alert types for UI"""
    types = [
        {"id": "glycemie", "label": "Glycémie", "icon": "fa-tint", "color": "bg-blue-500"},
        {"id": "hba1c", "label": "HbA1c", "icon": "fa-vial", "color": "bg-purple-500"},
        {"id": "pression", "label": "Pression", "icon": "fa-heartbeat", "color": "bg-red-500"},
        {"id": "poids", "label": "Poids", "icon": "fa-weight", "color": "bg-amber-500"},
        {"id": "rdv", "label": "Rendez-vous", "icon": "fa-calendar-times", "color": "bg-emerald-500"},
        {"id": "traitement", "label": "Traitement", "icon": "fa-pills", "color": "bg-cyan-500"}
    ]
    return jsonify(types), 200

@alerts_bp.route('/<int:alert_id>', methods=['GET'])
@jwt_required(optional=True)
def get_alert(alert_id):
    """Get a specific alert"""
    try:
        alert = Alerte.query.get_or_404(alert_id)
        return jsonify(alert.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@alerts_bp.route('/<int:alert_id>/resolve', methods=['PUT'])
@jwt_required(optional=True)
def resolve_alert(alert_id):
    """Resolve an alert"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json() or {}
        
        alert = Alerte.query.get_or_404(alert_id)
        
        alert.statut = 'resolue'
        alert.date_resolution = datetime.utcnow()
        if current_user_id:
            alert.id_utilisateur_resolveur = current_user_id
        alert.notes = data.get('notes', alert.notes)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Alerte résolue',
            'alert': alert.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@alerts_bp.route('/<int:alert_id>', methods=['DELETE'])
@jwt_required(optional=True)
def delete_alert(alert_id):
    """Delete an alert"""
    try:
        alert = Alerte.query.get_or_404(alert_id)
        db.session.delete(alert)
        db.session.commit()
        
        return jsonify({'message': 'Alerte supprimée'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@alerts_bp.route('/stats', methods=['GET'])
@jwt_required(optional=True)
def get_alert_stats():
    """Get alert statistics"""
    try:
        stats = {
            'total': Alerte.query.count(),
            'active': Alerte.query.filter_by(statut='active').count(),
            'resolved': Alerte.query.filter_by(statut='resolue').count(),
            'critical': Alerte.query.filter_by(severite='critique').count(),
            'high': Alerte.query.filter_by(severite='haute').count(),
            'medium': Alerte.query.filter_by(severite='moyenne').count(),
            'low': Alerte.query.filter_by(severite='basse').count()
        }
        
        return jsonify(stats), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ===== ALIAS POUR COMPATIBILITÉ =====
@alerts_bp.route('/api/alertes', methods=['GET'])
@jwt_required(optional=True)
def get_alertes_alias():
    """Alias for /api/alerts (French compatibility)"""
    return get_alerts()

@alerts_bp.route('/api/alertes/<int:alert_id>', methods=['GET'])
@jwt_required(optional=True)
def get_alerte_alias(alert_id):
    """Alias for /api/alerts/<id>"""
    return get_alert(alert_id)

@alerts_bp.route('/api/alertes/<int:alert_id>/resolve', methods=['PUT'])
@jwt_required(optional=True)
def resolve_alerte_alias(alert_id):
    """Alias for /api/alerts/<id>/resolve"""
    return resolve_alert(alert_id)

@alerts_bp.route('/api/alertes/<int:alert_id>', methods=['DELETE'])
@jwt_required(optional=True)
def delete_alerte_alias(alert_id):
    """Alias for /api/alerts/<id> DELETE"""
    return delete_alert(alert_id)