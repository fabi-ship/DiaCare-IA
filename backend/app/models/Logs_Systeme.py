from app.database import db
from datetime import datetime
import json

class LogSysteme(db.Model):
    __tablename__ = 'logs_systeme'
    
    id_log = db.Column(db.Integer, primary_key=True)
    id_utilisateur = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    type_action = db.Column(db.String(50), nullable=False)
    entite = db.Column(db.String(100))
    id_entite = db.Column(db.Integer)
    details = db.Column(db.JSON)
    ip_adresse = db.Column(db.String(45))
    user_agent = db.Column(db.Text)
    date_action = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    statut = db.Column(db.String(20), default='succes')
    
    # Relationships
    utilisateur = db.relationship('Utilisateur', foreign_keys=[id_utilisateur])
    
    def parse_details(self):
        """Parse log details from JSON"""
        if self.details:
            try:
                if isinstance(self.details, str):
                    return json.loads(self.details)
                return self.details
            except:
                return {}
        return {}
    
    @classmethod
    def log_action(cls, user_id, action_type, entity=None, entity_id=None, 
                   details=None, ip=None, user_agent=None, status='succes'):
        """Create a new log entry"""
        log = cls(
            id_utilisateur=user_id,
            type_action=action_type,
            entite=entity,
            id_entite=entity_id,
            details=details,
            ip_adresse=ip,
            user_agent=user_agent,
            statut=status
        )
        db.session.add(log)
        db.session.commit()
        return log
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_log': self.id_log,
            'id_utilisateur': self.id_utilisateur,
            'utilisateur_nom': f"{self.utilisateur.prenom} {self.utilisateur.nom}" if self.utilisateur else None,
            'type_action': self.type_action,
            'entite': self.entite,
            'id_entite': self.id_entite,
            'details': self.parse_details(),
            'ip_adresse': self.ip_adresse,
            'date_action': self.date_action.isoformat(),
            'statut': self.statut
        }