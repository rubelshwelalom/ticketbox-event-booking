import React, { useState, useEffect } from "react";
import axios from "axios";

const API = "http://localhost:8000/api";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [role, setRole] = useState(localStorage.getItem("role") || "user");
  const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
  const [view, setView] = useState("events"); // "events" | "bookings" | "admin"
  const [isRegister, setIsRegister] = useState(false);

  // Auth form
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", role: "user" });
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  // Events & Search
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({
    name: "",
    venue: "",
    category: "",
    start_date: "",
    end_date: "",
    min_price: "",
    max_price: "",
  });
  const [ticketCounts, setTicketCounts] = useState({});

  // Bookings
  const [bookings, setBookings] = useState([]);

  // Admin Event Form
  const [editingId, setEditingId] = useState(null);
  const [eventForm, setEventForm] = useState({
    event_code: "",
    name: "",
    venue: "",
    category: "concert",
    date_time: "",
    ticket_price: 50,
    seats_available: 100,
  });
  const [seatAdd, setSeatAdd] = useState({});

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    if (token) {
      fetchEvents();
      fetchBookings();
    }
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      if (isRegister) {
        await axios.post(`${API}/auth/register`, authForm);
        setIsRegister(false);
        setMsg("Account created! Please log in.");
      } else {
        const res = await axios.post(`${API}/auth/login`, {
          email: authForm.email,
          password: authForm.password,
        });
        localStorage.setItem("token", res.data.access_token);
        localStorage.setItem("role", res.data.role);
        localStorage.setItem("userName", res.data.name);
        setToken(res.data.access_token);
        setRole(res.data.role);
        setUserName(res.data.name);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Authentication failed");
    }
  };

  const logout = () => {
    localStorage.clear();
    setToken("");
    setRole("user");
    setView("events");
  };

  const fetchEvents = async () => {
    try {
      const res = await axios.get(`${API}/events`, authHeaders);
      setEvents(res.data);
    } catch (err) {
      if (err.response?.status === 401) logout();
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setError("");
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.append(k, v);
    });
    try {
      const res = await axios.get(`${API}/events/search?${params.toString()}`, authHeaders);
      setEvents(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Search failed");
    }
  };

  const handleBook = async (eventId) => {
    setError("");
    setMsg("");
    const count = parseInt(ticketCounts[eventId] || 1, 10);
    try {
      await axios.post(`${API}/events/${eventId}/book`, { tickets: count }, authHeaders);
      setMsg(`Booked ${count} ticket(s) successfully!`);
      fetchEvents();
      fetchBookings();
    } catch (err) {
      setError(err.response?.data?.detail || "Booking failed");
    }
  };

  const fetchBookings = async () => {
    try {
      const res = await axios.get(`${API}/bookings/me`, authHeaders);
      setBookings(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancel = async (bookingId) => {
    setError("");
    setMsg("");
    try {
      await axios.post(`${API}/bookings/${bookingId}/cancel`, {}, authHeaders);
      setMsg("Booking cancelled and seats restored.");
      fetchEvents();
      fetchBookings();
    } catch (err) {
      setError(err.response?.data?.detail || "Cancellation failed");
    }
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      if (editingId) {
        await axios.put(`${API}/events/${editingId}`, eventForm, authHeaders);
        setMsg("Event updated!");
      } else {
        await axios.post(`${API}/events`, eventForm, authHeaders);
        setMsg("Event created!");
      }
      setEditingId(null);
      setEventForm({
        event_code: "",
        name: "",
        venue: "",
        category: "concert",
        date_time: "",
        ticket_price: 50,
        seats_available: 100,
      });
      fetchEvents();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save event");
    }
  };

  const handleDeleteEvent = async (id) => {
    setError("");
    setMsg("");
    try {
      await axios.delete(`${API}/events/${id}`, authHeaders);
      setMsg("Event deleted.");
      fetchEvents();
    } catch (err) {
      setError(err.response?.data?.detail || "Delete failed");
    }
  };

  const handleAddSeats = async (id) => {
    setError("");
    setMsg("");
    const seats = parseInt(seatAdd[id] || 10, 10);
    try {
      await axios.post(`${API}/events/${id}/add-seats`, { seats }, authHeaders);
      setMsg(`Added ${seats} seats!`);
      setSeatAdd({ ...seatAdd, [id]: "" });
      fetchEvents();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add seats");
    }
  };

  // --- LOGIN / REGISTER SCREEN ---
  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md border border-slate-100">
          <h1 className="text-3xl font-extrabold text-indigo-600 mb-1">TicketBox</h1>
          <p className="text-sm text-slate-500 mb-6">
            {isRegister ? "Create a new account to get started" : "Sign in to browse and book live events"}
          </p>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>}
          {msg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded-lg mb-4 text-sm">{msg}</div>}
          <form onSubmit={handleAuth} className="space-y-4">
            {isRegister && (
              <input
                className="w-full border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Full Name"
                required
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
              />
            )}
            <input
              className="w-full border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              type="email"
              placeholder="Email Address"
              required
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            />
            <input
              className="w-full border border-slate-300 p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              type="password"
              placeholder="Password"
              required
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            />
            {isRegister && (
              <select
                className="w-full border border-slate-300 p-2.5 rounded-lg bg-white"
                value={authForm.role}
                onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
              >
                <option value="user">Customer Account</option>
                <option value="admin">Admin Account</option>
              </select>
            )}
            <button className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-semibold hover:bg-indigo-700 transition">
              {isRegister ? "Create Account" : "Sign In"}
            </button>
          </form>
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
              setMsg("");
            }}
            className="mt-4 text-sm text-indigo-600 hover:underline block mx-auto"
          >
            {isRegister ? "Already have an account? Sign In" : "Need an account? Register"}
          </button>
        </div>
      </div>
    );
  }

  // --- MAIN DASHBOARD ---
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <nav className="bg-indigo-600 text-white px-6 py-4 flex flex-wrap justify-between items-center shadow-md gap-4">
        <span className="font-extrabold text-xl tracking-tight">TicketBox</span>
        <div className="flex flex-wrap gap-3 items-center">
          <button
            onClick={() => setView("events")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              view === "events" ? "bg-indigo-800" : "hover:bg-indigo-500"
            }`}
          >
            Upcoming Events
          </button>
          <button
            onClick={() => setView("bookings")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              view === "bookings" ? "bg-indigo-800" : "hover:bg-indigo-500"
            }`}
          >
            My Bookings ({bookings.length})
          </button>
          {role === "admin" && (
            <button
              onClick={() => setView("admin")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                view === "admin" ? "bg-indigo-800" : "hover:bg-indigo-500"
              }`}
            >
              Admin Panel
            </button>
          )}
          <span className="text-xs bg-indigo-500 px-2.5 py-1 rounded-full font-medium">
            {userName} • {role.toUpperCase()}
          </span>
          <button
            onClick={logout}
            className="bg-red-500 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-red-600 transition"
          >
            Logout
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-6">
        {error && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        {msg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded-lg mb-4 text-sm">{msg}</div>}

        {/* EVENTS VIEW */}
        {view === "events" && (
          <>
            <form onSubmit={handleSearch} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                className="border border-slate-300 p-2 rounded-lg text-sm"
                placeholder="Search by event name..."
                value={filters.name}
                onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              />
              <input
                className="border border-slate-300 p-2 rounded-lg text-sm"
                placeholder="Venue..."
                value={filters.venue}
                onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
              />
              <select
                className="border border-slate-300 p-2 rounded-lg text-sm bg-white"
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              >
                <option value="">All Categories</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
              <div className="flex gap-2">
                <input
                  className="border border-slate-300 p-2 rounded-lg text-sm w-1/2"
                  type="number"
                  placeholder="Min $"
                  value={filters.min_price}
                  onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                />
                <input
                  className="border border-slate-300 p-2 rounded-lg text-sm w-1/2"
                  type="number"
                  placeholder="Max $"
                  value={filters.max_price}
                  onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2 md:col-span-2">
                <span className="text-xs text-slate-500 whitespace-nowrap">From:</span>
                <input
                  className="border border-slate-300 p-2 rounded-lg text-sm w-full"
                  type="datetime-local"
                  value={filters.start_date}
                  onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                />
                <span className="text-xs text-slate-500 whitespace-nowrap">To:</span>
                <input
                  className="border border-slate-300 p-2 rounded-lg text-sm w-full"
                  type="datetime-local"
                  value={filters.end_date}
                  onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                />
              </div>
              <div className="flex gap-2 md:col-span-2">
                <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 flex-1">
                  Search & Filter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilters({ name: "", venue: "", category: "", start_date: "", end_date: "", min_price: "", max_price: "" });
                    fetchEvents();
                  }}
                  className="bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-300"
                >
                  Reset
                </button>
              </div>
            </form>

            {events.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-slate-200 text-slate-500">
                No upcoming events found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {events.map((ev) => {
                  const isPast = new Date(ev.date_time) <= new Date();
                  const isSoldOut = ev.seats_available === 0;
                  const disabled = isPast || isSoldOut;
                  return (
                    <div key={ev.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-1 rounded">{ev.event_code}</span>
                          <span className="text-xs uppercase font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{ev.category}</span>
                        </div>
                        <h2 className="text-lg font-bold text-slate-900">{ev.name}</h2>
                        <p className="text-sm text-slate-600 mt-1">{ev.venue}</p>
                        <p className="text-xs text-slate-500 mt-1">{new Date(ev.date_time).toLocaleString()}</p>
                        <div className="mt-4 flex justify-between items-center">
                          <span className="text-2xl font-extrabold text-slate-900">${ev.ticket_price}</span>
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${isSoldOut ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
                            {ev.seats_available} seats left
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-slate-100 flex gap-2">
                        <input
                          type="number"
                          min="1"
                          max={ev.seats_available}
                          disabled={disabled}
                          value={ticketCounts[ev.id] || 1}
                          onChange={(e) => setTicketCounts({ ...ticketCounts, [ev.id]: e.target.value })}
                          className="border border-slate-300 rounded-lg p-2 w-20 text-center text-sm disabled:bg-slate-100"
                        />
                        <button
                          disabled={disabled}
                          onClick={() => handleBook(ev.id)}
                          className={`flex-1 py-2 rounded-lg font-semibold text-sm text-white transition ${
                            disabled ? "bg-slate-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"
                          }`}
                        >
                          {isPast ? "Event Started" : isSoldOut ? "Sold Out" : "Book Tickets"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* MY BOOKINGS VIEW */}
        {view === "bookings" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">My Bookings</h2>
            {bookings.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-slate-200 text-slate-500">
                You haven&apos;t booked any tickets yet.
              </div>
            ) : (
              bookings.map((b) => {
                const canCancel = b.status === "confirmed" && b.event && new Date(b.event.date_time) > new Date();
                return (
                  <div key={b.id} className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-wrap justify-between items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg text-slate-900">{b.event?.name}</h3>
                        <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded">{b.event?.event_code}</span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1">
                        {b.event?.venue} • {b.event && new Date(b.event.date_time).toLocaleString()}
                      </p>
                      <p className="text-sm mt-2 text-slate-700">
                        Tickets: <strong>{b.tickets}</strong> • Total Paid: <strong>${b.total_price}</strong> • Booked on:{" "}
                        {new Date(b.booked_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                          b.status === "confirmed" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                        }`}
                      >
                        {b.status}
                      </span>
                      {canCancel && (
                        <button
                          onClick={() => handleCancel(b.id)}
                          className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm font-medium transition"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ADMIN PANEL */}
        {view === "admin" && role === "admin" && (
          <div className="space-y-8">
            <form onSubmit={handleSaveEvent} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-3 flex justify-between items-center">
                <h2 className="text-lg font-bold">{editingId ? "Edit Event" : "Create New Event"}</h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setEventForm({ event_code: "", name: "", venue: "", category: "concert", date_time: "", ticket_price: 50, seats_available: 100 });
                    }}
                    className="text-sm text-slate-500 underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <input
                className="border border-slate-300 p-2.5 rounded-lg text-sm"
                placeholder="Unique Event Code (e.g. EVT-01)"
                required
                value={eventForm.event_code}
                onChange={(e) => setEventForm({ ...eventForm, event_code: e.target.value })}
              />
              <input
                className="border border-slate-300 p-2.5 rounded-lg text-sm"
                placeholder="Event Name"
                required
                value={eventForm.name}
                onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
              />
              <input
                className="border border-slate-300 p-2.5 rounded-lg text-sm"
                placeholder="Venue"
                required
                value={eventForm.venue}
                onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
              />
              <select
                className="border border-slate-300 p-2.5 rounded-lg text-sm bg-white"
                value={eventForm.category}
                onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
              <input
                className="border border-slate-300 p-2.5 rounded-lg text-sm"
                type="datetime-local"
                required
                value={eventForm.date_time}
                onChange={(e) => setEventForm({ ...eventForm, date_time: e.target.value })}
              />
              <input
                className="border border-slate-300 p-2.5 rounded-lg text-sm"
                type="number"
                step="0.01"
                placeholder="Ticket Price ($)"
                required
                value={eventForm.ticket_price}
                onChange={(e) => setEventForm({ ...eventForm, ticket_price: parseFloat(e.target.value) })}
              />
              <input
                className="border border-slate-300 p-2.5 rounded-lg text-sm"
                type="number"
                placeholder="Seats Available"
                required
                value={eventForm.seats_available}
                onChange={(e) => setEventForm({ ...eventForm, seats_available: parseInt(e.target.value, 10) })}
              />
              <button className="bg-indigo-600 text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-indigo-700 md:col-span-2 transition">
                {editingId ? "Save Changes" : "Create Event"}
              </button>
            </form>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
              <h3 className="font-bold text-lg">Manage Events & Seat Inventory</h3>
              {events.map((ev) => (
                <div key={ev.id} className="border-b border-slate-100 pb-4 flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded mr-2">{ev.event_code}</span>
                    <strong>{ev.name}</strong> — <span className="text-sm text-slate-600">{ev.venue}</span>
                    <span className="ml-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {ev.seats_available} seats
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="number"
                      min="1"
                      placeholder="+Seats"
                      className="border border-slate-300 p-1.5 w-20 rounded-lg text-sm"
                      value={seatAdd[ev.id] || ""}
                      onChange={(e) => setSeatAdd({ ...seatAdd, [ev.id]: e.target.value })}
                    />
                    <button
                      onClick={() => handleAddSeats(ev.id)}
                      className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-emerald-700"
                    >
                      Add Seats
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(ev.id);
                        setEventForm({
                          event_code: ev.event_code,
                          name: ev.name,
                          venue: ev.venue,
                          category: ev.category,
                          date_time: ev.date_time.slice(0, 16),
                          ticket_price: ev.ticket_price,
                          seats_available: ev.seats_available,
                        });
                      }}
                      className="bg-amber-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-amber-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteEvent(ev.id)}
                      className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}