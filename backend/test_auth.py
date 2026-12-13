def test_register_and_login_success(client):
    res = client.post("/api/auth/register", json={
        "name": "Alice", "email": "alice@example.com", "password": "secret"
    })
    assert res.status_code == 201
    assert res.json()["email"] == "alice@example.com"

    login = client.post("/api/auth/login", json={
        "email": "alice@example.com", "password": "secret"
    })
    assert login.status_code == 200
    assert "access_token" in login.json()

def test_duplicate_email_rejected(client):
    client.post("/api/auth/register", json={
        "name": "Alice", "email": "alice@example.com", "password": "secret"
    })
    res = client.post("/api/auth/register", json={
        "name": "Alice 2", "email": "alice@example.com", "password": "secret"
    })
    assert res.status_code == 400

def test_invalid_login_rejected(client):
    res = client.post("/api/auth/login", json={
        "email": "nobody@example.com", "password": "wrong"
    })
    assert res.status_code == 401