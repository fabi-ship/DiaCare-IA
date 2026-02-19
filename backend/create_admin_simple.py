# D:\DiaCare-IA\backend\create_admin_final.py
from app.main import create_app
from app.database import db
from datetime import date, datetime
from werkzeug.security import generate_password_hash
from sqlalchemy import text

app = create_app()

with app.app_context():
    print("🔍 Vérification de l'admin...")
    
    # Vérifier avec SQL brut
    result = db.session.execute(
        text("SELECT id_utilisateur FROM utilisateurs WHERE email = :email"),
        {"email": "admin@diabcare.cm"}
    ).fetchone()
    
    if result:
        print(f"✅ Admin existe déjà (ID: {result[0]})")
    else:
        print("📝 Création de l'administrateur...")
        
        # Hasher le mot de passe
        password_hash = generate_password_hash("admin123")
        
        # Insertion SQL directe (sans passer par les relations)
        db.session.execute(
            text("""
                INSERT INTO utilisateurs 
                (matricule, nom, prenom, email, telephone, role, etablissement, 
                 date_embauche, statut, mot_de_passe_hash, mot_de_passe_temporaire, date_creation)
                VALUES 
                (:matricule, :nom, :prenom, :email, :telephone, :role, :etablissement,
                 :date_embauche, :statut, :mot_de_passe_hash, :mot_de_passe_temporaire, :date_creation)
            """),
            {
                "matricule": "ADM-2024-0001",
                "nom": "Admin",
                "prenom": "System",
                "email": "admin@diabcare.cm",
                "telephone": "+237 699999999",
                "role": "admin",
                "etablissement": "CFPD-ISGD",
                "date_embauche": date(2020, 1, 1),
                "statut": "actif",
                "mot_de_passe_hash": password_hash,
                "mot_de_passe_temporaire": False,
                "date_creation": datetime.now()
            }
        )
        
        db.session.commit()
        print("✅ Administrateur créé avec succès !")
    
    # Vérification finale
    verif = db.session.execute(
        text("SELECT id_utilisateur, email, role FROM utilisateurs WHERE email = :email"),
        {"email": "admin@diabcare.cm"}
    ).fetchone()
    
    if verif:
        print(f"\n✅ Admin présent en base :")
        print(f"   ID: {verif[0]}")
        print(f"   Email: {verif[1]}")
        print(f"   Rôle: {verif[2]}")
    else:
        print("\n❌ Échec de la création")
    
    print("\n" + "="*40)
    print("IDENTIFIANTS ADMIN")
    print("="*40)
    print("Email: admin@diabcare.cm")
    print("Mot de passe: admin123")
    print("="*40)