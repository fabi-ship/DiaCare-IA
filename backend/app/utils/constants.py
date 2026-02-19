"""
Constants used throughout the application
"""

# User roles
USER_ROLES = {
    'admin': 'Administrateur',
    'medecin': 'Médecin',
    'infirmier': 'Infirmier'
}

# Patient genders
PATIENT_GENDERS = {
    'homme': 'Homme',
    'femme': 'Femme',
    'autre': 'Autre'
}

# Diabetes types
DIABETES_TYPES = {
    'type1': 'Diabète de type 1',
    'type2': 'Diabète de type 2',
    'gestationnel': 'Diabète gestationnel',
    'autre': 'Autre'
}

# Risk levels
RISK_LEVELS = {
    'faible': 'Faible',
    'modere': 'Modéré',
    'eleve': 'Élevé'
}

# Alert severities
ALERT_SEVERITIES = {
    'info': 'Information',
    'warning': 'Avertissement',
    'critique': 'Critique'
}

# Consultation types
CONSULTATION_TYPES = [
    'Première consultation',
    'Consultation de suivi',
    'Consultation d\'urgence',
    'Consultation téléphonique'
]

# Exam types
EXAM_TYPES = [
    'Bilan glycémique',
    'Hémoglobine glyquée (HbA1c)',
    'Bilan lipidique',
    'Fonction rénale',
    'Fonction hépatique',
    'ECG',
    'Examen ophthalmologique'
]

# Report types
REPORT_TYPES = {
    'suivi_medical': 'Suivi médical',
    'risque_complications': 'Évaluation des risques',
    'parametres_biologiques': 'Paramètres biologiques'
}

# Units for measurements
UNITS = {
    'glycemie': 'g/L',
    'hba1c': '%',
    'tension': 'mmHg',
    'poids': 'kg',
    'taille': 'cm',
    'imc': 'kg/m²',
    'cholesterol': 'mg/dL',
    'triglycerides': 'mg/dL'
}

# Alert thresholds (default values)
DEFAULT_THRESHOLDS = {
    'glycemie_a_jeun': {
        'critique_sup': 2.5,
        'warning_sup': 1.8,
        'warning_inf': 0.7,
        'critique_inf': 0.5,
        'unite': 'g/L'
    },
    'glycemie_post_prandiale': {
        'critique_sup': 3.0,
        'warning_sup': 2.5,
        'unite': 'g/L'
    },
    'hba1c': {
        'critique_sup': 9.0,
        'warning_sup': 7.5,
        'unite': '%'
    },
    'tension_systolique': {
        'critique_sup': 180,
        'warning_sup': 140,
        'warning_inf': 90,
        'critique_inf': 70,
        'unite': 'mmHg'
    },
    'tension_diastolique': {
        'critique_sup': 110,
        'warning_sup': 90,
        'warning_inf': 60,
        'critique_inf': 50,
        'unite': 'mmHg'
    }
}

# IMC categories
IMC_CATEGORIES = {
    'maigreur': {'min': 0, 'max': 18.5, 'color': 'warning'},
    'normal': {'min': 18.5, 'max': 25, 'color': 'success'},
    'surpoids': {'min': 25, 'max': 30, 'color': 'warning'},
    'obesite': {'min': 30, 'max': 100, 'color': 'danger'}
}

# Blood pressure categories
BP_CATEGORIES = {
    'optimal': {'syst_max': 120, 'diast_max': 80, 'color': 'success'},
    'normal': {'syst_max': 130, 'diast_max': 85, 'color': 'success'},
    'normal_elevé': {'syst_max': 140, 'diast_max': 90, 'color': 'warning'},
    'hypertension_stade1': {'syst_max': 160, 'diast_max': 100, 'color': 'danger'},
    'hypertension_stade2': {'syst_max': 180, 'diast_max': 110, 'color': 'danger'},
    'hypertension_stade3': {'syst_max': 999, 'diast_max': 999, 'color': 'danger'}
}

# API Response codes
API_RESPONSES = {
    'SUCCESS': 200,
    'CREATED': 201,
    'BAD_REQUEST': 400,
    'UNAUTHORIZED': 401,
    'FORBIDDEN': 403,
    'NOT_FOUND': 404,
    'INTERNAL_ERROR': 500
}