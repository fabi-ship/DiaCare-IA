import pytest
from app.main import create_app
from app.database import db
from app.models.Utilisateurs import Utilisateur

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
def admin_user(app):
    """Create admin user for tests"""
    with app.app_context():
        user = Utilisateur(
            matricule='ADM001',
            nom='Admin',
            prenom='Test',
            email='admin@test.com',
            role='admin',
            etablissement='Test Hospital'
        )
        user.set_password('admin123')
        user.mot_de_passe_temporaire = False
        db.session.add(user)
        db.session.commit()
        return user

def test_login_success(client, admin_user):
    """Test successful login"""
    response = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'access_token' in data
    assert 'user' in data
    assert data['user']['email'] == 'admin@test.com'

def test_login_failure(client):
    """Test failed login"""
    response = client.post('/api/auth/login', json={
        'email': 'nonexistent@test.com',
        'password': 'wrongpassword'
    })
    
    assert response.status_code == 401
    data = response.get_json()
    assert 'error' in data

def test_login_missing_fields(client):
    """Test login with missing fields"""
    response = client.post('/api/auth/login', json={
        'email': 'admin@test.com'
        # Missing password
    })
    
    assert response.status_code == 400
    data = response.get_json()
    assert 'error' in data

def test_get_current_user(client, admin_user):
    """Test getting current user info"""
    # First login to get token
    login_response = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })
    
    token = login_response.get_json()['access_token']
    
    # Use token to get user info
    response = client.get('/api/auth/me', headers={
        'Authorization': f'Bearer {token}'
    })
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'user' in data
    assert data['user']['email'] == 'admin@test.com'

def test_get_current_user_no_token(client):
    """Test getting user info without token"""
    response = client.get('/api/auth/me')
    assert response.status_code == 401

def test_change_password(client, admin_user):
    """Test changing password"""
    # Login
    login_response = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })
    token = login_response.get_json()['access_token']
    
    # Change password
    response = client.post('/api/auth/change-password', 
        headers={'Authorization': f'Bearer {token}'},
        json={
            'current_password': 'admin123',
            'new_password': 'newpassword123'
        }
    )
    
    assert response.status_code == 200
    data = response.get_json()
    assert 'message' in data
    
    # Try to login with new password
    login_response2 = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'newpassword123'
    })
    assert login_response2.status_code == 200
    
    # Old password should not work
    login_response3 = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })
    assert login_response3.status_code == 401