import os
from datetime import timedelta

class Config:
    # Base de données - avec ton mot de passe
    SQLALCHEMY_DATABASE_URI = 'postgresql://postgres:1234567890@localhost:5432/DiabetesApp'
    
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # JWT
    JWT_SECRET_KEY = 'diabcare-secret-key-2024-changez-moi'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    
    # CORS
    CORS_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173']
    
    # Uploads
    UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'uploads')
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB