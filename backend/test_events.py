from datetime import datetime, timedelta, timezone

def get_headers(client, role="user", email="u@test.com"):
    client.post("/api/auth/register", json={"name": "Test", "email": email, "password": "123", "role": role})
    res = client.post("/api/auth/login", json={"email": email, "password": "123"})
    return {"Authorization": f"Bearer {res.json()['access_token']}"}

def test_admin_can_create_event_and_unique_code_enforced(client):
    admin_h = get_headers(client, "admin", "admin@test.com")
    future = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()
    payload = {
        "event_code": "EVT-101", "name": "Rock Fest", "venue": "Arena",
        "category": "concert", "date_time": future, "ticket_price": 50.0, "seats_available": 100
    }
    res1 = client.post("/api/events", json=payload, headers=admin_h)
    assert res1.status_code == 201

    res2 = client.post("/api/events", json=payload, headers=admin_h)
    assert res2.status_code == 400

def test_regular_user_cannot_create_event(client):
    user_h = get_headers(client, "user", "user@test.com")
    future = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()
    res = client.post("/api/events", json={
        "event_code": "EVT-102", "name": "Jazz", "venue": "Club",
        "category": "concert", "date_time": future, "ticket_price": 30.0, "seats_available": 50
    }, headers=user_h)
    assert res.status_code == 403

def test_search_events(client):
    admin_h = get_headers(client, "admin", "admin@test.com")
    user_h = get_headers(client, "user", "user@test.com")
    future = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()

    client.post("/api/events", json={
        "event_code": "EVT-201", "name": "Tech Summit", "venue": "Hall A",
        "category": "conference", "date_time": future, "ticket_price": 120.0, "seats_available": 200
    }, headers=admin_h)
    client.post("/api/events", json={
        "event_code": "EVT-202", "name": "Comedy Night", "venue": "Club B",
        "category": "theatre", "date_time": future, "ticket_price": 25.0, "seats_available": 80
    }, headers=admin_h)

    res = client.get("/api/events/search?category=conference&max_price=150", headers=user_h)
    assert res.status_code == 200
    assert len(res.json()) == 1
    assert res.json()[0]["event_code"] == "EVT-201"