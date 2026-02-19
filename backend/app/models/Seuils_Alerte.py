from app.database import db
from datetime import datetime

class SeuilAlerte(db.Model):
    __tablename__ = 'seuils_alerte'
    
    id_seuil = db.Column(db.Integer, primary_key=True)
    parametre = db.Column(db.String(100), unique=True, nullable=False)
    seuil_critique_inf = db.Column(db.Numeric(10, 2))
    seuil_critique_sup = db.Column(db.Numeric(10, 2))
    seuil_warning_inf = db.Column(db.Numeric(10, 2))
    seuil_warning_sup = db.Column(db.Numeric(10, 2))
    unite = db.Column(db.String(50))
    description = db.Column(db.Text)
    actif = db.Column(db.Boolean, default=True)
    date_mise_a_jour = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    id_utilisateur_maj = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    
    # Relationships
    utilisateur_maj = db.relationship('Utilisateur', foreign_keys=[id_utilisateur_maj])
    
    def check_value(self, value):
        """Check if value exceeds thresholds"""
        if not self.actif or value is None:
            return None
        
        value_float = float(value)
        
        # Check critical thresholds
        if self.seuil_critique_sup and value_float > float(self.seuil_critique_sup):
            return 'critique_sup'
        if self.seuil_critique_inf and value_float < float(self.seuil_critique_inf):
            return 'critique_inf'
        
        # Check warning thresholds
        if self.seuil_warning_sup and value_float > float(self.seuil_warning_sup):
            return 'warning_sup'
        if self.seuil_warning_inf and value_float < float(self.seuil_warning_inf):
            return 'warning_inf'
        
        return 'normal'
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_seuil': self.id_seuil,
            'parametre': self.parametre,
            'seuil_critique_inf': float(self.seuil_critique_inf) if self.seuil_critique_inf else None,
            'seuil_critique_sup': float(self.seuil_critique_sup) if self.seuil_critique_sup else None,
            'seuil_warning_inf': float(self.seuil_warning_inf) if self.seuil_warning_inf else None,
            'seuil_warning_sup': float(self.seuil_warning_sup) if self.seuil_warning_sup else None,
            'unite': self.unite,
            'description': self.description,
            'actif': self.actif,
            'date_mise_a_jour': self.date_mise_a_jour.isoformat(),
            'id_utilisateur_maj': self.id_utilisateur_maj,
            'utilisateur_maj_nom': f"{self.utilisateur_maj.prenom} {self.utilisateur_maj.nom}" if self.utilisateur_maj else None
        }