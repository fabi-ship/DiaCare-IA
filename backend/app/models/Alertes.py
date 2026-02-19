from app.database import db
from datetime import datetime

class Alerte(db.Model):
    __tablename__ = 'alertes'
    
    id_alerte = db.Column(db.Integer, primary_key=True)
    id_patient = db.Column(db.Integer, db.ForeignKey('patients.id_patient'))
    id_parametre = db.Column(db.Integer, db.ForeignKey('parametres_patients.id_parametre'))
    id_utilisateur_createur = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    type_alerte = db.Column(db.String(50), nullable=False)
    severite = db.Column(db.String(20), nullable=False)
    message = db.Column(db.Text, nullable=False)
    parametre_concern = db.Column(db.String(100))
    valeur_actuelle = db.Column(db.String(50))
    valeur_seuil = db.Column(db.String(50))
    date_creation = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    date_resolution = db.Column(db.DateTime)
    id_utilisateur_resolveur = db.Column(db.Integer, db.ForeignKey('utilisateurs.id_utilisateur'))
    statut = db.Column(db.String(20), default='active')
    notes = db.Column(db.Text)

    # RELATIONS CORRIGÉES - Attention aux noms !
    patient = db.relationship('Patient', 
                              foreign_keys=[id_patient], 
                              back_populates='alertes')
    
    parametre = db.relationship('ParametrePatient', 
                                foreign_keys=[id_parametre])
    
    # ICI LA CORRECTION : on utilise back_populates avec les noms exacts
    createur = db.relationship('Utilisateur', 
                               foreign_keys=[id_utilisateur_createur], 
                               back_populates='alertes_crees')  # ← changé de 'alertes_creees' à 'alertes_crees'
    
    resolveur = db.relationship('Utilisateur', 
                                foreign_keys=[id_utilisateur_resolveur], 
                                back_populates='alertes_resolues')

    def get_severity_color(self):
        """Obtenir la couleur pour la sévérité"""
        colors = {
            'critique': 'danger',
            'haute': 'warning',
            'moyenne': 'info',
            'basse': 'secondary'
        }
        return colors.get(self.severite, 'secondary')

    def get_severity_icon(self):
        """Obtenir l'icône pour la sévérité"""
        icons = {
            'critique': 'exclamation-circle',
            'haute': 'exclamation-triangle',
            'moyenne': 'info-circle',
            'basse': 'bell'
        }
        return icons.get(self.severite, 'bell')

    def is_active(self):
        """Vérifier si l'alerte est active"""
        return self.statut == 'active'

    def resolve(self, user_id, notes=None):
        """Résoudre l'alerte"""
        self.statut = 'resolue'
        self.date_resolution = datetime.utcnow()
        self.id_utilisateur_resolveur = user_id
        if notes:
            self.notes = notes

    def to_dict(self):
        """Convertir en dictionnaire pour les réponses API"""
        patient_info = None
        if self.patient:
            patient_info = {
                'id_patient': self.patient.id_patient,
                'nom_complet': f"{self.patient.prenom} {self.patient.nom}",
                'code_patient': self.patient.code_patient
            }

        createur_info = None
        if self.createur:
            createur_info = {
                'id_utilisateur': self.createur.id_utilisateur,
                'nom_complet': f"{self.createur.prenom} {self.createur.nom}",
                'role': self.createur.role
            }

        resolveur_info = None
        if self.resolveur:
            resolveur_info = {
                'id_utilisateur': self.resolveur.id_utilisateur,
                'nom_complet': f"{self.resolveur.prenom} {self.resolveur.nom}",
                'role': self.resolveur.role
            }

        parametre_info = None
        if self.parametre:
            parametre_info = {
                'id_parametre': self.parametre.id_parametre,
                'date_prise': self.parametre.date_prise.isoformat() if self.parametre.date_prise else None,
                'valeur': self.valeur_actuelle
            }

        return {
            'id_alerte': self.id_alerte,
            'id_patient': self.id_patient,
            'id_parametre': self.id_parametre,
            'patient': patient_info,
            'parametre': parametre_info,
            'type_alerte': self.type_alerte,
            'severite': self.severite,
            'couleur_severite': self.get_severity_color(),
            'icone_severite': self.get_severity_icon(),
            'message': self.message,
            'parametre_concern': self.parametre_concern,
            'valeur_actuelle': self.valeur_actuelle,
            'valeur_seuil': self.valeur_seuil,
            'date_creation': self.date_creation.isoformat() if self.date_creation else None,
            'date_resolution': self.date_resolution.isoformat() if self.date_resolution else None,
            'statut': self.statut,
            'est_active': self.is_active(),
            'notes': self.notes,
            'createur': createur_info,
            'resolveur': resolveur_info
        }

    @classmethod
    def create_alerte(cls, patient_id, type_alerte, severite, message, 
                      valeur_actuelle=None, valeur_seuil=None, 
                      parametre_concern=None, createur_id=None, id_parametre=None):
        """Créer une nouvelle alerte"""
        alerte = cls(
            id_patient=patient_id,
            id_parametre=id_parametre,
            id_utilisateur_createur=createur_id,
            type_alerte=type_alerte,
            severite=severite,
            message=message,
            parametre_concern=parametre_concern,
            valeur_actuelle=valeur_actuelle,
            valeur_seuil=valeur_seuil,
            statut='active'
        )
        db.session.add(alerte)
        db.session.commit()
        return alerte

    @classmethod
    def get_alertes_patient(cls, patient_id, statut=None):
        """Récupérer les alertes d'un patient"""
        query = cls.query.filter_by(id_patient=patient_id)
        if statut:
            query = query.filter_by(statut=statut)
        return query.order_by(cls.date_creation.desc()).all()

    @classmethod
    def get_alertes_actives(cls, limit=100):
        """Récupérer les alertes actives récentes"""
        return cls.query.filter_by(statut='active')\
                        .order_by(cls.date_creation.desc())\
                        .limit(limit)\
                        .all()

    @classmethod
    def get_alertes_critiques(cls, limit=50):
        """Récupérer les alertes critiques actives"""
        return cls.query.filter_by(statut='active', severite='critique')\
                        .order_by(cls.date_creation.desc())\
                        .limit(limit)\
                        .all()

    @classmethod
    def get_statistiques(cls):
        """Obtenir les statistiques des alertes"""
        total = cls.query.count()
        actives = cls.query.filter_by(statut='active').count()
        resolues = cls.query.filter_by(statut='resolue').count()
        
        critiques = cls.query.filter_by(statut='active', severite='critique').count()
        hautes = cls.query.filter_by(statut='active', severite='haute').count()
        moyennes = cls.query.filter_by(statut='active', severite='moyenne').count()
        basses = cls.query.filter_by(statut='active', severite='basse').count()
        
        # Alertes par type
        types = {}
        for alerte in cls.query.filter_by(statut='active').all():
            types[alerte.type_alerte] = types.get(alerte.type_alerte, 0) + 1
        
        return {
            'total': total,
            'actives': actives,
            'resolues': resolues,
            'critiques': critiques,
            'hautes': hautes,
            'moyennes': moyennes,
            'basses': basses,
            'par_type': types
        }