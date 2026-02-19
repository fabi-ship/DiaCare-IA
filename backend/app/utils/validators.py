import re
from datetime import datetime

class Validators:
    
    @staticmethod
    def validate_email(email):
        """Validate email format"""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return re.match(pattern, email) is not None
    
    @staticmethod
    def validate_phone(phone):
        """Validate phone number format (Cameroon)"""
        # Accepts formats: +2376XXXXXXXX or 6XXXXXXXX
        pattern = r'^(\+237[6-8][0-9]{8}|[6-8][0-9]{8})$'
        return re.match(pattern, phone) is not None
    
    @staticmethod
    def validate_date(date_str, date_format='%Y-%m-%d'):
        """Validate date string format"""
        try:
            datetime.strptime(date_str, date_format)
            return True
        except ValueError:
            return False
    
    @staticmethod
    def validate_glucose(value):
        """Validate glucose value (g/L)"""
        try:
            glucose = float(value)
            return 0 <= glucose <= 10  # Reasonable range
        except (ValueError, TypeError):
            return False
    
    @staticmethod
    def validate_hba1c(value):
        """Validate HbA1c value (%)"""
        try:
            hba1c = float(value)
            return 3 <= hba1c <= 15  # Reasonable range
        except (ValueError, TypeError):
            return False
    
    @staticmethod
    def validate_blood_pressure(systolic, diastolic):
        """Validate blood pressure values"""
        try:
            syst = int(systolic)
            diast = int(diastolic)
            return 50 <= syst <= 250 and 30 <= diast <= 150
        except (ValueError, TypeError):
            return False
    
    @staticmethod
    def validate_imc(imc):
        """Validate IMC value"""
        try:
            imc_val = float(imc)
            return 10 <= imc_val <= 60  # Reasonable range
        except (ValueError, TypeError):
            return False
    
    @staticmethod
    def validate_patient_data(data):
        """Validate patient data"""
        errors = []
        
        # Required fields
        required = ['nom', 'prenom', 'date_naissance', 'date_diagnostic']
        for field in required:
            if not data.get(field):
                errors.append(f"Champ requis: {field}")
        
        # Validate dates
        if data.get('date_naissance'):
            if not Validators.validate_date(data['date_naissance']):
                errors.append("Format de date de naissance invalide (YYYY-MM-DD)")
        
        if data.get('date_diagnostic'):
            if not Validators.validate_date(data['date_diagnostic']):
                errors.append("Format de date de diagnostic invalide (YYYY-MM-DD)")
        
        # Validate email if provided
        if data.get('email') and not Validators.validate_email(data['email']):
            errors.append("Format d'email invalide")
        
        # Validate phone if provided
        if data.get('telephone') and not Validators.validate_phone(data['telephone']):
            errors.append("Format de téléphone invalide")
        
        return errors