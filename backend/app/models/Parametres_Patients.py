from app.database import db
from datetime import datetime
from decimal import Decimal

class ParametrePatient(db.Model):
    __tablename__ = 'parametres_patients'
    
    id_parametre = db.Column(db.Integer, primary_key=True)
    id_patient = db.Column(db.Integer, db.ForeignKey('patients.id_patient'), nullable=False)
    id_utilisateur = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'), nullable=False)
    date_prise = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    
    # Glycémie
    glycemie_a_jeun = db.Column(db.Numeric(5, 2))  # g/L
    glycemie_post_prandiale = db.Column(db.Numeric(5, 2))  # g/L
    
    # HbA1c
    hba1c = db.Column(db.Numeric(4, 2))  # %
    
    # Tension artérielle
    tension_systolique = db.Column(db.Integer)
    tension_diastolique = db.Column(db.Integer)
    
    # Poids et taille
    poids = db.Column(db.Numeric(5, 2))  # kg
    taille = db.Column(db.Numeric(5, 2))  # cm
    
    # Calculés automatiquement
    imc = db.Column(db.Numeric(4, 2))
    
    # Autres paramètres
    frequence_cardiaque = db.Column(db.Integer)
    cholesterol_total = db.Column(db.Numeric(5, 2))
    cholesterol_ldl = db.Column(db.Numeric(5, 2))
    cholesterol_hdl = db.Column(db.Numeric(5, 2))
    triglycerides = db.Column(db.Numeric(5, 2))
    
    notes = db.Column(db.Text)
    est_critique = db.Column(db.Boolean, default=False)
    
    # Relationships
    utilisateur = db.relationship('Utilisateur', foreign_keys=[id_utilisateur])
    
    def calculate_imc(self):
        """Calculate IMC from weight and height"""
        if self.poids and self.taille and self.taille > 0:
            taille_m = float(self.taille) / 100  # Convert cm to m
            imc_value = float(self.poids) / (taille_m * taille_m)
            return Decimal(str(round(imc_value, 2)))
        return None
    
    def get_imc_category(self):
        """Get IMC category"""
        if not self.imc:
            return None
        
        imc_value = float(self.imc)
        if imc_value < 18.5:
            return 'maigreur'
        elif imc_value < 25:
            return 'normal'
        elif imc_value < 30:
            return 'surpoids'
        else:
            return 'obesite'
    
    def get_tension_category(self):
        """Get blood pressure category"""
        if not self.tension_systolique or not self.tension_diastolique:
            return None
        
        syst = self.tension_systolique
        diast = self.tension_diastolique
        
        if syst < 120 and diast < 80:
            return 'optimal'
        elif syst < 130 and diast < 85:
            return 'normal'
        elif syst < 140 and diast < 90:
            return 'normal_elevé'
        elif syst < 160 and diast < 100:
            return 'hypertension_stade1'
        elif syst < 180 and diast < 110:
            return 'hypertension_stade2'
        else:
            return 'hypertension_stade3'
    
    def check_critical_values(self, thresholds):
        """Check if any parameter exceeds critical thresholds"""
        critical = False
        
        if self.glycemie_a_jeun and float(self.glycemie_a_jeun) > thresholds.get('glycemie_a_jeun', 2.5):
            critical = True
        
        if self.glycemie_post_prandiale and float(self.glycemie_post_prandiale) > thresholds.get('glycemie_post_prandiale', 3.0):
            critical = True
        
        if self.hba1c and float(self.hba1c) > thresholds.get('hba1c', 9.0):
            critical = True
        
        if self.tension_systolique and self.tension_systolique > thresholds.get('tension_systolique', 180):
            critical = True
        
        if self.tension_diastolique and self.tension_diastolique > thresholds.get('tension_diastolique', 110):
            critical = True
        
        return critical
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_parametre': self.id_parametre,
            'id_patient': self.id_patient,
            'id_utilisateur': self.id_utilisateur,
            'utilisateur_nom': f"{self.utilisateur.prenom} {self.utilisateur.nom}" if self.utilisateur else None,
            'date_prise': self.date_prise.isoformat(),
            'glycemie_a_jeun': float(self.glycemie_a_jeun) if self.glycemie_a_jeun else None,
            'glycemie_post_prandiale': float(self.glycemie_post_prandiale) if self.glycemie_post_prandiale else None,
            'hba1c': float(self.hba1c) if self.hba1c else None,
            'tension_systolique': self.tension_systolique,
            'tension_diastolique': self.tension_diastolique,
            'tension': f"{self.tension_systolique}/{self.tension_diastolique}" if self.tension_systolique and self.tension_diastolique else None,
            'tension_categorie': self.get_tension_category(),
            'poids': float(self.poids) if self.poids else None,
            'taille': float(self.taille) if self.taille else None,
            'imc': float(self.imc) if self.imc else None,
            'imc_categorie': self.get_imc_category(),
            'frequence_cardiaque': self.frequence_cardiaque,
            'cholesterol_total': float(self.cholesterol_total) if self.cholesterol_total else None,
            'cholesterol_ldl': float(self.cholesterol_ldl) if self.cholesterol_ldl else None,
            'cholesterol_hdl': float(self.cholesterol_hdl) if self.cholesterol_hdl else None,
            'triglycerides': float(self.triglycerides) if self.triglycerides else None,
            'notes': self.notes,
            'est_critique': self.est_critique
        }