from app.database import db
from datetime import datetime
import json

class ExamenMedical(db.Model):
    __tablename__ = 'examens_medicaux'
    
    id_examen = db.Column(db.Integer, primary_key=True)
    id_patient = db.Column(db.Integer, db.ForeignKey('patients.id_patient'), nullable=False)
    type_examen = db.Column(db.String(100), nullable=False)
    date_examen = db.Column(db.Date, nullable=False)
    date_resultat = db.Column(db.Date)
    laboratoire = db.Column(db.String(200))
    resultat = db.Column(db.JSON)
    interpretation = db.Column(db.Text)
    est_normal = db.Column(db.Boolean)
    notes = db.Column(db.Text)
    fichier_resultat = db.Column(db.String(500))
    
    def parse_resultat(self):
        """Parse exam results from JSON"""
        if self.resultat:
            try:
                if isinstance(self.resultat, str):
                    return json.loads(self.resultat)
                return self.resultat
            except:
                return {}
        return {}
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_examen': self.id_examen,
            'id_patient': self.id_patient,
            'type_examen': self.type_examen,
            'date_examen': self.date_examen.isoformat(),
            'date_resultat': self.date_resultat.isoformat() if self.date_resultat else None,
            'laboratoire': self.laboratoire,
            'resultat': self.parse_resultat(),
            'interpretation': self.interpretation,
            'est_normal': self.est_normal,
            'notes': self.notes,
            'fichier_resultat': self.fichier_resultat
        }