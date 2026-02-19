from app.models.Utilisateurs import Utilisateur
from app.models.Logs_Systeme import LogSysteme
from app.database import db
from datetime import datetime
import secrets
import string

class AuthService:
    
    @staticmethod
    def authenticate(email, password):
        """Authenticate user with email and password"""
        user = Utilisateur.query.filter_by(email=email, statut='actif').first()
        
        if user and user.check_password(password):
            # Update last login
            user.update_last_login()
            db.session.commit()
            
            # Log login
            LogSysteme.log_action(
                user_id=user.id_utilisateur,
                action_type='connexion',
                details={'method': 'email_password'},
                ip='127.0.0.1',  # Would get from request in real app
                status='succes'
            )
            
            return user
        
        # Log failed attempt
        LogSysteme.log_action(
            user_id=None,
            action_type='tentative_connexion',
            details={'email': email, 'reason': 'invalid_credentials'},
            ip='127.0.0.1',
            status='echec'
        )
        
        return None
    
    @staticmethod
    def generate_temporary_password(length=12):
        """Generate a temporary password"""
        alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
        return ''.join(secrets.choice(alphabet) for _ in range(length))
    
    @staticmethod
    def create_user(user_data, creator_id=None):
        """Create a new user"""
        # Check if email already exists
        if Utilisateur.query.filter_by(email=user_data['email']).first():
            return None, "Email déjà utilisé"
        
        # Check if matricule already exists
        if Utilisateur.query.filter_by(matricule=user_data['matricule']).first():
            return None, "Matricule déjà utilisé"
        
        # Validate email
        if not Utilisateur.validate_email(user_data['email']):
            return None, "Format d'email invalide"
        
        # Create user
        user = Utilisateur(
            matricule=user_data['matricule'],
            nom=user_data['nom'],
            prenom=user_data['prenom'],
            email=user_data['email'],
            telephone=user_data.get('telephone'),
            role=user_data['role'],
            id_specialite=user_data.get('id_specialite'),
            etablissement=user_data.get('etablissement'),
            date_embauche=datetime.strptime(user_data['date_embauche'], '%Y-%m-%d') if user_data.get('date_embauche') else None,
            statut=user_data.get('statut', 'actif')
        )
        
        # Set password
        password = user_data.get('password') or AuthService.generate_temporary_password()
        user.set_password(password)
        user.mot_de_passe_temporaire = True
        
        db.session.add(user)
        db.session.commit()
        
        # Log creation
        LogSysteme.log_action(
            user_id=creator_id,
            action_type='creation_utilisateur',
            entity='utilisateurs',
            entity_id=user.id_utilisateur,
            details={'role': user.role},
            status='succes'
        )
        
        return user, password
    
    @staticmethod
    def update_user(user_id, update_data, updater_id=None):
        """Update user information"""
        user = Utilisateur.query.get(user_id)
        if not user:
            return None, "Utilisateur non trouvé"
        
        # Check email uniqueness if changing
        if 'email' in update_data and update_data['email'] != user.email:
            if Utilisateur.query.filter_by(email=update_data['email']).first():
                return None, "Email déjà utilisé"
        
        # Check matricule uniqueness if changing
        if 'matricule' in update_data and update_data['matricule'] != user.matricule:
            if Utilisateur.query.filter_by(matricule=update_data['matricule']).first():
                return None, "Matricule déjà utilisé"
        
        # Update fields
        for key, value in update_data.items():
            if hasattr(user, key) and key not in ['password']:
                setattr(user, key, value)
        
        # Update password if provided
        if 'password' in update_data:
            user.set_password(update_data['password'])
            user.mot_de_passe_temporaire = False
        
        db.session.commit()
        
        # Log update
        LogSysteme.log_action(
            user_id=updater_id,
            action_type='modification_utilisateur',
            entity='utilisateurs',
            entity_id=user.id_utilisateur,
            details={'champs_modifies': list(update_data.keys())},
            status='succes'
        )
        
        return user, None
    
    @staticmethod
    def deactivate_user(user_id, deactivator_id=None):
        """Deactivate a user"""
        user = Utilisateur.query.get(user_id)
        if not user:
            return False, "Utilisateur non trouvé"
        
        user.statut = 'inactif'
        db.session.commit()
        
        # Log deactivation
        LogSysteme.log_action(
            user_id=deactivator_id,
            action_type='desactivation_utilisateur',
            entity='utilisateurs',
            entity_id=user.id_utilisateur,
            status='succes'
        )
        
        return True, None
    
    @staticmethod
    def get_all_users(role=None, active_only=True):
        """Get all users with optional filters"""
        query = Utilisateur.query
        
        if role:
            query = query.filter_by(role=role)
        
        if active_only:
            query = query.filter_by(statut='actif')
        
        return query.order_by(Utilisateur.nom, Utilisateur.prenom).all()