from app.database import db
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
import re

class Utilisateur(db.Model):
    __tablename__ = 'utilisateurs'
    
    id_utilisateur = db.Column(db.Integer, primary_key=True)
    matricule = db.Column(db.String(50), unique=True, nullable=False)
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    telephone = db.Column(db.String(20))
    role = db.Column(db.String(20), nullable=False)
    id_specialite = db.Column(db.Integer, db.ForeignKey('specialites.id_specialite'))
    etablissement = db.Column(db.String(200))
    date_embauche = db.Column(db.Date)
    statut = db.Column(db.String(20), default='actif')
    mot_de_passe_hash = db.Column(db.String(255), nullable=False)
    mot_de_passe_temporaire = db.Column(db.Boolean, default=True)
    derniere_connexion = db.Column(db.DateTime)
    date_creation = db.Column(db.DateTime, default=datetime.utcnow)
    date_mise_a_jour = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # RELATIONS - CORRESPONDANCE PARFAITE AVEC ALERTES.PY
    specialite = db.relationship('Specialite', backref='utilisateurs_specialite')
    
    # Relation avec Patient (médecin référent)
    patients_assignes = db.relationship('Patient', 
                                        foreign_keys='Patient.id_medecin_referent',
                                        back_populates='medecin_traitant')
    
    # Relation avec ParametrePatient
    parametres_saisis = db.relationship('ParametrePatient', 
                                        backref='saisi_par_utilisateur',
                                        foreign_keys='ParametrePatient.id_utilisateur')
    
    # RELATIONS AVEC ALERTES - CORRIGÉES POUR ÉVITER LES CONFLITS
    # 'createur' dans Alertes.py pointe vers 'alertes_crees' ici
    alertes_crees = db.relationship('Alerte', 
                                     back_populates='createur',  # ← correspond à createur dans Alertes.py
                                     foreign_keys='Alerte.id_utilisateur_createur')
    
    # 'resolveur' dans Alertes.py pointe vers 'alertes_resolues' ici
    alertes_resolues = db.relationship('Alerte', 
                                       back_populates='resolveur',  # ← correspond à resolveur dans Alertes.py
                                       foreign_keys='Alerte.id_utilisateur_resolveur')
    
    # Relations avec Consultation
    consultations_effectuees = db.relationship('Consultation', 
                                               backref='medecin_consultation',
                                               foreign_keys='Consultation.id_medecin')
    
    # Relations avec Traitement
    traitements_prescrits = db.relationship('Traitement', 
                                            backref='prescripteur_traitement',
                                            foreign_keys='Traitement.id_medecin')
    
    # Relations avec EvaluationRisque
    evaluations_effectuees = db.relationship('EvaluationRisque', 
                                             backref='evaluateur_risque',
                                             foreign_keys='EvaluationRisque.id_utilisateur')
    
    # Relations avec Rapport
    rapports_generes = db.relationship('Rapport', 
                                       backref='generateur_rapport',
                                       foreign_keys='Rapport.id_utilisateur_generateur')
    
    # Relations avec AssignationPatient
    assignations_infirmier = db.relationship('AssignationPatient', 
                                             backref='infirmier_assigne_patient',
                                             foreign_keys='AssignationPatient.id_infirmier')
    
    assignations_medecin = db.relationship('AssignationPatient', 
                                           backref='medecin_assigne_patient',
                                           foreign_keys='AssignationPatient.id_medecin')

    def set_password(self, password):
        """Hash et définir le mot de passe"""
        self.mot_de_passe_hash = generate_password_hash(password)

    def check_password(self, password):
        """Vérifier le mot de passe"""
        return check_password_hash(self.mot_de_passe_hash, password)

    def update_last_login(self):
        """Mettre à jour la dernière connexion"""
        self.derniere_connexion = datetime.utcnow()

    def to_dict(self):
        """Convertir en dictionnaire pour les réponses API"""
        return {
            'id_utilisateur': self.id_utilisateur,
            'matricule': self.matricule,
            'nom': self.nom,
            'prenom': self.prenom,
            'email': self.email,
            'telephone': self.telephone,
            'role': self.role,
            'id_specialite': self.id_specialite,
            'specialite_nom': self.specialite.nom_specialite if self.specialite else None,
            'etablissement': self.etablissement,
            'date_embauche': self.date_embauche.isoformat() if self.date_embauche else None,
            'statut': self.statut,
            'mot_de_passe_temporaire': self.mot_de_passe_temporaire,
            'derniere_connexion': self.derniere_connexion.isoformat() if self.derniere_connexion else None,
            'date_creation': self.date_creation.isoformat(),
            'patients_assignes': len(self.patients_assignes) if self.patients_assignes else 0,
            'alertes_crees': len(self.alertes_crees) if self.alertes_crees else 0,
            'alertes_resolues': len(self.alertes_resolues) if self.alertes_resolues else 0
        }

    def to_dict_detailed(self):
        """Version détaillée avec plus d'informations"""
        base_dict = self.to_dict()
        base_dict.update({
            'derniers_parametres': [p.to_dict() for p in self.parametres_saisis.limit(5).all()],
            'dernieres_evaluations': [e.to_dict() for e in self.evaluations_effectuees.limit(5).all()]
        })
        return base_dict

    def is_admin(self):
        """Vérifier si l'utilisateur est admin"""
        return self.role == 'admin'

    def is_medecin(self):
        """Vérifier si l'utilisateur est médecin"""
        return self.role == 'medecin'

    def is_infirmier(self):
        """Vérifier si l'utilisateur est infirmier"""
        return self.role == 'infirmier'

    def is_active(self):
        """Vérifier si l'utilisateur est actif"""
        return self.statut == 'actif'

    @staticmethod
    def validate_email(email):
        """Valider le format de l'email"""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return re.match(pattern, email) is not None

    @staticmethod
    def validate_phone(phone):
        """Valider le format du téléphone (Cameroun)"""
        pattern = r'^\+237[6-8][0-9]{8}$|^[6-8][0-9]{8}$'
        return re.match(pattern, phone) is not None

    @classmethod
    def get_by_email(cls, email):
        """Récupérer un utilisateur par son email"""
        return cls.query.filter_by(email=email).first()

    @classmethod
    def get_actifs(cls):
        """Récupérer tous les utilisateurs actifs"""
        return cls.query.filter_by(statut='actif').all()

    @classmethod
    def get_by_role(cls, role):
        """Récupérer les utilisateurs par rôle"""
        return cls.query.filter_by(role=role).all()

    @classmethod
    def search(cls, term):
        """Rechercher des utilisateurs"""
        return cls.query.filter(
            (cls.nom.ilike(f'%{term}%')) |
            (cls.prenom.ilike(f'%{term}%')) |
            (cls.email.ilike(f'%{term}%')) |
            (cls.matricule.ilike(f'%{term}%'))
        ).all()