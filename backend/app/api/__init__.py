# Empty file - makes api a Python package
# app/api/__init__.py
from app.api.auth import auth_bp
from app.api.patients import patients_bp
from app.api.dashboard import dashboard_bp
from app.api.ai import ai_bp
from app.api.admin import admin_bp
from app.api.alerts import alerts_bp