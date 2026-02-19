from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

# Import all models to ensure they are registered with SQLAlchemy
from app.models.Utilisateurs import Utilisateur
from app.models.Patients import Patient
from app.models.Parametres_Patients import ParametrePatient
from app.models.Evaluations_Risques import EvaluationRisque
from app.models.Alertes import Alerte
from app.models.Consultations import Consultation
from app.models.Traitements import Traitement
from app.models.Examens_Medicaux import ExamenMedical
from app.models.Rapports import Rapport
from app.models.Specialites import Specialite
from app.models.Assignations_Patients import AssignationPatient
from app.models.Configuration_IA import ConfigurationIA
from app.models.Historique_Entrainement_IA import HistoriqueEntrainementIA
from app.models.Seuils_Alerte import SeuilAlerte
from app.models.Logs_Systeme import LogSysteme