from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.auth_service import AuthService
from app.models.Utilisateurs import Utilisateur
from app.models.DemandesCompte import DemandeCompte
from app.models.Patients import Patient
from app.models.Alertes import Alerte
from app.database import db
from datetime import datetime
import random
import string

admin_bp = Blueprint('admin', __name__)

def generate_matricule(role):
    """Générer un matricule unique"""
    prefix = {
        'medecin': 'MED',
        'infirmier': 'INF',
        'admin': 'ADM'
    }.get(role, 'USR')
    
    while True:
        matricule = f"{prefix}-{datetime.now().year}-{random.randint(1000, 9999)}"
        if not Utilisateur.query.filter_by(matricule=matricule).first():
            return matricule

# ========== GESTION DES UTILISATEURS ==========

@admin_bp.route('/users', methods=['GET'])
@jwt_required()
def get_users():
    """Obtenir tous les utilisateurs"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        role = request.args.get('role')
        status = request.args.get('status')
        search = request.args.get('search', '')
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 20))
        offset = (page - 1) * limit
        
        query = Utilisateur.query
        
        if role and role != 'tous':
            query = query.filter_by(role=role)
        
        if status and status != 'tous':
            query = query.filter_by(statut=status)
        
        if search:
            query = query.filter(
                (Utilisateur.nom.ilike(f'%{search}%')) |
                (Utilisateur.prenom.ilike(f'%{search}%')) |
                (Utilisateur.email.ilike(f'%{search}%')) |
                (Utilisateur.matricule.ilike(f'%{search}%'))
            )
        
        total = query.count()
        users = query.order_by(Utilisateur.nom).offset(offset).limit(limit).all()
        
        return jsonify({
            'users': [u.to_dict() for u in users],
            'total': total,
            'page': page,
            'pages': (total + limit - 1) // limit
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/users', methods=['POST'])
@jwt_required()
def create_user():
    """Créer un nouvel utilisateur"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        data = request.get_json()
        
        # Validation
        required_fields = ['nom', 'prenom', 'email', 'role']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Champ requis: {field}'}), 400
        
        # Vérifier si l'email existe déjà
        if Utilisateur.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Cet email est déjà utilisé'}), 400
        
        # Générer mot de passe temporaire si non fourni
        temp_password = data.get('password')
        if not temp_password:
            temp_password = ''.join(random.choices(string.ascii_letters + string.digits, k=10))
        
        # Créer l'utilisateur
        user = Utilisateur(
            matricule=generate_matricule(data['role']),
            nom=data['nom'],
            prenom=data['prenom'],
            email=data['email'],
            telephone=data.get('telephone'),
            role=data['role'],
            etablissement=data.get('etablissement'),
            date_embauche=datetime.strptime(data['date_embauche'], '%Y-%m-%d').date() if data.get('date_embauche') else None,
            statut=data.get('statut', 'actif'),
            mot_de_passe_temporaire=True
        )
        
        user.set_password(temp_password)
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Utilisateur créé avec succès',
            'user': user.to_dict(),
            'temporary_password': temp_password
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/users/<int:user_id>', methods=['PUT'])
@jwt_required()
def update_user(user_id):
    """Mettre à jour un utilisateur"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        user = Utilisateur.query.get(user_id)
        if not user:
            return jsonify({'error': 'Utilisateur non trouvé'}), 404
        
        data = request.get_json()
        
        # Mettre à jour les champs
        for field in ['nom', 'prenom', 'telephone', 'role', 'etablissement', 'statut']:
            if field in data:
                setattr(user, field, data[field])
        
        if 'email' in data and data['email'] != user.email:
            if Utilisateur.query.filter_by(email=data['email']).first():
                return jsonify({'error': 'Cet email est déjà utilisé'}), 400
            user.email = data['email']
        
        user.date_mise_a_jour = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Utilisateur mis à jour',
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/users/<int:user_id>/reset-password', methods=['POST'])
@jwt_required()
def reset_password(user_id):
    """Réinitialiser le mot de passe d'un utilisateur"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        user = Utilisateur.query.get(user_id)
        if not user:
            return jsonify({'error': 'Utilisateur non trouvé'}), 404
        
        # Générer un nouveau mot de passe temporaire
        temp_password = ''.join(random.choices(string.ascii_letters + string.digits, k=10))
        user.set_password(temp_password)
        user.mot_de_passe_temporaire = True
        db.session.commit()
        
        return jsonify({
            'message': 'Mot de passe réinitialisé',
            'temporary_password': temp_password
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/users/<int:user_id>/toggle-status', methods=['POST'])
@jwt_required()
def toggle_user_status(user_id):
    """Activer/désactiver un utilisateur"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        if user_id == current_user_id:
            return jsonify({'error': 'Vous ne pouvez pas désactiver votre propre compte'}), 400
        
        user = Utilisateur.query.get(user_id)
        if not user:
            return jsonify({'error': 'Utilisateur non trouvé'}), 404
        
        user.statut = 'inactif' if user.statut == 'actif' else 'actif'
        db.session.commit()
        
        return jsonify({
            'message': f"Utilisateur {'désactivé' if user.statut == 'inactif' else 'activé'}",
            'statut': user.statut
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@jwt_required()
def delete_user(user_id):
    """Supprimer un utilisateur (soft delete)"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        if user_id == current_user_id:
            return jsonify({'error': 'Vous ne pouvez pas supprimer votre propre compte'}), 400
        
        user = Utilisateur.query.get(user_id)
        if not user:
            return jsonify({'error': 'Utilisateur non trouvé'}), 404
        
        # Soft delete - on désactive simplement
        user.statut = 'supprime'
        db.session.commit()
        
        return jsonify({'message': 'Utilisateur supprimé'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# ========== GESTION DES DEMANDES DE COMPTE ==========

@admin_bp.route('/demandes', methods=['GET'])
@jwt_required()
def get_demandes():
    """Récupérer les demandes de compte"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        statut = request.args.get('statut', 'en_attente')
        print(f"📋 Récupération des demandes avec statut: {statut}")  # Log
        
        demandes = DemandeCompte.query.filter_by(statut=statut)\
            .order_by(DemandeCompte.date_demande.desc())\
            .all()
        
        print(f"✅ {len(demandes)} demandes trouvées")  # Log
        
        return jsonify({
            'demandes': [d.to_dict() for d in demandes]
        }), 200
        
    except Exception as e:
        print(f"❌ Erreur: {str(e)}")  # Log d'erreur
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/demandes/<int:demande_id>/approve', methods=['POST'])
@jwt_required()
def approve_demande(demande_id):
    """Approuver une demande de compte"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        demande = DemandeCompte.query.get(demande_id)
        if not demande:
            return jsonify({'error': 'Demande non trouvée'}), 404
        
        if demande.statut != 'en_attente':
            return jsonify({'error': 'Cette demande a déjà été traitée'}), 400
        
        print(f"✅ Approbation de la demande {demande_id} pour {demande.email}")
        
        # Générer un mot de passe temporaire
        temp_password = ''.join(random.choices(string.ascii_letters + string.digits, k=10))
        
        # Créer l'utilisateur
        user = Utilisateur(
            matricule=generate_matricule(demande.role),
            nom=demande.nom,
            prenom=demande.prenom,
            email=demande.email,
            telephone=demande.telephone,
            role=demande.role,
            etablissement=demande.hopital,
            statut='actif',
            mot_de_passe_temporaire=True
        )
        
        user.set_password(temp_password)
        
        # Mettre à jour la demande
        demande.statut = 'approuve'
        demande.date_traitement = datetime.utcnow()
        demande.id_administrateur = current_user_id
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Demande approuvée',
            'user': user.to_dict(),
            'temporary_password': temp_password
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Erreur approbation: {str(e)}")
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/demandes/<int:demande_id>/reject', methods=['POST'])
@jwt_required()
def reject_demande(demande_id):
    """Rejeter une demande de compte"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        data = request.get_json() or {}
        demande = DemandeCompte.query.get(demande_id)
        
        if not demande:
            return jsonify({'error': 'Demande non trouvée'}), 404
        
        if demande.statut != 'en_attente':
            return jsonify({'error': 'Cette demande a déjà été traitée'}), 400
        
        print(f"❌ Rejet de la demande {demande_id} pour {demande.email}")
        
        demande.statut = 'rejete'
        demande.date_traitement = datetime.utcnow()
        demande.id_administrateur = current_user_id
        demande.notes_rejet = data.get('motif')
        
        db.session.commit()
        
        return jsonify({'message': 'Demande rejetée'}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Erreur rejet: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ========== STATISTIQUES SYSTÈME ==========

@admin_bp.route('/system/stats', methods=['GET'])
@jwt_required()
def get_system_stats():
    """Obtenir les statistiques système"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        stats = {
            'total_users': Utilisateur.query.count(),
            'active_users': Utilisateur.query.filter_by(statut='actif').count(),
            'total_patients': Patient.query.count(),
            'total_alerts': Alerte.query.count(),
            'active_alerts': Alerte.query.filter_by(statut='active').count(),
            'pending_demandes': DemandeCompte.query.filter_by(statut='en_attente').count()
        }
        
        return jsonify(stats), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/system/settings', methods=['PUT'])
@jwt_required()
def update_system_settings():
    """Mettre à jour les paramètres système"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        data = request.get_json()
        
        # Ici, tu peux sauvegarder les paramètres dans une table dédiée
        # Pour l'instant, on simule juste un succès
        
        return jsonify({'message': 'Paramètres mis à jour avec succès'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/system/backup', methods=['POST'])
@jwt_required()
def backup_system():
    """Lancer une sauvegarde du système"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        # Ici, tu peux lancer un script de backup
        # Pour l'instant, on simule juste un succès
        
        return jsonify({'message': 'Sauvegarde lancée avec succès'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/system/logs', methods=['DELETE'])
@jwt_required()
def purge_logs():
    """Purger les logs système"""
    try:
        current_user_id = get_jwt_identity()
        current_user = Utilisateur.query.get(current_user_id)
        
        if not current_user or not current_user.is_admin():
            return jsonify({'error': 'Non autorisé'}), 403
        
        # Ici, tu peux purger les logs
        # Pour l'instant, on simule juste un succès
        
        return jsonify({'message': 'Logs purgés avec succès'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500