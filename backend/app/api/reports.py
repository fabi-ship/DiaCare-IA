from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.report_service import ReportService
from app.models.Utilisateurs import Utilisateur
from app.models.Patients import Patient
from app.database import db
from datetime import datetime
import os

reports_bp = Blueprint('reports', __name__)

@reports_bp.route('/generate', methods=['POST'])
@jwt_required()
def generate_report():
    """Generate a report for a patient"""
    try:
        current_user_id = get_jwt_identity()
        
        data = request.get_json()
        
        if not data or 'patient_id' not in data or 'report_type' not in data:
            return jsonify({'error': 'patient_id et report_type requis'}), 400
        
        patient_id = data['patient_id']
        report_type = data['report_type']
        
        # Parse dates if provided
        start_date = None
        end_date = None
        
        if data.get('start_date'):
            start_date = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
        
        if data.get('end_date'):
            end_date = datetime.strptime(data['end_date'], '%Y-%m-%d').date()
        
        # Check if patient exists and user has access
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient non trouvé'}), 404
        
        current_user = Utilisateur.query.get(current_user_id)
        if current_user.is_infirmier():
            # Check if nurse is assigned to this patient
            assigned = any(a.id_infirmier == current_user_id and a.statut == 'actif' 
                         for a in patient.assignations)
            if not assigned:
                return jsonify({'error': 'Non autorisé'}), 403
        
        # Generate report
        report, error = ReportService.generate_patient_report(
            patient_id=patient_id,
            report_type=report_type,
            start_date=start_date,
            end_date=end_date,
            generator_id=current_user_id
        )
        
        if error:
            return jsonify({'error': error}), 400
        
        return jsonify({
            'message': 'Rapport généré',
            'report': report.to_dict()
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@reports_bp.route('/patient/<int:patient_id>', methods=['GET'])
@jwt_required()
def get_patient_reports(patient_id):
    """Get reports for a patient"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient non trouvé'}), 404
        
        # Check authorization
        if current_user.is_infirmier():
            assigned = any(a.id_infirmier == current_user_id and a.statut == 'actif' 
                         for a in patient.assignations)
            if not assigned:
                return jsonify({'error': 'Non autorisé'}), 403
        
        from app.models.Rapports import Rapport
        
        limit = int(request.args.get('limit', 20))
        offset = int(request.args.get('offset', 0))
        
        reports = Rapport.query.filter_by(id_patient=patient_id)\
            .order_by(Rapport.date_generation.desc())\
            .offset(offset)\
            .limit(limit)\
            .all()
        
        total = Rapport.query.filter_by(id_patient=patient_id).count()
        
        return jsonify({
            'reports': [r.to_dict() for r in reports],
            'total': total,
            'limit': limit,
            'offset': offset
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@reports_bp.route('/download/<int:report_id>', methods=['GET'])
@jwt_required()
def download_report(report_id):
    """Download report file"""
    try:
        current_user_id = get_jwt_identity()
        
        from app.models.Rapports import Rapport
        report = Rapport.query.get(report_id)
        
        if not report:
            return jsonify({'error': 'Rapport non trouvé'}), 404
        
        # Check authorization
        current_user = Utilisateur.query.get(current_user_id)
        if current_user.is_infirmier():
            # Check if nurse is assigned to this patient
            assigned = any(a.id_infirmier == current_user_id and a.statut == 'actif' 
                         for a in report.patient.assignations)
            if not assigned:
                return jsonify({'error': 'Non autorisé'}), 403
        
        # Check if file exists
        if not report.chemin_fichier or not os.path.exists(report.chemin_fichier):
            return jsonify({'error': 'Fichier rapport non disponible'}), 404
        
        return send_file(
            report.chemin_fichier,
            as_attachment=True,
            download_name=f"rapport_{report.id_rapport}.pdf"
        )
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500