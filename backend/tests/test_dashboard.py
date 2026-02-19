import pytest
from app.main import create_app
from app.database import db
from app.models.Utilisateurs import Utilisateur
from app.models.Patients import Patient
from app.models.Alertes import Alerte
from datetime import datetime, date

@pytest.fixture
def app():
    """Create test application"""
    app = create_app()
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    
    with app.app_context():
        db.create_all()
        yield app
        db.drop_all()

@pytest.fixture
def client(app):
    """Create test client"""
    return app.test_client()

@pytest.fixture
def test_user(app):
    """Create test user"""
    with app.app_context():
        user = Utilisateur(
            matricule='DOC001',
            nom='Doctor',
            prenom='Test',
            email='doctor@test.com',
            role='medecin',
            etablissement='Test Hospital'
        )
        user.set_password('doctor123')
        db.session.add(user)
        db.session.commit()
        return user

@pytest.fixture
def test_patient_with_alert(app, test_user):
    """Create test patient with alert"""
    with app.app_context():
        patient = Patient(
            code_patient='PAT001',
            nom='Patient',
            prenom='Test',
            date_naissance=date(1980, 1, 1),
            genre='homme',
            date_diagnostic=date(2020, 1, 1),
            type_diabete='type2',
            id_medecin_referent=test_user.id_utilisateur
        )
        db.session.add(patient)
        db.session.commit()
        
        # Create alert
        alert = Alerte(
            id_patient=patient.id_patient,
            id_utilisateur_createur=test_user.id_utilisateur,
            type_alerte='glycemie_elevee',
            severite='warning',
            message='Glycémie élevée détectée',
            parametre_concern='glycemie_a_jeun',
            valeur_actuelle='2.2',
            valeur_seuil='1.8',
            statut='active'
        )
        db.session.add(alert)
        db.session.commit()
        
        return patient

def test_dashboard_stats(client, test_user, test_patient_with_alert):
    """Test dashboard statistics"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Get stats
    response = client.get('/api/dashboard/stats',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'stats' in data
    assert 'recent_alerts' in data
    assert 'recent_evaluations' in data
    
    # Check stats structure
    stats = data['stats']
    assert 'total_patients' in stats
    assert 'active_alerts' in stats
    assert 'high_risk_patients' in stats

def test_dashboard_alerts(client, test_user, test_patient_with_alert):
    """Test dashboard alerts"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Get alerts
    response = client.get('/api/dashboard/alerts',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'alerts' in data
    assert 'count' in data
    
    if data['count'] > 0:
        alert = data['alerts'][0]
        assert 'message' in alert
        assert 'severite' in alert
        assert 'statut' in alert

def test_glucose_trends(client, test_user):
    """Test glucose trends chart data"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Get trends
    response = client.get('/api/dashboard/charts/glucose-trends?days=7',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'labels' in data
    assert 'datasets' in data
    assert len(data['labels']) == 7
    assert len(data['datasets'][0]['data']) == 7

def test_dashboard_as_nurse(client, test_user):
    """Test dashboard access as nurse"""
    # Change user role to nurse
    test_user.role = 'infirmier'
    db.session.commit()
    
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Get stats (nurse should have access)
    response = client.get('/api/dashboard/stats',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'stats' in data
    # Nurse should see 0 patients if not assigned any
    assert data['stats']['total_patients'] == 0