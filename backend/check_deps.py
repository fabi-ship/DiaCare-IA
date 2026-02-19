# check_deps.py
import sys

required_packages = [
    'flask',
    'flask_sqlalchemy', 
    'flask_migrate',
    'flask_cors',
    'flask_jwt_extended',
    'psycopg2',
    'pandas',
    'numpy',
    'sklearn',
    'joblib',
    'plotly',
    'reportlab',
    'python_dateutil',
    'email_validator',
    'bcrypt',
    'werkzeug',
    'jwt',
    'dotenv'
]

print("=== VÉRIFICATION DES DÉPENDANCES ===")
print(f"Python: {sys.version}\n")

all_ok = True
for package in required_packages:
    try:
        if package == 'python_dateutil':
            import dateutil
            version = "OK"
        elif package == 'email_validator':
            import email_validator
            version = "OK"
        elif package == 'jwt':
            import jwt as pyjwt
            version = pyjwt.__version__
        elif package == 'dotenv':
            import dotenv
            version = dotenv.__version__
        else:
            module = __import__(package)
            version = getattr(module, '__version__', 'OK')
        
        print(f"✅ {package}: {version}")
    except ImportError:
        print(f"❌ {package}: NON INSTALLÉ")
        all_ok = False
    except Exception as e:
        print(f"⚠️  {package}: ERREUR - {str(e)[:50]}")

print("\n" + "="*40)
if all_ok:
    print("✅ TOUTES les dépendances sont installées !")
else:
    print("⚠️  Certaines dépendances manquent")