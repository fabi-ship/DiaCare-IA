from app.database import db
from datetime import datetime
import json

class HistoriqueEntrainementIA(db.Model):
    __tablename__ = 'historique_entrainement_ia'
    
    id_entrainement = db.Column(db.Integer, primary_key=True)
    id_config = db.Column(db.Integer, db.ForeignKey('configuration_ia.id_config'))
    date_debut = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    date_fin = db.Column(db.DateTime)
    duree_secondes = db.Column(db.Integer)
    
    # Données utilisées
    nb_patients_entrainement = db.Column(db.Integer)
    nb_patients_validation = db.Column(db.Integer)
    
    # Résultats
    precision_finale = db.Column(db.Numeric(5, 2))
    perte_finale = db.Column(db.Numeric(10, 6))
    autres_metriques = db.Column(db.JSON)
    
    # Suivi
    progression = db.Column(db.JSON)
    statut = db.Column(db.String(20), default='en_cours')
    message_erreur = db.Column(db.Text)
    logs = db.Column(db.Text)
    
    # Relationships
    configuration = db.relationship('ConfigurationIA', foreign_keys=[id_config])
    
    def parse_progression(self):
        """Parse progression data from JSON"""
        if self.progression:
            try:
                if isinstance(self.progression, str):
                    return json.loads(self.progression)
                return self.progression
            except:
                return {}
        return {}
    
    def parse_autres_metriques(self):
        """Parse other metrics from JSON"""
        if self.autres_metriques:
            try:
                if isinstance(self.autres_metriques, str):
                    return json.loads(self.autres_metriques)
                return self.autres_metriques
            except:
                return {}
        return {}
    
    def calculate_duration(self):
        """Calculate training duration"""
        if self.date_debut and self.date_fin:
            return (self.date_fin - self.date_debut).total_seconds()
        return None
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_entrainement': self.id_entrainement,
            'id_config': self.id_config,
            'date_debut': self.date_debut.isoformat(),
            'date_fin': self.date_fin.isoformat() if self.date_fin else None,
            'duree_secondes': self.duree_secondes or self.calculate_duration(),
            'nb_patients_entrainement': self.nb_patients_entrainement,
            'nb_patients_validation': self.nb_patients_validation,
            'precision_finale': float(self.precision_finale) if self.precision_finale else None,
            'perte_finale': float(self.perte_finale) if self.perte_finale else None,
            'autres_metriques': self.parse_autres_metriques(),
            'progression': self.parse_progression(),
            'statut': self.statut,
            'message_erreur': self.message_erreur
        }