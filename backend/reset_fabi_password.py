# D:\DiaCare-IA\backend\reset_fabi_password.py
from app.main import create_app
from app.database import db
from app.models.Utilisateurs import Utilisateur

app = create_app()

with app.app_context():
    print("🔍 Recherche de l'utilisateur fabi42590@gmail.com...")
    
    email = "fabi42590@gmail.com"
    user = Utilisateur.query.filter_by(email=email).first()
    
    if user:
        print(f"✅ Utilisateur trouvé : {user.prenom} {user.nom}")
        print(f"   Email: {user.email}")
        print(f"   Rôle: {user.role}")
        print(f"   Statut: {user.statut}")
        print(f"   Mot de passe temporaire: {'Oui' if user.mot_de_passe_temporaire else 'Non'}")
        
        # Réinitialiser le mot de passe
        nouveau_mdp = "fabi123"
        user.set_password(nouveau_mdp)
        user.mot_de_passe_temporaire = False
        db.session.commit()
        
        print(f"\n✅ Mot de passe réinitialisé avec succès !")
        print(f"   Nouveau mot de passe: {nouveau_mdp}")
        print(f"\n📋 Tu peux maintenant te connecter avec :")
        print(f"   Email: {email}")
        print(f"   Mot de passe: {nouveau_mdp}")
        
    else:
        print(f"❌ Utilisateur avec email {email} non trouvé !")
        
        print("\n📋 Liste de tous les utilisateurs :")
        users = Utilisateur.query.all()
        for u in users:
            print(f"   - ID: {u.id_utilisateur} | {u.prenom} {u.nom} | {u.email} | {u.role} | {u.statut}")