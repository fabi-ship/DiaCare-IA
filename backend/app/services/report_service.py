from app.models.Rapports import Rapport
from app.models.Patients import Patient
from app.models.Parametres_Patients import ParametrePatient
from app.models.Evaluations_Risques import EvaluationRisque
from app.models.Logs_Systeme import LogSysteme
from app.database import db
from datetime import datetime, timedelta
import json

class ReportService:
    
    @staticmethod
    def generate_patient_report(patient_id, report_type, start_date=None, end_date=None, generator_id=None):
        """Generate a report for a patient"""
        patient = Patient.query.get(patient_id)
        if not patient:
            return None, "Patient non trouvé"
        
        # Determine date range
        if not end_date:
            end_date = datetime.now().date()
        if not start_date:
            start_date = end_date - timedelta(days=30)  # Default to last 30 days
        
        # Collect data based on report type
        report_data = {
            'patient_info': patient.to_dict(),
            'periode': {
                'debut': start_date.isoformat(),
                'fin': end_date.isoformat()
            },
            'date_generation': datetime.now().isoformat(),
            'type_rapport': report_type
        }
        
        if report_type == 'suivi_medical':
            report_data.update(ReportService._get_medical_followup_data(patient_id, start_date, end_date))
        elif report_type == 'risque_complications':
            report_data.update(ReportService._get_risk_assessment_data(patient_id))
        elif report_type == 'parametres_biologiques':
            report_data.update(ReportService._get_biological_parameters_data(patient_id, start_date, end_date))
        
        # Create report record
        report = Rapport(
            id_patient=patient_id,
            id_utilisateur_generateur=generator_id,
            type_rapport=report_type,
            periode_debut=start_date,
            periode_fin=end_date,
            contenu=json.dumps(report_data),
            statut='genere'
        )
        
        db.session.add(report)
        db.session.commit()
        
        # Log report generation
        LogSysteme.log_action(
            user_id=generator_id,
            action_type='generation_rapport',
            entity='rapports',
            entity_id=report.id_rapport,
            details={'type': report_type, 'patient_id': patient_id},
            status='succes'
        )
        
        return report, None
    
    @staticmethod
    def _get_medical_followup_data(patient_id, start_date, end_date):
        """Get medical follow-up data for report"""
        # Get parameters in date range
        parameters = ParametrePatient.query.filter(
            ParametrePatient.id_patient == patient_id,
            ParametrePatient.date_prise >= start_date,
            ParametrePatient.date_prise <= end_date
        ).order_by(ParametrePatient.date_prise.desc()).all()
        
        # Get risk evaluations
        risks = EvaluationRisque.query.filter_by(id_patient=patient_id)\
            .order_by(EvaluationRisque.date_evaluation.desc())\
            .limit(5)\
            .all()
        
        # Calculate averages
        if parameters:
            glucose_values = [float(p.glycemie_a_jeun) for p in parameters if p.glycemie_a_jeun]
            hba1c_values = [float(p.hba1c) for p in parameters if p.hba1c]
            imc_values = [float(p.imc) for p in parameters if p.imc]
            
            averages = {
                'glycemie_moyenne': sum(glucose_values) / len(glucose_values) if glucose_values else None,
                'hba1c_moyenne': sum(hba1c_values) / len(hba1c_values) if hba1c_values else None,
                'imc_moyen': sum(imc_values) / len(imc_values) if imc_values else None
            }
        else:
            averages = {}
        
        return {
            'parametres': [p.to_dict() for p in parameters],
            'evaluations_risque': [r.to_dict() for r in risks],
            'moyennes': averages,
            'nombre_mesures': len(parameters),
            'derniere_mesure': parameters[0].date_prise.isoformat() if parameters else None
        }
    
    @staticmethod
    def _get_risk_assessment_data(patient_id):
        """Get risk assessment data for report"""
        risks = EvaluationRisque.query.filter_by(id_patient=patient_id)\
            .order_by(EvaluationRisque.date_evaluation.desc())\
            .all()
        
        if not risks:
            return {'evaluations': [], 'tendance': 'stable'}
        
        # Determine trend
        if len(risks) >= 2:
            last_score = float(risks[0].score_risque) if risks[0].score_risque else 0
            prev_score = float(risks[1].score_risque) if risks[1].score_risque else 0
            
            if last_score > prev_score + 10:
                trend = 'augmentation'
            elif last_score < prev_score - 10:
                trend = 'diminution'
            else:
                trend = 'stable'
        else:
            trend = 'stable'
        
        return {
            'evaluations': [r.to_dict() for r in risks],
            'tendance': trend,
            'dernier_niveau': risks[0].niveau_risque if risks else None,
            'dernier_score': float(risks[0].score_risque) if risks and risks[0].score_risque else None
        }
    
    @staticmethod
    def _get_biological_parameters_data(patient_id, start_date, end_date):
        """Get biological parameters data for report"""
        parameters = ParametrePatient.query.filter(
            ParametrePatient.id_patient == patient_id,
            ParametrePatient.date_prise >= start_date,
            ParametrePatient.date_prise <= end_date
        ).order_by(ParametrePatient.date_prise).all()
        
        # Organize data by parameter type for charts
        chart_data = {
            'dates': [p.date_prise.strftime('%Y-%m-%d') for p in parameters],
            'glycemie_a_jeun': [float(p.glycemie_a_jeun) for p in parameters if p.glycemie_a_jeun],
            'hba1c': [float(p.hba1c) for p in parameters if p.hba1c],
            'imc': [float(p.imc) for p in parameters if p.imc],
            'tension_systolique': [p.tension_systolique for p in parameters if p.tension_systolique],
            'tension_diastolique': [p.tension_diastolique for p in parameters if p.tension_diastolique]
        }
        
        return {
            'parametres': [p.to_dict() for p in parameters],
            'donnees_graphiques': chart_data,
            'nombre_mesures': len(parameters),
            'periode_couverte': f"{start_date.isoformat()} au {end_date.isoformat()}"
        }