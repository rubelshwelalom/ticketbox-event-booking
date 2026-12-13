from datetime import datetime, timedelta, timezone

def setup_event(client):
    client.post("/api/auth/register", json={"name": "Admin", "email": "a@t.com", "password": "123", "role": "admin"})
    a_tok = client.post("/api/auth/login", json={"email": "a@t.com", "password": "123"}).json()["access_token"]
    admin_h = {"Authorization": f"Bearer {a_tok}"}

    client.post("/api/auth/register", json={"name": "User", "email": "u@t.com", "password": "123", "role": "user"})
    u_tok = client.post("/api/auth/login", json={"email": "u@t.com", "password": "123"}).json()["access_token"]
    user_h = {"Authorization": f"Bearer {u_tok}"}

    client.post("/api/auth/register", json={"name": "Other", "email": "other@t.com", "password": "123", "role": "user"})
    o_tok = client.post("/api/auth/login", json={"email": "other@t.com", "password": "123"}).json()["access_token"]
    other_h = {"Authorization": f"Bearer {o_tok}"}

    future = (datetime.now(timezone.utc) + timedelta(days=3)).isoformat()
    ev = client.post("/api/events", json={
        "event_code": "BOOK-1", "name": "Final Match", "venue": "Stadium",
        "category": "sports", "date_time": future, "ticket_price": 40.0, "seats_available": 5
    }, headers=admin_h).json()
    return admin_h, user_h, other_h, ev["id"]

def test_booking_and_cancellation_flow(client):
    admin_h, user_h, other_h, event_id = setup_event(client)

    # Book 2 tickets
    b_res = client.post(f"/api/events/{event_id}/book", json={"tickets": 2}, headers=user_h)
    assert b_res.status_code == 201
    assert b_res.json()["total_price"] == 80.0
    booking_id = b_res.json()["id"]

    # Overbooking rejected (only 3 left)
    fail_res = client.post(f"/api/events/{event_id}/book", json={"tickets": 4}, headers=user_h)
    assert fail_res.status_code == 400

    # Zero or negative tickets rejected
    zero_res = client.post(f"/api/events/{event_id}/book", json={"tickets": 0}, headers=user_h)
    assert zero_res.status_code == 400

    # Another user cannot cancel someone else's booking
    unauth_cancel = client.post(f"/api/bookings/{booking_id}/cancel", headers=other_h)
    assert unauth_cancel.status_code == 403

    # Cancel booking restores seats
    c_res = client.post(f"/api/bookings/{booking_id}/cancel", headers=user_h)
    assert c_res.status_code == 200
    assert c_res.json()["status"] == "cancelled"

    # Double cancel rejected
    c_res2 = client.post(f"/api/bookings/{booking_id}/cancel", headers=user_h)
    assert c_res2.status_code == 400

    # Admin adds seats
    add_res = client.post(f"/api/events/{event_id}/add-seats", json={"seats": 10}, headers=admin_h)
    assert add_res.status_code == 200
    assert add_res.json()["seats_available"] == 15

def test_past_event_cannot_be_booked(client):
    admin_h, user_h, _, _ = setup_event(client)
    past = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    ev = client.post("/api/events", json={
        "event_code": "PAST-1", "name": "Old Show", "venue": "Hall",
        "category": "theatre", "date_time": past, "ticket_price": 20.0, "seats_available": 10
    }, headers=admin_h).json()

    res = client.post(f"/api/events/{ev['id']}/book", json={"tickets": 1}, headers=user_h)
    assert res.status_code == 400