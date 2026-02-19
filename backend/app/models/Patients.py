from app.database import db
from datetime import datetime, date
from dateutil.relativedelta import relativedelta

class Patient(db.Model):
    __tablename__ = 'patients'
    
    id_patient = db.Column(db.Integer, primary_key=True)
    code_patient = db.Column(db.String(50), unique=True, nullable=False)
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    date_naissance = db.Column(db.Date, nullable=False)
    genre = db.Column(db.String(10))
    date_diagnostic = db.Column(db.Date, nullable=False)
    type_diabete = db.Column(db.String(50))
    taille = db.Column(db.Numeric(5, 2))
    adresse = db.Column(db.Text)
    ville = db.Column(db.String(100))
    telephone = db.Column(db.String(20))
    email = db.Column(db.String(255))
    contact_urgence = db.Column(db.String(100))
    tel_urgence = db.Column(db.String(20))
    notes_medicales = db.Column(db.Text)
    id_medecin_referent = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    date_creation = db.Column(db.DateTime, default=datetime.utcnow)
    date_mise_a_jour = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # RELATIONS CORRIGÉES - plus de conflits de noms
    medecin_traitant = db.relationship('Utilisateur', 
                                       foreign_keys=[id_medecin_referent],
                                       back_populates='patients_assignes')
    
    parametres = db.relationship('ParametrePatient', 
                                 backref='patient_associe', 
                                 lazy='dynamic',
                                 order_by='desc(ParametrePatient.date_prise)')
    
    evaluations_risques = db.relationship('EvaluationRisque', 
                                         backref='patient_associe', 
                                         lazy='dynamic',
                                         order_by='desc(EvaluationRisque.date_evaluation)')
    
    consultations = db.relationship('Consultation', 
                                    backref='patient_consulte', 
                                    lazy='dynamic',
                                    order_by='desc(Consultation.date_consultation)')
    
    traitements = db.relationship('Traitement', 
                                  backref='patient_traite', 
                                  lazy='dynamic',
                                  order_by='desc(Traitement.date_prescription)')
    
    examens = db.relationship('ExamenMedical', 
                              backref='patient_examine', 
                              lazy='dynamic',
                              order_by='desc(ExamenMedical.date_examen)')
    
    assignations = db.relationship('AssignationPatient', 
                                   backref='patient_assigne', 
                                   lazy='dynamic')
    
    alertes = db.relationship('Alerte', 
                              backref='patient_alerte', 
                              lazy='dynamic',
                              order_by='desc(Alerte.date_creation)')
    
    rapports = db.relationship('Rapport', 
                               backref='patient_rapport', 
                               lazy='dynamic',
                               order_by='desc(Rapport.date_generation)')

    def get_age(self):
        if self.date_naissance:
            today = date.today()
            age = today.year - self.date_naissance.year
            if (today.month, today.day) < (self.date_naissance.month, self.date_naissance.day):
                age -= 1
            return age
        return None

    def get_diabetes_duration(self):
        if self.date_diagnostic:
            today = date.today()
            duration = relativedelta(today, self.date_diagnostic)
            return duration.years + duration.months / 12
        return 0

    def get_last_parameters(self):
        return self.parametres.first()

    def get_last_risk_evaluation(self):
        return self.evaluations_risques.first()

    def to_dict(self, include_details=False):
        base_info = {
            'id_patient': self.id_patient,
            'code_patient': self.code_patient,
            'nom': self.nom,
            'prenom': self.prenom,
            'date_naissance': self.date_naissance.isoformat(),
            'age': self.get_age(),
            'genre': self.genre,
            'date_diagnostic': self.date_diagnostic.isoformat(),
            'duree_diabete': round(self.get_diabetes_duration(), 1),
            'type_diabete': self.type_diabete,
            'taille': float(self.taille) if self.taille else None,
            'ville': self.ville,
            'telephone': self.telephone,
            'email': self.email,
            'id_medecin_referent': self.id_medecin_referent,
            'medecin_nom': f"{self.medecin_traitant.prenom} {self.medecin_traitant.nom}" if self.medecin_traitant else None,
            'date_creation': self.date_creation.isoformat()
        }

        if include_details:
            last_params = self.get_last_parameters()
            last_risk = self.get_last_risk_evaluation()
            
            base_info.update({
                'derniers_parametres': last_params.to_dict() if last_params else None,
                'derniere_evaluation': last_risk.to_dict() if last_risk else None,
                'nombre_consultations': self.consultations.count(),
                'nombre_traitements': self.traitements.count(),
                'nombre_alertes': self.alertes.filter_by(statut='active').count()
            })

        return base_info