import secrets
import string
from datetime import datetime, timedelta
import jwt
from app.config import Config

class Security:
    
    @staticmethod
    def generate_api_key(length=32):
        """Generate a secure API key"""
        alphabet = string.ascii_letters + string.digits
        return ''.join(secrets.choice(alphabet) for _ in range(length))
    
    @staticmethod
    def generate_secure_token(length=64):
        """Generate a secure token"""
        return secrets.token_hex(length)
    
    @staticmethod
    def create_jwt_token(user_id, expires_delta=None):
        """Create JWT token"""
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(hours=1)
        
        payload = {
            'sub': str(user_id),
            'iat': datetime.utcnow(),
            'exp': expire,
            'type': 'access'
        }
        
        return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm='HS256')
    
    @staticmethod
    def decode_jwt_token(token):
        """Decode and verify JWT token"""
        try:
            payload = jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=['HS256'])
            return payload
        except jwt.ExpiredSignatureError:
            return None
        except jwt.InvalidTokenError:
            return None
    
    @staticmethod
    def validate_password_strength(password):
        """Validate password strength"""
        if len(password) < 8:
            return False, "Le mot de passe doit contenir au moins 8 caractères"
        
        if not any(c.isupper() for c in password):
            return False, "Le mot de passe doit contenir au moins une majuscule"
        
        if not any(c.islower() for c in password):
            return False, "Le mot de passe doit contenir au moins une minuscule"
        
        if not any(c.isdigit() for c in password):
            return False, "Le mot de passe doit contenir au moins un chiffre"
        
        if not any(c in '!@#$%^&*()_+-=[]{}|;:,.<>?' for c in password):
            return False, "Le mot de passe doit contenir au moins un caractère spécial"
        
        return True, "Mot de passe valide"
    
    @staticmethod
    def hash_password(password):
        """Hash password using werkzeug"""
        from werkzeug.security import generate_password_hash
        return generate_password_hash(password)
    
    @staticmethod
    def check_password_hash(hashed_password, password):
        """Check password against hash"""
        from werkzeug.security import check_password_hash
        return check_password_hash(hashed_password, password)