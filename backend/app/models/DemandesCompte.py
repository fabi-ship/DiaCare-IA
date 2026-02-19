from app.database import db
from datetime import datetime

class DemandeCompte(db.Model):
    __tablename__ = 'demandes_compte'
    
    id_demande = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(255), nullable=False)
    telephone = db.Column(db.String(20), nullable=False)
    hopital = db.Column(db.String(200), nullable=False)
    specialite = db.Column(db.String(100), nullable=False)
    role = db.Column(db.String(20), nullable=False)
    matricule = db.Column(db.String(50))
    statut = db.Column(db.String(20), default='en_attente')
    date_demande = db.Column(db.DateTime, default=datetime.utcnow)
    date_traitement = db.Column(db.DateTime)
    id_administrateur = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    notes_rejet = db.Column(db.Text)
    
    # Relation avec l'administrateur qui a traité la demande
    administrateur = db.relationship('Utilisateur', foreign_keys=[id_administrateur])
    
    def to_dict(self):
        """Convertir en dictionnaire pour l'API"""
        admin_nom = None
        if self.administrateur:
            admin_nom = f"{self.administrateur.prenom} {self.administrateur.nom}"
            
        return {
            'id_demande': self.id_demande,
            'nom': self.nom,
            'prenom': self.prenom,
            'email': self.email,
            'telephone': self.telephone,
            'hopital': self.hopital,
            'specialite': self.specialite,
            'role': self.role,
            'role_label': "Médecin" if self.role == "medecin" else 
                          "Infirmier" if self.role == "infirmier" else "Administrateur",
            'matricule': self.matricule,
            'statut': self.statut,
            'statut_label': "En attente" if self.statut == "en_attente" else
                           "Approuvé" if self.statut == "approuve" else "Rejeté",
            'date_demande': self.date_demande.isoformat() if self.date_demande else None,
            'date_demande_formatee': self.date_demande.strftime('%d/%m/%Y %H:%M') if self.date_demande else None,
            'date_traitement': self.date_traitement.isoformat() if self.date_traitement else None,
            'date_traitement_formatee': self.date_traitement.strftime('%d/%m/%Y %H:%M') if self.date_traitement else None,
            'id_administrateur': self.id_administrateur,
            'administrateur_nom': admin_nom,
            'notes_rejet': self.notes_rejet
        }
    
    @classmethod
    def get_en_attente(cls):
        """Récupérer toutes les demandes en attente"""
        return cls.query.filter_by(statut='en_attente').order_by(cls.date_demande.desc()).all()
    
    @classmethod
    def get_traitees(cls):
        """Récupérer toutes les demandes traitées"""
        return cls.query.filter(cls.statut.in_(['approuve', 'rejete'])).order_by(cls.date_traitement.desc()).all()
    
    def approuver(self, admin_id):
        """Approuver la demande"""
        self.statut = 'approuve'
        self.date_traitement = datetime.utcnow()
        self.id_administrateur = admin_id
        
    def rejeter(self, admin_id, notes=None):
        """Rejeter la demande"""
        self.statut = 'rejete'
        self.date_traitement = datetime.utcnow()
        self.id_administrateur = admin_id
        if notes:
            self.notes_rejet = notes