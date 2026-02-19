from app.models.Patients import Patient
from app.models.Parametres_Patients import ParametrePatient
from app.models.Assignations_Patients import AssignationPatient
from app.models.Logs_Systeme import LogSysteme
from app.database import db
from datetime import datetime, date
import random
import string

class PatientService:
    
    @staticmethod
    def generate_patient_code():
        """Generate unique patient code"""
        prefix = "PAT"
        year = datetime.now().strftime('%y')
        random_part = ''.join(random.choices(string.digits, k=6))
        return f"{prefix}{year}{random_part}"
    
    @staticmethod
    def create_patient(patient_data, creator_id=None):
        """Create a new patient"""
        # Generate unique patient code
        patient_code = PatientService.generate_patient_code()
        while Patient.query.filter_by(code_patient=patient_code).first():
            patient_code = PatientService.generate_patient_code()
        
        # Create patient
        patient = Patient(
            code_patient=patient_code,
            nom=patient_data['nom'],
            prenom=patient_data['prenom'],
            date_naissance=datetime.strptime(patient_data['date_naissance'], '%Y-%m-%d').date(),
            genre=patient_data.get('genre'),
            date_diagnostic=datetime.strptime(patient_data['date_diagnostic'], '%Y-%m-%d').date(),
            type_diabete=patient_data.get('type_diabete'),
            taille=patient_data.get('taille'),
            adresse=patient_data.get('adresse'),
            ville=patient_data.get('ville'),
            telephone=patient_data.get('telephone'),
            email=patient_data.get('email'),
            contact_urgence=patient_data.get('contact_urgence'),
            tel_urgence=patient_data.get('tel_urgence'),
            notes_medicales=patient_data.get('notes_medicales'),
            id_medecin_referent=patient_data.get('id_medecin_referent')
        )
        
        db.session.add(patient)
        db.session.commit()
        
        # Log creation
        LogSysteme.log_action(
            user_id=creator_id,
            action_type='creation_patient',
            entity='patients',
            entity_id=patient.id_patient,
            details={'code_patient': patient.code_patient},
            status='succes'
        )
        
        return patient
    
    @staticmethod
    def update_patient(patient_id, update_data, updater_id=None):
        """Update patient information"""
        patient = Patient.query.get(patient_id)
        if not patient:
            return None, "Patient non trouvé"
        
        # Convert date strings to date objects
        date_fields = ['date_naissance', 'date_diagnostic']
        for field in date_fields:
            if field in update_data and update_data[field]:
                update_data[field] = datetime.strptime(update_data[field], '%Y-%m-%d').date()
        
        # Update fields
        for key, value in update_data.items():
            if hasattr(patient, key):
                setattr(patient, key, value)
        
        db.session.commit()
        
        # Log update
        LogSysteme.log_action(
            user_id=updater_id,
            action_type='modification_patient',
            entity='patients',
            entity_id=patient.id_patient,
            details={'champs_modifies': list(update_data.keys())},
            status='succes'
        )
        
        return patient, None
    
    @staticmethod
    def add_parameters(patient_id, parameters_data, user_id):
        """Add new parameters for a patient"""
        patient = Patient.query.get(patient_id)
        if not patient:
            return None, "Patient non trouvé"
        
        # Create parameters record
        params = ParametrePatient(
            id_patient=patient_id,
            id_utilisateur=user_id,
            glycemie_a_jeun=parameters_data.get('glycemie_a_jeun'),
            glycemie_post_prandiale=parameters_data.get('glycemie_post_prandiale'),
            hba1c=parameters_data.get('hba1c'),
            tension_systolique=parameters_data.get('tension_systolique'),
            tension_diastolique=parameters_data.get('tension_diastolique'),
            poids=parameters_data.get('poids'),
            taille=parameters_data.get('taille'),
            frequence_cardiaque=parameters_data.get('frequence_cardiaque'),
            cholesterol_total=parameters_data.get('cholesterol_total'),
            cholesterol_ldl=parameters_data.get('cholesterol_ldl'),
            cholesterol_hdl=parameters_data.get('cholesterol_hdl'),
            triglycerides=parameters_data.get('triglycerides'),
            notes=parameters_data.get('notes')
        )
        
        # Calculate IMC
        if params.poids and params.taille:
            params.imc = params.calculate_imc()
        
        db.session.add(params)
        db.session.commit()
        
        # Log parameter addition
        LogSysteme.log_action(
            user_id=user_id,
            action_type='ajout_parametres',
            entity='parametres_patients',
            entity_id=params.id_parametre,
            details={'patient_id': patient_id},
            status='succes'
        )
        
        return params, None
    
    @staticmethod
    def get_patient_parameters(patient_id, limit=100, offset=0):
        """Get patient parameters with pagination"""
        return ParametrePatient.query.filter_by(id_patient=patient_id)\
            .order_by(ParametrePatient.date_prise.desc())\
            .offset(offset)\
            .limit(limit)\
            .all()
    
    @staticmethod
    def assign_patient_to_nurse(patient_id, nurse_id, doctor_id=None, notes=None):
        """Assign patient to a nurse"""
        # Check if active assignment already exists
        existing = AssignationPatient.query.filter_by(
            id_patient=patient_id,
            id_infirmier=nurse_id,
            statut='actif'
        ).first()
        
        if existing:
            return None, "Patient déjà assigné à cet infirmier"
        
        assignment = AssignationPatient(
            id_patient=patient_id,
            id_infirmier=nurse_id,
            id_medecin=doctor_id,
            notes=notes
        )
        
        db.session.add(assignment)
        db.session.commit()
        
        # Log assignment
        LogSysteme.log_action(
            user_id=doctor_id,
            action_type='assignation_patient',
            entity='assignations_patients',
            entity_id=assignment.id_assignation,
            details={'patient_id': patient_id, 'infirmier_id': nurse_id},
            status='succes'
        )
        
        return assignment, None
    
    @staticmethod
    def search_patients(query=None, doctor_id=None, nurse_id=None, limit=50):
        """Search patients with various filters"""
        search_query = Patient.query
        
        if query:
            search_query = search_query.filter(
                (Patient.nom.ilike(f'%{query}%')) |
                (Patient.prenom.ilike(f'%{query}%')) |
                (Patient.code_patient.ilike(f'%{query}%')) |
                (Patient.email.ilike(f'%{query}%'))
            )
        
        if doctor_id:
            search_query = search_query.filter_by(id_medecin_referent=doctor_id)
        
        if nurse_id:
            # Get patient IDs assigned to this nurse
            assignments = AssignationPatient.query.filter_by(
                id_infirmier=nurse_id,
                statut='actif'
            ).all()
            patient_ids = [a.id_patient for a in assignments]
            if patient_ids:
                search_query = search_query.filter(Patient.id_patient.in_(patient_ids))
            else:
                return []  # No patients assigned
        
        return search_query.order_by(Patient.nom, Patient.prenom).limit(limit).all()