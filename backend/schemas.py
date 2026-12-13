from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Optional[str] = "user"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class EventCreate(BaseModel):
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float = Field(ge=0)
    seats_available: int = Field(ge=0)

class EventUpdate(BaseModel):
    event_code: Optional[str] = None
    name: Optional[str] = None
    venue: Optional[str] = None
    category: Optional[str] = None
    date_time: Optional[datetime] = None
    ticket_price: Optional[float] = Field(default=None, ge=0)
    seats_available: Optional[int] = Field(default=None, ge=0)

class BookRequest(BaseModel):
    tickets: int

class AddSeatsRequest(BaseModel):
    seats: int