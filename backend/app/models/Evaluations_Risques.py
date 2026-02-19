from app.database import db
from datetime import datetime
import json

class EvaluationRisque(db.Model):
    __tablename__ = 'evaluations_risques'
    
    id_evaluation = db.Column(db.Integer, primary_key=True)
    id_patient = db.Column(db.Integer, db.ForeignKey('patients.id_patient'), nullable=False)
    id_utilisateur = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    date_evaluation = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    
    # Résultats IA
    niveau_risque = db.Column(db.String(20), nullable=False)
    score_risque = db.Column(db.Numeric(5, 2))  # Score numérique 0-100
    probabilite_complication = db.Column(db.Numeric(5, 4))  # Probabilité 0-1
    
    # Facteurs d'influence
    facteurs_influence = db.Column(db.JSON)
    
    # Détails techniques
    modele_version = db.Column(db.String(50))
    precision_modele = db.Column(db.Numeric(5, 2))
    parametres_entree = db.Column(db.JSON)
    
    recommendations = db.Column(db.Text)
    notes = db.Column(db.Text)
    
    # Relationships
    utilisateur = db.relationship('Utilisateur', foreign_keys=[id_utilisateur])
    
    def get_risk_color(self):
        """Get color for risk level"""
        colors = {
            'faible': 'success',
            'modere': 'warning',
            'eleve': 'danger'
        }
        return colors.get(self.niveau_risque, 'secondary')
    
    def get_risk_icon(self):
        """Get icon for risk level"""
        icons = {
            'faible': 'check-circle',
            'modere': 'exclamation-triangle',
            'eleve': 'exclamation-circle'
        }
        return icons.get(self.niveau_risque, 'info-circle')
    
    def parse_factors(self):
        """Parse influence factors from JSON"""
        if self.facteurs_influence:
            try:
                if isinstance(self.facteurs_influence, str):
                    return json.loads(self.facteurs_influence)
                return self.facteurs_influence
            except:
                return {}
        return {}
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_evaluation': self.id_evaluation,
            'id_patient': self.id_patient,
            'id_utilisateur': self.id_utilisateur,
            'utilisateur_nom': f"{self.utilisateur.prenom} {self.utilisateur.nom}" if self.utilisateur else None,
            'date_evaluation': self.date_evaluation.isoformat(),
            'niveau_risque': self.niveau_risque,
            'score_risque': float(self.score_risque) if self.score_risque else None,
            'probabilite_complication': float(self.probabilite_complication) if self.probabilite_complication else None,
            'couleur_risque': self.get_risk_color(),
            'icone_risque': self.get_risk_icon(),
            'facteurs_influence': self.parse_factors(),
            'modele_version': self.modele_version,
            'precision_modele': float(self.precision_modele) if self.precision_modele else None,
            'parametres_entree': self.parametres_entree if isinstance(self.parametres_entree, dict) else json.loads(self.parametres_entree) if self.parametres_entree else None,
            'recommendations': self.recommendations,
            'notes': self.notes
        }