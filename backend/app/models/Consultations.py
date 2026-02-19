from app.database import db
from datetime import datetime

class Consultation(db.Model):
    __tablename__ = 'consultations'
    
    id_consultation = db.Column(db.Integer, primary_key=True)
    id_patient = db.Column(db.Integer, db.ForeignKey('patients.id_patient'), nullable=False)
    id_medecin = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'), nullable=False)
    date_consultation = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    type_consultation = db.Column(db.String(50))
    motif = db.Column(db.Text)
    examen_clinique = db.Column(db.Text)
    prescription = db.Column(db.Text)
    recommendations = db.Column(db.Text)
    prochaine_consultation = db.Column(db.Date)
    statut = db.Column(db.String(20), default='termine')
    
    # Relationships
    medecin = db.relationship('Utilisateur', foreign_keys=[id_medecin])
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_consultation': self.id_consultation,
            'id_patient': self.id_patient,
            'id_medecin': self.id_medecin,
            'medecin_nom': f"{self.medecin.prenom} {self.medecin.nom}" if self.medecin else None,
            'date_consultation': self.date_consultation.isoformat(),
            'type_consultation': self.type_consultation,
            'motif': self.motif,
            'examen_clinique': self.examen_clinique,
            'prescription': self.prescription,
            'recommendations': self.recommendations,
            'prochaine_consultation': self.prochaine_consultation.isoformat() if self.prochaine_consultation else None,
            'statut': self.statut
        }