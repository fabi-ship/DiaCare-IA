import pytest
from app.main import create_app
from app.database import db
from app.models.Utilisateurs import Utilisateur
from app.models.Patients import Patient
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
def test_patient(app, test_user):
    """Create test patient"""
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
        return patient

def test_create_patient(client, test_user):
    """Test creating a new patient"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Create patient
    response = client.post('/api/patients', 
        headers={'Authorization': f'Bearer {token}'},
        json={
            'nom': 'Doe',
            'prenom': 'John',
            'date_naissance': '1975-05-15',
            'date_diagnostic': '2021-03-10',
            'genre': 'homme',
            'type_diabete': 'type2',
            'ville': 'Yaoundé'
        }
    )
    
    assert response.status_code == 201
    data = response.get_json()
    assert 'patient' in data
    assert 'code_patient' in data
    assert data['patient']['nom'] == 'Doe'
    assert data['patient']['prenom'] == 'John'

def test_get_patients(client, test_user, test_patient):
    """Test getting patients list"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Get patients
    response = client.get('/api/patients',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'patients' in data
    assert 'total' in data
    assert len(data['patients']) > 0

def test_get_patient_details(client, test_user, test_patient):
    """Test getting patient details"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Get patient details
    response = client.get(f'/api/patients/{test_patient.id_patient}',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'patient' in data
    assert data['patient']['id_patient'] == test_patient.id_patient
    assert data['patient']['nom'] == 'Patient'

def test_add_parameters(client, test_user, test_patient):
    """Test adding parameters to patient"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Add parameters
    response = client.post(f'/api/patients/{test_patient.id_patient}/parameters',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'glycemie_a_jeun': 1.8,
            'hba1c': 7.2,
            'tension_systolique': 130,
            'tension_diastolique': 85,
            'poids': 75,
            'taille': 175,
            'notes': 'Consultation de routine'
        }
    )
    
    assert response.status_code == 201
    data = response.get_json()
    assert 'parameters' in data
    assert data['parameters']['glycemie_a_jeun'] == 1.8
    assert data['parameters']['hba1c'] == 7.2
    assert 'imc' in data['parameters']

def test_search_patients(client, test_user, test_patient):
    """Test searching patients"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'doctor@test.com',
        'password': 'doctor123'
    })
    token = login_response.get_json()['access_token']
    
    # Search by name
    response = client.get('/api/patients?q=Patient',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert len(data['patients']) > 0
    
    # Search non-existent patient
    response = client.get('/api/patients?q=Nonexistent',
        headers={'Authorization': f'Bearer {token}'}
    )
    
    data = response.get_json()
    assert len(data['patients']) == 0