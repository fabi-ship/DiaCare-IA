# D:\DiaCare-IA\backend\check_user_role.py
from app.main import create_app
from app.database import db
from app.models.Utilisateurs import Utilisateur

app = create_app()

with app.app_context():
    email = "fabi42590@gmail.com"
    user = Utilisateur.query.filter_by(email=email).first()
    
    if user:
        print(f"✅ Utilisateur trouvé :")
        print(f"   Nom: {user.prenom} {user.nom}")
        print(f"   Email: {user.email}")
        print(f"   Rôle: '{user.role}'")
        print(f"   Statut: {user.statut}")
        
        # Vérifier les méthodes
        print(f"\n🔍 Vérification des méthodes :")
        print(f"   is_admin(): {user.is_admin()}")
        print(f"   is_medecin(): {user.is_medecin()}")
        print(f"   is_infirmier(): {user.is_infirmier()}")
        print(f"   is_active(): {user.is_active()}")
        
        # Si le rôle n'est pas correct, on peut le corriger
        if user.role not in ['admin', 'medecin', 'infirmier']:
            print(f"\n⚠️ Rôle '{user.role}' non reconnu !")
            reponse = input("Voulez-vous le changer en 'medecin' ? (o/n): ")
            if reponse.lower() == 'o':
                user.role = 'medecin'
                db.session.commit()
                print("✅ Rôle changé en 'medecin'")
    else:
        print(f"❌ Utilisateur {email} non trouvé")