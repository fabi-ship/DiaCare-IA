from app.database import db
from datetime import datetime

class AssignationPatient(db.Model):
    __tablename__ = 'assignations_patients'
    
    id_assignation = db.Column(db.Integer, primary_key=True)
    id_patient = db.Column(db.Integer, db.ForeignKey('patients.id_patient'), nullable=False)
    id_infirmier = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'), nullable=False)
    id_medecin = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    date_assignation = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    date_fin = db.Column(db.DateTime)
    statut = db.Column(db.String(20), default='actif')
    notes = db.Column(db.Text)
    
    # Relationships
    infirmier = db.relationship('Utilisateur', foreign_keys=[id_infirmier])
    medecin = db.relationship('Utilisateur', foreign_keys=[id_medecin])
    
    def is_active(self):
        """Check if assignment is active"""
        return self.statut == 'actif'
    
    def end_assignment(self, notes=None):
        """End the assignment"""
        self.statut = 'termine'
        self.date_fin = datetime.utcnow()
        if notes:
            self.notes = notes
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_assignation': self.id_assignation,
            'id_patient': self.id_patient,
            'id_infirmier': self.id_infirmier,
            'infirmier_nom': f"{self.infirmier.prenom} {self.infirmier.nom}" if self.infirmier else None,
            'id_medecin': self.id_medecin,
            'medecin_nom': f"{self.medecin.prenom} {self.medecin.nom}" if self.medecin else None,
            'date_assignation': self.date_assignation.isoformat(),
            'date_fin': self.date_fin.isoformat() if self.date_fin else None,
            'statut': self.statut,
            'est_active': self.is_active(),
            'notes': self.notes
        }