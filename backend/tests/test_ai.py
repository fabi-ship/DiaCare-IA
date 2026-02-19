import pytest
from app.main import create_app
from app.database import db
from app.models.Utilisateurs import Utilisateur
from app.models.Patients import Patient
from app.models.Parametres_Patients import ParametrePatient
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
def test_patient_with_params(app, test_user):
    """Create test patient with parameters"""
    with app.app_context():
        patient = Patient(
            code_patient='PAT001',
            nom='Patient',
            prenom='Test',
            date_naissance=date(1970, 1, 1),
            genre='homme',
            date_diagnostic=date(2015, 1, 1),
            type_diabete='type2',
            id_medecin_referent=test_user.id_utilisateur
        )
        db.session.add(patient)
        db.session.commit()
        
        # Add parameters
        params = ParametrePatient(
            id_patient=patient.id_patient,
            id_utilisateur=test_user.id_utilisateur,
            glycemie_a_jeun=2.1,
            hba1c=8.5,
            tension_systolique=145,
            tension_diastolique=95,
            poids=85,
            taille=175
        )
        params.imc = params.calculate_imc()
        db.session.add(params)
        db.session.commit()
        
        return patient

def test_evaluate_risk(client, test_user, test_patient_with_params):
    """Test risk evaluation"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Evaluate risk
    response = client.post(
        f'/api/patients/{test_patient_with_params.id_patient}/evaluate-risk',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'evaluation' in data
    assert 'niveau_risque' in data['evaluation']
    assert 'score_risque' in data['evaluation']
    assert 'recommendations' in data['evaluation']

def test_evaluate_risk_with_custom_params(client, test_user, test_patient_with_params):
    """Test risk evaluation with custom parameters"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Evaluate with custom parameters
    response = client.post(
        f'/api/ai/evaluate/{test_patient_with_params.id_patient}',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'parameters': {
                'hba1c': 9.5,
                'glycemie_a_jeun': 2.8,
                'tension_systolique': 160,
                'tension_diastolique': 100,
                'imc': 32
            }
        }
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'evaluation' in data
    # Higher parameters should result in higher risk
    assert data['evaluation']['score_risque'] > 50

def test_get_ai_stats_admin(client, test_user):
    """Test getting AI stats (admin only)"""
    # Make user admin
    test_user.role = 'admin'
    db.session.commit()
    
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Get stats
    response = client.get('/api/ai/stats',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'total' in data
    assert 'by_risk_level' in data

def test_get_ai_stats_non_admin(client, test_user):
    """Test getting AI stats as non-admin"""
    # Login (user is doctor, not admin)
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Try to get stats (should fail)
    response = client.get('/api/ai/stats',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 403
    data = response.get_json()
    assert 'error' in data