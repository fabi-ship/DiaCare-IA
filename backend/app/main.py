import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from app.config import Config  # ← OK, ça importe la classe Config
from app.database import db

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Initialize extensions
    CORS(app, origins=["http://localhost:5173", "http://127.0.0.1:5173"])
    db.init_app(app)
    JWTManager(app)
    Migrate(app, db)
    
    # Import and register blueprints
    from app.api.auth import auth_bp
    from app.api.patients import patients_bp
    from app.api.dashboard import dashboard_bp
    from app.api.ai import ai_bp
    from app.api.admin import admin_bp
    from app.api.alerts import alerts_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(patients_bp, url_prefix='/api/patients')
    app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
    app.register_blueprint(ai_bp, url_prefix='/api/ai')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(alerts_bp, url_prefix='/api/alerts')
    
    # Health check endpoint
    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy',
            'service': 'DiabCare Backend',
            'version': '1.0.0',
            'port': 5000
        }), 200
    
    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Resource not found'}), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({'error': 'Internal server error'}), 500
    
    # Create database tables
    with app.app_context():
        db.create_all()
        print("✅ Base de données initialisée")
    
    return app

if __name__ == '__main__':
    app = create_app()
    print("=" * 50)
    print("🚀 DiabCare Backend démarré")
    print("📍 http://localhost:5000")
    print("📍 http://127.0.0.1:5000")
    print("=" * 50)
    app.run(debug=True, host='0.0.0.0', port=5000)