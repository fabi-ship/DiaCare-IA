from app.database import db
from datetime import datetime

class Traitement(db.Model):
    __tablename__ = 'traitements'
    
    id_traitement = db.Column(db.Integer, primary_key=True)
    id_patient = db.Column(db.Integer, db.ForeignKey('patients.id_patient'), nullable=False)
    id_medecin = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    date_prescription = db.Column(db.Date, nullable=False)
    medicament = db.Column(db.String(200), nullable=False)
    posologie = db.Column(db.Text, nullable=False)
    frequence = db.Column(db.String(100))
    duree_jours = db.Column(db.Integer)
    date_debut = db.Column(db.Date)
    date_fin = db.Column(db.Date)
    statut = db.Column(db.String(20), default='actif')
    effets_secondaires = db.Column(db.Text)
    efficacite = db.Column(db.String(50))
    notes = db.Column(db.Text)
    
    # Relationships
    medecin = db.relationship('Utilisateur', foreign_keys=[id_medecin])
    
    def is_active(self):
        """Check if treatment is active"""
        return self.statut == 'actif'
    
    def is_completed(self):
        """Check if treatment is completed"""
        return self.statut == 'termine'
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_traitement': self.id_traitement,
            'id_patient': self.id_patient,
            'id_medecin': self.id_medecin,
            'medecin_nom': f"{self.medecin.prenom} {self.medecin.nom}" if self.medecin else None,
            'date_prescription': self.date_prescription.isoformat(),
            'medicament': self.medicament,
            'posologie': self.posologie,
            'frequence': self.frequence,
            'duree_jours': self.duree_jours,
            'date_debut': self.date_debut.isoformat() if self.date_debut else None,
            'date_fin': self.date_fin.isoformat() if self.date_fin else None,
            'statut': self.statut,
            'est_actif': self.is_active(),
            'est_termine': self.is_completed(),
            'effets_secondaires': self.effets_secondaires,
            'efficacite': self.efficacite,
            'notes': self.notes
        }