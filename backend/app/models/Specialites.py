from app.database import db

class Specialite(db.Model):
    __tablename__ = 'specialites'
    
    id_specialite = db.Column(db.Integer, primary_key=True)
    code_specialite = db.Column(db.String(10), unique=True, nullable=False)
    nom_specialite = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    actif = db.Column(db.Boolean, default=True)
    
    def to_dict(self):
        """Convert to dictionary for API response"""
        return {
            'id_specialite': self.id_specialite,
            'code_specialite': self.code_specialite,
            'nom_specialite': self.nom_specialite,
            'description': self.description,
            'actif': self.actif
        }