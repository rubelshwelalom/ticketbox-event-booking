from typing import Optional
from datetime import datetime, timezone
import jwt
from pydantic import BaseModel, EmailStr
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import Base, engine, get_db
from models import User, Event, Booking
from schemas import UserCreate, UserLogin, EventCreate, EventUpdate, BookRequest, AddSeatsRequest
from auth import hash_password, verify_password, create_token, get_current_user, require_admin

Base.metadata.create_all(bind=engine)
app = FastAPI(title="Event Ticket Booking API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class GoogleAuthRequest(BaseModel):
    credential: Optional[str] = None
    email: Optional[EmailStr] = None
    name: Optional[str] = None
    role: Optional[str] = "user"


@app.post("/api/auth/register", status_code=201)
def register(user: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    new_user = User(
        name=user.name,
        email=user.email,
        hashed_password=hash_password(user.password),
        role=user.role if user.role in ["user", "admin"] else "user",
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"id": new_user.id, "name": new_user.name, "email": new_user.email, "role": new_user.role}


@app.post("/api/auth/login")
def login(creds: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == creds.email).first()
    if not user or not verify_password(creds.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token(user.id, user.role)
    return {"access_token": token, "token_type": "bearer", "role": user.role, "name": user.name}


@app.post("/api/auth/google")
def google_login(payload: GoogleAuthRequest, db: Session = Depends(get_db)):
    email = payload.email
    name = payload.name

    if payload.credential:
        try:
            unverified = jwt.decode(payload.credential, options={"verify_signature": False})
            email = unverified.get("email", email)
            name = unverified.get("name", name)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid Google credential token")

    if not email:
        raise HTTPException(status_code=400, detail="Google account email is required")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            name=name or email.split("@")[0].replace(".", " ").title(),
            email=email,
            hashed_password=hash_password(f"google-oauth-{email}"),
            role=payload.role if payload.role in ["user", "admin"] else "user",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    token = create_token(user.id, user.role)
    return {"access_token": token, "token_type": "bearer", "role": user.role, "name": user.name}


@app.post("/api/events", status_code=201)
def create_event(event: EventCreate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    if db.query(Event).filter(Event.event_code == event.event_code).first():
        raise HTTPException(status_code=400, detail="Event code already exists")
    new_event = Event(**event.model_dump())
    db.add(new_event)
    db.commit()
    db.refresh(new_event)
    return new_event


@app.get("/api/events")
def list_upcoming_events(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    return db.query(Event).filter(Event.date_time >= now).order_by(Event.date_time.asc()).all()


@app.get("/api/events/search")
def search_events(
    name: Optional[str] = None,
    venue: Optional[str] = None,
    category: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Event)
    if name:
        query = query.filter(Event.name.ilike(f"%{name}%"))
    if venue:
        query = query.filter(Event.venue.ilike(f"%{venue}%"))
    if category:
        query = query.filter(Event.category.ilike(f"%{category}%"))
    if start_date:
        query = query.filter(Event.date_time >= start_date.replace(tzinfo=None))
    if end_date:
        query = query.filter(Event.date_time <= end_date.replace(tzinfo=None))
    if min_price is not None:
        query = query.filter(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.filter(Event.ticket_price <= max_price)
    return query.all()


@app.put("/api/events/{event_id}")
def update_event(event_id: int, updates: EventUpdate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    update_data = updates.model_dump(exclude_unset=True)
    if "event_code" in update_data:
        existing = db.query(Event).filter(Event.event_code == update_data["event_code"], Event.id != event_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Event code already in use")
    for key, val in update_data.items():
        setattr(event, key, val)
    db.commit()
    db.refresh(event)
    return event


@app.delete("/api/events/{event_id}", status_code=204)
def delete_event(event_id: int, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    db.delete(event)
    db.commit()


@app.post("/api/events/{event_id}/book", status_code=201)
def book_tickets(event_id: int, req: BookRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if req.tickets < 1:
        raise HTTPException(status_code=400, detail="Ticket count must be at least 1")
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if event.date_time <= now:
        raise HTTPException(status_code=400, detail="Cannot book past events")
    if req.tickets > event.seats_available:
        raise HTTPException(status_code=400, detail="Not enough seats available")

    event.seats_available -= req.tickets
    booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        tickets=req.tickets,
        total_price=event.ticket_price * req.tickets,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


@app.post("/api/events/{event_id}/add-seats")
def add_seats(event_id: int, req: AddSeatsRequest, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    if req.seats < 1:
        raise HTTPException(status_code=400, detail="Seats to add must be at least 1")
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    event.seats_available += req.seats
    db.commit()
    db.refresh(event)
    return event


@app.get("/api/bookings/me")
def get_my_bookings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    bookings = db.query(Booking).filter(Booking.user_id == current_user.id).order_by(Booking.booked_at.desc()).all()
    result = []
    for b in bookings:
        result.append({
            "id": b.id,
            "tickets": b.tickets,
            "total_price": b.total_price,
            "booked_at": b.booked_at,
            "status": b.status,
            "event": {
                "id": b.event.id,
                "event_code": b.event.event_code,
                "name": b.event.name,
                "venue": b.event.venue,
                "date_time": b.event.date_time,
            } if b.event else None
        })
    return result


@app.post("/api/bookings/{booking_id}/cancel")
def cancel_booking(booking_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to cancel this booking")
    if booking.status == "cancelled":
        raise HTTPException(status_code=400, detail="Booking is already cancelled")
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if booking.event and booking.event.date_time <= now:
        raise HTTPException(status_code=400, detail="Cannot cancel a booking after event has started")

    booking.status = "cancelled"
    if booking.event:
        booking.event.seats_available += booking.tickets
    db.commit()
    db.refresh(booking)
    return booking