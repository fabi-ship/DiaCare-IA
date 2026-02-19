from app.database import db
from datetime import datetime
import json

class ConfigurationIA(db.Model):
    __tablename__ = 'configuration_ia'
    
    id_config = db.Column(db.Integer, primary_key=True)
    version_modele = db.Column(db.String(50), unique=True, nullable=False)
    nom_modele = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    
    # Hyperparamètres
    hyperparametres = db.Column(db.JSON, nullable=False)
    
    # Caractéristiques utilisées
    caracteristiques = db.Column(db.JSON, nullable=False)
    
    # Métriques
    precision_entrainement = db.Column(db.Numeric(5, 2))
    precision_test = db.Column(db.Numeric(5, 2))
    recall = db.Column(db.Numeric(5, 2))
    f1_score = db.Column(db.Numeric(5, 2))
    
    # Informations techniques
    algorithme = db.Column(db.String(100))
    bibliotheques = db.Column(db.Text)
    chemin_modele = db.Column(db.String(500))
    
    # Gestion
    statut = db.Column(db.String(20), default='actif')
    date_creation = db.Column(db.DateTime, default=datetime.utcnow)
    date_mise_a_jour = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    derniere_utilisation = db.Column(db.DateTime)
    
    def parse_hyperparametres(self):
        """Parse hyperparameters from JSON"""
        if self.hyperparametres:
            try:
                if isinstance(self.hyperparametres, str):
                    return json.loads(self.hyperparametres)
                return self.hyperparametres
            except:
                return {}
        return {}
    
    def parse_caracteristiques(self):
        """Parse features from JSON"""
        if self.caracteristiques:
            try:
                if isinstance(self.caracteristiques, str):
                    return json.loads(self.caracteristiques)
                return self.caracteristiques
            except:
                return []
        return []
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_config': self.id_config,
            'version_modele': self.version_modele,
            'nom_modele': self.nom_modele,
            'description': self.description,
            'hyperparametres': self.parse_hyperparametres(),
            'caracteristiques': self.parse_caracteristiques(),
            'precision_entrainement': float(self.precision_entrainement) if self.precision_entrainement else None,
            'precision_test': float(self.precision_test) if self.precision_test else None,
            'recall': float(self.recall) if self.recall else None,
            'f1_score': float(self.f1_score) if self.f1_score else None,
            'algorithme': self.algorithme,
            'bibliotheques': self.bibliotheques,
            'chemin_modele': self.chemin_modele,
            'statut': self.statut,
            'date_creation': self.date_creation.isoformat(),
            'date_mise_a_jour': self.date_mise_a_jour.isoformat() if self.date_mise_a_jour else None,
            'derniere_utilisation': self.derniere_utilisation.isoformat() if self.derniere_utilisation else None
        }