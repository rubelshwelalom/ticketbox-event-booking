# TicketBox — Event Ticket Booking System (TDD Kata)

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)** with **FastAPI (Python)**, **SQLite/SQLAlchemy**, **JWT Authentication**, and a **React + Tailwind CSS** single-page application.

---

## Features

- **Authentication & Role-Based Access Control (RBAC):** User registration and login with JWT bearer tokens supporting `user` (Customer) and `admin` roles.
- **Event Management (Admin):** Create, update, delete events, and dynamically add seats to existing events. Enforces unique `event_code` across all events.
- **Event Discovery & Filtering:** View upcoming events and filter by event name, venue, category, date range, and price range.
- **Ticket Booking & Cancellation:**
  - Validates positive integer ticket quantities and prevents overbooking.
  - Blocks bookings for past or sold-out events.
  - Locks in `total_price` at the time of purchase.
  - Allows users to cancel their own confirmed bookings prior to event start time, automatically restoring available seats and preventing double cancellations.

---

## Project Structure

```text
event-ticket-booking/
├── backend/          # FastAPI REST API, SQLAlchemy models, Pytest suite
├── frontend/         # React + Vite + Tailwind CSS SPA
├── docs/screenshots/ # Application UI screenshots
├── prompts/          # Unedited AI conversation logs
└── README.md         # Project documentation & AI usage reflection