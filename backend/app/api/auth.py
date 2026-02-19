from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.services.auth_service import AuthService
from app.models.Utilisateurs import Utilisateur
from app.models.DemandesCompte import DemandeCompte
from app.database import db
from datetime import timedelta, datetime

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    """Authentifier un utilisateur et retourner token JWT"""
    try:
        data = request.get_json()
        
        if not data or 'email' not in data or 'password' not in data:
            return jsonify({'error': 'Email et mot de passe requis'}), 400
        
        email = data['email']
        password = data['password']
        
        user = Utilisateur.query.filter_by(email=email).first()
        
        if not user or not user.check_password(password):
            return jsonify({'error': 'Email ou mot de passe incorrect'}), 401
        
        # Vérifier si le compte est actif
        if not user.is_active():
            return jsonify({'error': 'Compte désactivé. Contactez l\'administrateur.'}), 403
        
        # Créer token avec expiration (24h)
        access_token = create_access_token(
            identity=str(user.id_utilisateur),
            expires_delta=timedelta(hours=24)
        )
        
        return jsonify({
            'access_token': access_token,
            'user': user.to_dict(),
            'requires_password_change': user.mot_de_passe_temporaire
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/register', methods=['POST'])
def register():
    """Demande de création de compte pour les professionnels"""
    try:
        data = request.get_json()
        print("📝 Données reçues:", data)  # Log pour déboguer
        
        # Validation des champs requis
        required_fields = ['nom', 'prenom', 'email', 'telephone', 'hopital', 'specialite', 'role']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Champ requis: {field}'}), 400
        
        # Vérifier si l'email existe déjà dans utilisateurs
        if Utilisateur.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Cet email est déjà utilisé par un compte existant'}), 400
        
        # Vérifier si une demande existe déjà pour cet email
        demande_existante = DemandeCompte.query.filter_by(email=data['email']).first()
        if demande_existante:
            if demande_existante.statut == 'en_attente':
                return jsonify({'error': 'Une demande est déjà en attente pour cet email'}), 400
            elif demande_existante.statut == 'approuve':
                return jsonify({'error': 'Un compte a déjà été créé pour cet email'}), 400
        
        # Créer la demande
        demande = DemandeCompte(
            nom=data['nom'],
            prenom=data['prenom'],
            email=data['email'],
            telephone=data['telephone'],
            hopital=data['hopital'],
            specialite=data['specialite'],
            role=data['role'],
            matricule=data.get('matricule'),
            statut='en_attente',
            date_demande=datetime.utcnow()
        )
        
        db.session.add(demande)
        db.session.commit()
        
        print(f"✅ Demande créée avec ID: {demande.id_demande}")  # Log de succès
        
        return jsonify({
            'message': 'Demande de compte envoyée avec succès. En attente de validation par l\'administrateur.',
            'demande_id': demande.id_demande
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Erreur: {str(e)}")  # Log d'erreur
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    """Changer le mot de passe"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        if not data or 'current_password' not in data or 'new_password' not in data:
            return jsonify({'error': 'Mot de passe actuel et nouveau requis'}), 400
        
        user = Utilisateur.query.get(current_user_id)
        if not user:
            return jsonify({'error': 'Utilisateur non trouvé'}), 404
        
        if not user.check_password(data['current_password']):
            return jsonify({'error': 'Mot de passe actuel incorrect'}), 400
        
        # Valider le nouveau mot de passe
        if len(data['new_password']) < 8:
            return jsonify({'error': 'Le mot de passe doit contenir au moins 8 caractères'}), 400
        
        user.set_password(data['new_password'])
        user.mot_de_passe_temporaire = False
        db.session.commit()
        
        return jsonify({'message': 'Mot de passe changé avec succès'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Obtenir les informations de l'utilisateur connecté"""
    try:
        current_user_id = get_jwt_identity()
        user = Utilisateur.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'Utilisateur non trouvé'}), 404
        
        return jsonify({'user': user.to_dict()}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """Déconnexion (côté client uniquement)"""
    return jsonify({'message': 'Déconnexion réussie'}), 200

@auth_bp.route('/reset-password-request', methods=['POST'])
def reset_password_request():
    """Demander la réinitialisation du mot de passe"""
    try:
        data = request.get_json()
        
        if not data or 'email' not in data:
            return jsonify({'error': 'Email requis'}), 400
        
        user = Utilisateur.query.filter_by(email=data['email']).first()
        
        if user:
            # En production, envoyer un email avec un lien de réinitialisation
            # Pour le moment, on simule
            return jsonify({
                'message': 'Si cet email existe, un lien de réinitialisation a été envoyé'
            }), 200
        else:
            return jsonify({
                'message': 'Si cet email existe, un lien de réinitialisation a été envoyé'
            }), 200
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500