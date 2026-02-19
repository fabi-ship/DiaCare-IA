from app.database import db
from datetime import datetime
import json

class Rapport(db.Model):
    __tablename__ = 'rapports'
    
    id_rapport = db.Column(db.Integer, primary_key=True)
    id_patient = db.Column(db.Integer, db.ForeignKey('patients.id_patient'), nullable=False)
    id_utilisateur_generateur = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'), nullable=False)
    type_rapport = db.Column(db.String(50), nullable=False)
    periode_debut = db.Column(db.Date)
    periode_fin = db.Column(db.Date)
    date_generation = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    contenu = db.Column(db.JSON)
    chemin_fichier = db.Column(db.String(500))
    format = db.Column(db.String(20), default='pdf')
    statut = db.Column(db.String(20), default='genere')
    
    # Relationships
    generateur = db.relationship('Utilisateur', foreign_keys=[id_utilisateur_generateur])
    
    def parse_contenu(self):
        """Parse report content from JSON"""
        if self.contenu:
            try:
                if isinstance(self.contenu, str):
                    return json.loads(self.contenu)
                return self.contenu
            except:
                return {}
        return {}
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_rapport': self.id_rapport,
            'id_patient': self.id_patient,
            'id_utilisateur_generateur': self.id_utilisateur_generateur,
            'generateur_nom': f"{self.generateur.prenom} {self.generateur.nom}" if self.generateur else None,
            'type_rapport': self.type_rapport,
            'periode_debut': self.periode_debut.isoformat() if self.periode_debut else None,
            'periode_fin': self.periode_fin.isoformat() if self.periode_fin else None,
            'date_generation': self.date_generation.isoformat(),
            'contenu': self.parse_contenu(),
            'chemin_fichier': self.chemin_fichier,
            'format': self.format,
            'statut': self.statut
        }