import React, { useState, useEffect, useRef } from "react";
import axios from "axios";

const API = "http://localhost:8000/api";

const isVideoMedia = (slide) => {
  if (slide?.type === "video") return true;
  if (slide?.type === "image") return false;
  const url = (slide?.url || "").toLowerCase();
  return /\.(mp4|webm|ogg)(\?.*)?$/.test(url);
};

const DEFAULT_HERO_SLIDES = [
  {
    type: "video",
    url: "https://assets.mixkit.co/videos/preview/mixkit-crowd-at-a-concert-waving-their-hands-in-the-air-4640-large.mp4",
    poster: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1400&q=80",
    tag: "Live Concerts",
    title: "Feel the energy of live stadium tours",
    subtitle: "Front-row access to global headliners and sold-out arena nights.",
  },
  {
    type: "video",
    url: "https://assets.mixkit.co/videos/preview/mixkit-stage-lights-at-a-rock-concert-4643-large.mp4",
    poster: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1400&q=80",
    tag: "Festivals & Nightlife",
    title: "Unforgettable nights under the lights",
    subtitle: "Instant digital tickets with real-time seat lock and easy cancellation.",
  },
  {
    type: "image",
    url: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=80",
    tag: "Tech & Summits",
    title: "Connect with innovators & industry leaders",
    subtitle: "Reserve passes for keynotes, workshops, and flagship conferences.",
  },
  {
    type: "image",
    url: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1400&q=80",
    tag: "Theatre & Arts",
    title: "Curated performances & grand premieres",
    subtitle: "Book verified seats in seconds with zero hidden hassles.",
  },
];

const DEFAULT_CATEGORY_MEDIA = {
  concert: {
    image: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1000&q=80",
    badge: "bg-purple-600/90 text-white",
    headliners: ["The Midnight Echo", "Aria Vance (Special Guest)", "DJ Pulse — Opening Set"],
    highlights: ["Gates open 60 mins prior", "VIP lounge & merch booth available", "Live 360° stage sound & light show"],
  },
  conference: {
    image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80",
    badge: "bg-sky-600/90 text-white",
    headliners: ["Dr. Elena Rostova — AI Keynote", "Marcus Chen — Cloud Architecture", "Panel: Future of Engineering"],
    highlights: ["All-day networking & coffee lounge", "Interactive breakout workshops", "Digital attendee certificate included"],
  },
  sports: {
    image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=80",
    badge: "bg-amber-600/90 text-white",
    headliners: ["Championship Finals Matchup", "Halftime Fan Showcase", "Post-Match Trophy Ceremony"],
    highlights: ["Stadium gates open 90 mins early", "Official fan zone & food concourse", "Reserved tiered seating"],
  },
  theatre: {
    image: "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1000&q=80",
    badge: "bg-rose-600/90 text-white",
    headliners: ["Royal Symphony Ensemble", "Directed by Julian Mercer", "Lead Cast & Live Orchestra"],
    highlights: ["2 Acts with 20-minute intermission", "Formal / Smart-casual dress recommended", "Printed collector playbill at entry"],
  },
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [role, setRole] = useState(localStorage.getItem("role") || "user");
  const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
  const [view, setView] = useState("events");
  const [isRegister, setIsRegister] = useState(false);

  // Day / Night Mode & Interactive Spotlight UI States (Login Screen)
  const [isNightMode, setIsNightMode] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50 });
  const [cardTilt, setCardTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
  const authCardRef = useRef(null);

  // Admin-configurable Media States
  const [heroSlides, setHeroSlides] = useState(() => {
    try {
      const saved = localStorage.getItem("tb_hero_slides_v2");
      return saved ? JSON.parse(saved) : DEFAULT_HERO_SLIDES;
    } catch {
      return DEFAULT_HERO_SLIDES;
    }
  });

  const [categoryMedia, setCategoryMedia] = useState(() => {
    try {
      const saved = localStorage.getItem("tb_category_media");
      return saved ? JSON.parse(saved) : DEFAULT_CATEGORY_MEDIA;
    } catch {
      return DEFAULT_CATEGORY_MEDIA;
    }
  });

  const [eventOverrides, setEventOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem("tb_event_overrides");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [newSlide, setNewSlide] = useState({ type: "video", url: "", tag: "", title: "", subtitle: "" });
  const [mediaCategoryTab, setMediaCategoryTab] = useState("concert");
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Auth form
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", role: "user" });
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Google Sign-In Modal
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleForm, setGoogleForm] = useState({
    name: "Shwel Ahmed",
    email: "shwel.google@gmail.com",
    role: "user",
  });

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
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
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
    custom_image: "",
    custom_headliners: "",
    custom_highlights: "",
  });
  const [seatAdd, setSeatAdd] = useState({});

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    localStorage.setItem("tb_hero_slides_v2", JSON.stringify(heroSlides));
  }, [heroSlides]);

  useEffect(() => {
    localStorage.setItem("tb_category_media", JSON.stringify(categoryMedia));
  }, [categoryMedia]);

  useEffect(() => {
    localStorage.setItem("tb_event_overrides", JSON.stringify(eventOverrides));
  }, [eventOverrides]);

  useEffect(() => {
    if (token || heroSlides.length === 0) return;
    const interval = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [token, heroSlides.length]);

  useEffect(() => {
    if (token) {
      fetchEvents();
      fetchBookings();
    }
  }, [token]);

  useEffect(() => {
    if (error || msg) {
      const timer = setTimeout(() => {
        setError("");
        setMsg("");
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [error, msg]);

  // Interactive Stage Spotlight & Card 3D Tilt Handlers
  const handleStageMouseMove = (e) => {
    const xPct = (e.clientX / window.innerWidth) * 100;
    const yPct = (e.clientY / window.innerHeight) * 100;
    setSpotlight({ x: xPct, y: yPct });

    if (authCardRef.current) {
      const rect = authCardRef.current.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;
      if (relX >= -0.15 && relX <= 1.15 && relY >= -0.15 && relY <= 1.15) {
        const clampedX = Math.max(0, Math.min(1, relX));
        const clampedY = Math.max(0, Math.min(1, relY));
        setCardTilt({
          rotateX: (0.5 - clampedY) * 7,
          rotateY: (clampedX - 0.5) * 9,
          glareX: clampedX * 100,
          glareY: clampedY * 100,
        });
      } else {
        setCardTilt((prev) => ({ ...prev, rotateX: 0, rotateY: 0 }));
      }
    }
  };

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: "", color: "bg-white/20" };
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 10) score++;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    const levels = [
      { label: "Weak", color: "bg-rose-500" },
      { label: "Fair", color: "bg-amber-400" },
      { label: "Good", color: "bg-sky-400" },
      { label: "Strong", color: "bg-emerald-400" },
    ];
    const idx = Math.max(0, Math.min(3, score - 1));
    return { score, ...levels[idx] };
  };

  const getEventMedia = (ev) => {
    const base = categoryMedia[ev?.category?.toLowerCase()] || categoryMedia.concert;
    const override = ev?.event_code ? eventOverrides[ev.event_code] : null;
    return {
      image: override?.image || base.image,
      badge: base.badge,
      headliners: override?.headliners?.length ? override.headliners : base.headliners,
      highlights: override?.highlights?.length ? override.highlights : base.highlights,
    };
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);
    try {
      if (isRegister) {
        await axios.post(`${API}/auth/register`, authForm);
        setIsRegister(false);
        setMsg("Account created successfully! Please sign in.");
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
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/google`, googleForm);
      localStorage.setItem("token", res.data.access_token);
      localStorage.setItem("role", res.data.role);
      localStorage.setItem("userName", res.data.name);
      setToken(res.data.access_token);
      setRole(res.data.role);
      setUserName(res.data.name);
      setGoogleModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.detail || "Google Sign-In failed");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userName");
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
      setMsg(`Confirmed! ${count} ticket${count > 1 ? "s" : ""} reserved.`);
      setSelectedEvent(null);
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
      setMsg("Booking cancelled and seats restored to inventory.");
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
    const payload = {
      event_code: eventForm.event_code,
      name: eventForm.name,
      venue: eventForm.venue,
      category: eventForm.category,
      date_time: eventForm.date_time,
      ticket_price: eventForm.ticket_price,
      seats_available: eventForm.seats_available,
    };
    try {
      if (editingId) {
        await axios.put(`${API}/events/${editingId}`, payload, authHeaders);
        setMsg("Event details & media updated.");
      } else {
        await axios.post(`${API}/events`, payload, authHeaders);
        setMsg("New event published!");
      }

      const parsedHeadliners = eventForm.custom_headliners
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedHighlights = eventForm.custom_highlights
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      setEventOverrides((prev) => ({
        ...prev,
        [eventForm.event_code]: {
          image: eventForm.custom_image.trim(),
          headliners: parsedHeadliners,
          highlights: parsedHighlights,
        },
      }));

      setEditingId(null);
      setEventForm({
        event_code: "",
        name: "",
        venue: "",
        category: "concert",
        date_time: "",
        ticket_price: 50,
        seats_available: 100,
        custom_image: "",
        custom_headliners: "",
        custom_highlights: "",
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
      setMsg("Event removed.");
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
      setMsg(`Added +${seats} seats to inventory.`);
      setSeatAdd({ ...seatAdd, [id]: "" });
      fetchEvents();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add seats");
    }
  };

  const handleAddHeroSlide = (e) => {
    e.preventDefault();
    if (!newSlide.url.trim()) return;
    setHeroSlides([
      ...heroSlides,
      {
        type: newSlide.type,
        url: newSlide.url.trim(),
        tag: newSlide.tag.trim() || (newSlide.type === "video" ? "Live Reel" : "Featured Event"),
        title: newSlide.title.trim() || "Experience live entertainment",
        subtitle: newSlide.subtitle.trim() || "Instant digital passes with real-time seat lock.",
      },
    ]);
    setNewSlide({ type: "video", url: "", tag: "", title: "", subtitle: "" });
    setMsg(`Added new ${newSlide.type} to Login Page slideshow!`);
  };

  const handleRemoveHeroSlide = (index) => {
    if (heroSlides.length <= 1) {
      setError("At least 1 login background slide is required.");
      return;
    }
    const updated = heroSlides.filter((_, idx) => idx !== index);
    setHeroSlides(updated);
    setSlideIdx(0);
    setMsg("Removed slide from Login Page.");
  };

  // --- ULTRA-TRANSPARENT & INTERACTIVE LOGIN / REGISTER VIEW ---
  if (!token) {
    const safeIdx = slideIdx % heroSlides.length;
    const activeSlide = heroSlides[safeIdx] || DEFAULT_HERO_SLIDES[0];
    const isDayMode = !isNightMode;
    const pwdStrength = getPasswordStrength(authForm.password);

    return (
      <div
        onMouseMove={handleStageMouseMove}
        className="min-h-screen relative flex flex-col justify-between p-4 sm:p-8 bg-slate-950 overflow-hidden select-none sm:select-auto"
      >
        {/* Full-Viewport Shuffling Video & Image Background */}
        {heroSlides.map((slide, idx) => {
          const isVideo = isVideoMedia(slide);
          const isActive = idx === safeIdx;
          return isVideo ? (
            <video
              key={`${slide.url}-${idx}`}
              src={slide.url}
              poster={slide.poster}
              autoPlay
              loop
              muted
              playsInline
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-out ${
                isActive ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none"
              }`}
            />
          ) : (
            <div
              key={`${slide.url}-${idx}`}
              className={`absolute inset-0 bg-cover bg-center transition-all duration-1000 ease-out ${
                isActive ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none"
              }`}
              style={{ backgroundImage: `url(${slide.url})` }}
            />
          );
        })}

        {/* Atmospheric Stage Vignette + Cursor-Tracking Spotlight */}
        <div
          className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${
            isDayMode
              ? "bg-gradient-to-br from-slate-900/55 via-indigo-950/30 to-slate-900/50"
              : "bg-gradient-to-br from-slate-950/80 via-slate-950/50 to-indigo-950/70"
          }`}
        />
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background: `radial-gradient(650px circle at ${spotlight.x}% ${spotlight.y}%, rgba(99, 102, 241, 0.24), transparent 65%)`,
          }}
        />

        {/* Top Floating Bar with Brand & Day / Night Mode Switch */}
        <div className="relative z-20 max-w-6xl w-full mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/90 backdrop-blur-md border border-white/25 text-white flex items-center justify-center font-black text-xl shadow-lg shadow-indigo-600/30">
              T
            </div>
            <span className="text-2xl font-black tracking-tight text-white drop-shadow">
              Ticket<span className="text-indigo-400">Box</span>
            </span>
          </div>

          {/* Clean Day / Night Mode On/Off Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isNightMode}
            onClick={() => setIsNightMode(!isNightMode)}
            className="group flex items-center gap-2.5 bg-white/10 hover:bg-white/15 backdrop-blur-xl border border-white/20 px-3 py-1.5 rounded-full text-white text-xs font-semibold shadow-lg transition-all"
            title={isNightMode ? "Switch to Day Mode" : "Switch to Night Mode"}
          >
            <span className={`transition-opacity ${!isNightMode ? "text-amber-300 opacity-100" : "opacity-60"}`}>
              ☀️ Day
            </span>

            <span
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors duration-300 ${
                isNightMode ? "bg-indigo-600" : "bg-amber-400"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-300 ${
                  isNightMode ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </span>

            <span className={`transition-opacity ${isNightMode ? "text-indigo-300 opacity-100" : "opacity-60"}`}>
              🌙 Night
            </span>
          </button>
        </div>

        {/* Main Centered Content */}
        <div className="relative z-10 w-full max-w-6xl mx-auto my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Interactive Stage Showcase */}
          <div className="lg:col-span-6 text-white space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-xl border border-white/20 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{activeSlide.tag}</span>
              <span className="text-white/40">•</span>
              <span className="text-indigo-300">
                {isVideoMedia(activeSlide) ? "Live Stage Reel" : "Featured Showcase"}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] drop-shadow-md">
              {activeSlide.title}
            </h1>

            <p className="text-slate-200/90 text-base sm:text-lg leading-relaxed max-w-lg">
              {activeSlide.subtitle}
            </p>

            {/* Interactive Category Pills to Switch Background Video/Photo */}
            <div className="flex flex-wrap gap-2 pt-1">
              {heroSlides.map((s, idx) => {
                const active = idx === safeIdx;
                return (
                  <button
                    key={`${s.tag}-${idx}`}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md border transition-all duration-300 ${
                      active
                        ? "bg-indigo-600/85 border-indigo-400 text-white shadow-lg shadow-indigo-600/30 scale-105"
                        : "bg-white/10 border-white/15 text-white/75 hover:bg-white/20 hover:text-white"
                    }`}
                  >
                    {s.tag}
                  </button>
                );
              })}
            </div>

            {/* Interactive Progress Bars */}
            <div className="flex items-center gap-2.5 max-w-xs pt-1">
              {heroSlides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden hover:bg-white/35 transition"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      idx === safeIdx ? "w-full bg-indigo-400" : idx < safeIdx ? "w-full bg-white/50" : "w-0"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right Ultra-Transparent 3D Interactive Glass Auth Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div
              ref={authCardRef}
              style={{
                transform: `perspective(1100px) rotateX(${cardTilt.rotateX}deg) rotateY(${cardTilt.rotateY}deg)`,
              }}
              className={`relative overflow-hidden backdrop-blur-2xl p-7 sm:p-9 rounded-[2rem] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.65)] border transition-all duration-300 w-full max-w-md ${
                isDayMode
                  ? "bg-white/65 border-white/60 text-slate-900"
                  : "bg-slate-950/35 border-white/20 text-white"
              }`}
            >
              {/* Specular Cursor Glare Overlay */}
              <div
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  background: `radial-gradient(360px circle at ${cardTilt.glareX}% ${cardTilt.glareY}%, rgba(255,255,255,0.16), transparent 60%)`,
                }}
              />

              {/* Mode Switcher Pill Tabs */}
              <div
                className={`relative z-10 grid grid-cols-2 p-1 rounded-2xl mb-6 border ${
                  isDayMode ? "bg-slate-900/10 border-slate-900/10" : "bg-white/10 border-white/15"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setError("");
                    setMsg("");
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    !isRegister
                      ? "bg-indigo-600 text-white shadow-md"
                      : isDayMode
                      ? "text-slate-700 hover:text-slate-950"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true);
                    setError("");
                    setMsg("");
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    isRegister
                      ? "bg-indigo-600 text-white shadow-md"
                      : isDayMode
                      ? "text-slate-700 hover:text-slate-950"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="relative z-10">
                <h2 className="text-2xl font-extrabold tracking-tight">
                  {isRegister ? "Claim your VIP access" : "Welcome back"}
                </h2>
                <p className={`text-xs mt-1 mb-5 ${isDayMode ? "text-slate-600" : "text-slate-300/85"}`}>
                  {isRegister
                    ? "Create a TicketBox pass to reserve seats or host events"
                    : "Sign in to access your digital passes & live seat reservations"}
                </p>

                {error && (
                  <div className="bg-rose-500/20 backdrop-blur-md border border-rose-400/40 text-rose-100 p-3 rounded-xl mb-4 text-xs font-medium">
                    {error}
                  </div>
                )}
                {msg && (
                  <div className="bg-emerald-500/20 backdrop-blur-md border border-emerald-400/40 text-emerald-100 p-3 rounded-xl mb-4 text-xs font-medium">
                    {msg}
                  </div>
                )}

                <form onSubmit={handleAuth} className="space-y-3.5">
                  {isRegister && (
                    <div>
                      <label
                        className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                          isDayMode ? "text-slate-700" : "text-slate-300"
                        }`}
                      >
                        Full Name
                      </label>
                      <input
                        className={`w-full px-3.5 py-2.5 rounded-xl text-sm backdrop-blur-md border focus:outline-none focus:ring-2 focus:ring-indigo-400 transition ${
                          isDayMode
                            ? "bg-white/75 border-slate-300 text-slate-900 placeholder-slate-400"
                            : "bg-white/10 border-white/20 text-white placeholder-white/40 focus:bg-white/15"
                        }`}
                        placeholder="e.g. Shwel Ahmed"
                        required
                        value={authForm.name}
                        onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      />
                    </div>
                  )}

                  <div>
                    <label
                      className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                        isDayMode ? "text-slate-700" : "text-slate-300"
                      }`}
                    >
                      Email Address
                    </label>
                    <input
                      className={`w-full px-3.5 py-2.5 rounded-xl text-sm backdrop-blur-md border focus:outline-none focus:ring-2 focus:ring-indigo-400 transition ${
                        isDayMode
                          ? "bg-white/75 border-slate-300 text-slate-900 placeholder-slate-400"
                          : "bg-white/10 border-white/20 text-white placeholder-white/40 focus:bg-white/15"
                      }`}
                      type="email"
                      placeholder="you@example.com"
                      required
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label
                        className={`block text-[11px] font-bold uppercase tracking-wider ${
                          isDayMode ? "text-slate-700" : "text-slate-300"
                        }`}
                      >
                        Password
                      </label>
                      {capsLockOn && (
                        <span className="text-[10px] font-bold text-amber-300">⇪ Caps Lock is ON</span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        className={`w-full px-3.5 py-2.5 pr-14 rounded-xl text-sm backdrop-blur-md border focus:outline-none focus:ring-2 focus:ring-indigo-400 transition ${
                          isDayMode
                            ? "bg-white/75 border-slate-300 text-slate-900 placeholder-slate-400"
                            : "bg-white/10 border-white/20 text-white placeholder-white/40 focus:bg-white/15"
                        }`}
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        required
                        value={authForm.password}
                        onKeyUp={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
                        onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold px-2 py-0.5 rounded-md transition ${
                          isDayMode
                            ? "text-slate-600 hover:bg-slate-200/70"
                            : "text-white/70 hover:text-white hover:bg-white/10"
                        }`}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>

                    {/* Interactive Password Strength Bar in Register Mode */}
                    {isRegister && authForm.password && (
                      <div className="mt-2 space-y-1">
                        <div className="flex gap-1 h-1">
                          {[1, 2, 3, 4].map((lvl) => (
                            <div
                              key={lvl}
                              className={`flex-1 rounded-full transition-all ${
                                pwdStrength.score >= lvl ? pwdStrength.color : "bg-white/15"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-[10px] text-right font-semibold opacity-80">
                          Strength: {pwdStrength.label}
                        </p>
                      </div>
                    )}
                  </div>

                  {isRegister && (
                    <div>
                      <label
                        className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                          isDayMode ? "text-slate-700" : "text-slate-300"
                        }`}
                      >
                        Account Role
                      </label>
                      <select
                        className={`w-full px-3.5 py-2.5 rounded-xl text-sm backdrop-blur-md border focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                          isDayMode
                            ? "bg-white/85 border-slate-300 text-slate-900"
                            : "bg-slate-900/70 border-white/20 text-white"
                        }`}
                        value={authForm.role}
                        onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
                      >
                        <option value="user">Customer (Browse & Book Tickets)</option>
                        <option value="admin">Event Organizer / Admin</option>
                      </select>
                    </div>
                  )}

                  <button
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white py-3 rounded-xl font-bold text-sm active:scale-[0.98] transition-all shadow-lg shadow-indigo-600/35 mt-1"
                  >
                    {loading ? "Authenticating..." : isRegister ? "Create Account →" : "Sign In to Dashboard →"}
                  </button>
                </form>

                {/* Glass Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className={`w-full border-t ${isDayMode ? "border-slate-300/70" : "border-white/15"}`} />
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase tracking-widest">
                    <span
                      className={`px-3 rounded-full backdrop-blur-md font-bold ${
                        isDayMode ? "bg-white/75 text-slate-500" : "bg-slate-900/50 text-slate-300"
                      }`}
                    >
                      Or continue with
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setGoogleModalOpen(true)}
                  className={`w-full py-2.5 px-4 rounded-xl font-semibold text-sm backdrop-blur-md border active:scale-[0.98] transition flex items-center justify-center gap-3 shadow-sm ${
                    isDayMode
                      ? "bg-white/85 hover:bg-white border-slate-300 text-slate-800"
                      : "bg-white/10 hover:bg-white/20 border-white/20 text-white"
                  }`}
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  Continue with Google
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Subtle Glass Footer */}
        <div className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap justify-between items-center text-[11px] text-white/55 gap-2">
          <span>Verified Digital Passes • Real-Time Seat Lock</span>
          <span>Move cursor to illuminate stage</span>
        </div>

        {/* Frosted Glass Google Account Chooser Modal */}
        {googleModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setGoogleModalOpen(false)}
          >
            <div
              className="bg-slate-900/80 backdrop-blur-2xl text-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-white/20"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  <span className="font-bold text-white text-base">Sign in with Google</span>
                </div>
                <button
                  type="button"
                  onClick={() => setGoogleModalOpen(false)}
                  className="text-white/60 hover:text-white font-bold"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-300 mb-4">
                Choose or enter your Google account to continue to <strong className="text-white">TicketBox</strong>
              </p>
              <form onSubmit={handleGoogleLogin} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">Google Display Name</label>
                  <input
                    className="w-full bg-white/10 border border-white/20 text-white px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                    value={googleForm.name}
                    onChange={(e) => setGoogleForm({ ...googleForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">Google Email</label>
                  <input
                    className="w-full bg-white/10 border border-white/20 text-white px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    type="email"
                    required
                    value={googleForm.email}
                    onChange={(e) => setGoogleForm({ ...googleForm, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">Account Role</label>
                  <select
                    className="w-full bg-slate-800 border border-white/20 text-white px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    value={googleForm.role}
                    onChange={(e) => setGoogleForm({ ...googleForm, role: e.target.value })}
                  >
                    <option value="user">Customer Account</option>
                    <option value="admin">Admin / Organizer Account</option>
                  </select>
                </div>
                <button
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-sm font-semibold transition mt-2 shadow-lg shadow-indigo-600/30"
                >
                  {loading ? "Signing in..." : `Continue as ${googleForm.name || "Google User"}`}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  const activeBookingsCount = bookings.filter((b) => b.status === "confirmed").length;
  const activeCatMedia = categoryMedia[mediaCategoryTab] || categoryMedia.concert;

  // --- MAIN APPLICATION SHELL ---
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center gap-4">
          <div className="flex items-center gap-8">
            <button onClick={() => setView("events")} className="flex items-center gap-2 text-left">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-sm">
                T
              </div>
              <span className="font-black text-xl tracking-tight text-slate-900">
                Ticket<span className="text-indigo-600">Box</span>
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-1">
              <button
                onClick={() => setView("events")}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                  view === "events" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Explore Events
              </button>
              <button
                onClick={() => setView("bookings")}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${
                  view === "bookings" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                My Bookings
                {activeBookingsCount > 0 && (
                  <span className="bg-indigo-600 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                    {activeBookingsCount}
                  </span>
                )}
              </button>
              {role === "admin" && (
                <button
                  onClick={() => setView("admin")}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                    view === "admin" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Admin Studio
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200/70">
              <div className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center uppercase">
                {userName?.[0] || "U"}
              </div>
              <span className="text-xs font-semibold text-slate-700">{userName}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-indigo-700 border border-indigo-100">
                {role}
              </span>
            </div>
            <button
              onClick={logout}
              className="text-xs font-semibold text-slate-600 hover:text-red-600 px-3 py-2 rounded-lg hover:bg-red-50 transition"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Mobile Nav Bar */}
        <div className="flex md:hidden border-t border-slate-100 px-4 py-2 gap-2 bg-white">
          <button
            onClick={() => setView("events")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${view === "events" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}
          >
            Events
          </button>
          <button
            onClick={() => setView("bookings")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${view === "bookings" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}
          >
            Bookings ({activeBookingsCount})
          </button>
          {role === "admin" && (
            <button
              onClick={() => setView("admin")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${view === "admin" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}
            >
              Admin
            </button>
          )}
        </div>
      </header>

      {/* Floating Toast Notifications */}
      {(error || msg) && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full px-4">
          {error && (
            <div className="bg-slate-900 text-white border-l-4 border-red-500 p-4 rounded-xl shadow-2xl text-sm flex justify-between items-center">
              <span>{error}</span>
              <button onClick={() => setError("")} className="text-slate-400 hover:text-white ml-3 font-bold">✕</button>
            </div>
          )}
          {msg && (
            <div className="bg-slate-900 text-white border-l-4 border-emerald-400 p-4 rounded-xl shadow-2xl text-sm flex justify-between items-center">
              <span>{msg}</span>
              <button onClick={() => setMsg("")} className="text-slate-400 hover:text-white ml-3 font-bold">✕</button>
            </div>
          )}
        </div>
      )}

      {/* Event Details & Lineup Modal */}
      {selectedEvent && (() => {
        const media = getEventMedia(selectedEvent);
        const isPast = new Date(selectedEvent.date_time) <= new Date();
        const isSoldOut = selectedEvent.seats_available === 0;
        const disabled = isPast || isSoldOut;

        return (
          <div
            className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedEvent(null)}
          >
            <div
              className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative h-56 bg-slate-900">
                <img src={media.image} alt={selectedEvent.name} className="w-full h-full object-cover opacity-90" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/50 text-white hover:bg-black/80 flex items-center justify-center font-bold transition"
                >
                  ✕
                </button>
                <div className="absolute bottom-4 left-6 right-6 text-white">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${media.badge}`}>
                      {selectedEvent.category}
                    </span>
                    <span className="text-xs font-mono bg-white/15 backdrop-blur-sm px-2.5 py-0.5 rounded">
                      {selectedEvent.event_code}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{selectedEvent.name}</h2>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-sm">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-slate-400 block">Venue & Location</span>
                    <strong className="text-slate-800">📍 {selectedEvent.venue}</strong>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase text-slate-400 block">Date & Kickoff</span>
                    <strong className="text-slate-800">🗓️ {new Date(selectedEvent.date_time).toLocaleString()}</strong>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                    Featured Lineup & Performers
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {media.headliners.map((artist, i) => (
                      <div key={i} className="bg-indigo-50/70 border border-indigo-100 px-3.5 py-2.5 rounded-xl flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </div>
                        <span className="text-xs font-bold text-slate-800 leading-snug">{artist}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Event Info & Perks
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600">
                    {media.highlights.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <span className="text-emerald-600 font-bold">✓</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-xs text-slate-400 block">Price per pass</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black text-slate-900">${selectedEvent.ticket_price}</span>
                      <span className="text-xs font-semibold text-emerald-600">
                        ({selectedEvent.seats_available} seats left)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <input
                      type="number"
                      min="1"
                      max={selectedEvent.seats_available}
                      disabled={disabled}
                      value={ticketCounts[selectedEvent.id] || 1}
                      onChange={(e) => setTicketCounts({ ...ticketCounts, [selectedEvent.id]: e.target.value })}
                      className="border border-slate-300 rounded-xl py-2.5 w-20 text-center text-sm font-bold disabled:bg-slate-100"
                    />
                    <button
                      disabled={disabled}
                      onClick={() => handleBook(selectedEvent.id)}
                      className={`px-6 py-2.5 rounded-xl font-semibold text-sm text-white transition ${
                        disabled
                          ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                          : "bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
                      }`}
                    >
                      {isPast ? "Event Started" : isSoldOut ? "Sold Out" : "Confirm Reservation"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ================= EVENTS DISCOVERY VIEW ================= */}
        {view === "events" && (
          <>
            <div
              className="relative rounded-2xl overflow-hidden p-6 sm:p-10 text-white mb-8 shadow-lg bg-cover bg-center"
              style={{
                backgroundImage:
                  "url(https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=80)",
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-indigo-950/80 to-indigo-900/50" />
              <div className="relative z-10 max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-300">Live & Upcoming</span>
                <h1 className="text-2xl sm:text-4xl font-extrabold mt-1 tracking-tight">
                  Book your next unforgettable experience
                </h1>
                <p className="text-sm text-slate-200 mt-2">
                  Click any event card to view featured performers, stage details, and reserve verified seats in seconds.
                </p>
              </div>
            </div>

            <form onSubmit={handleSearch} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 mb-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-4">
                  <input
                    className="w-full border border-slate-300 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    placeholder="Search events by name..."
                    value={filters.name}
                    onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  />
                </div>
                <div className="md:col-span-3">
                  <input
                    className="w-full border border-slate-300 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    placeholder="City or venue..."
                    value={filters.venue}
                    onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <select
                    className="w-full border border-slate-300 px-3.5 py-2.5 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    value={filters.category}
                    onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  >
                    <option value="">All Categories</option>
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
                <div className="md:col-span-3 flex gap-2">
                  <button className="flex-1 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition shadow-sm">
                    Search
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                    className="px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
                  >
                    {showAdvancedFilters ? "Less" : "Filters"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilters({ name: "", venue: "", category: "", start_date: "", end_date: "", min_price: "", max_price: "" });
                      fetchEvents();
                    }}
                    className="px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {showAdvancedFilters && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">Min Price ($)</label>
                    <input
                      className="w-full border border-slate-300 px-3 py-2 rounded-xl text-sm"
                      type="number"
                      placeholder="0"
                      value={filters.min_price}
                      onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">Max Price ($)</label>
                    <input
                      className="w-full border border-slate-300 px-3 py-2 rounded-xl text-sm"
                      type="number"
                      placeholder="500"
                      value={filters.max_price}
                      onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">From Date</label>
                    <input
                      className="w-full border border-slate-300 px-3 py-2 rounded-xl text-sm"
                      type="datetime-local"
                      value={filters.start_date}
                      onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">To Date</label>
                    <input
                      className="w-full border border-slate-300 px-3 py-2 rounded-xl text-sm"
                      type="datetime-local"
                      value={filters.end_date}
                      onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </form>

            {events.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/80">
                <p className="text-lg font-bold text-slate-800">No upcoming events match your search</p>
                <p className="text-sm text-slate-500 mt-1">Try resetting your filters or check back soon for new listings.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((ev) => {
                  const isPast = new Date(ev.date_time) <= new Date();
                  const isSoldOut = ev.seats_available === 0;
                  const disabled = isPast || isSoldOut;
                  const media = getEventMedia(ev);

                  return (
                    <div
                      key={ev.id}
                      className="group bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all duration-200"
                    >
                      <div>
                        <div
                          onClick={() => setSelectedEvent(ev)}
                          className="relative h-44 bg-slate-900 overflow-hidden cursor-pointer"
                        >
                          <img
                            src={media.image}
                            alt={ev.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />

                          <div className="absolute top-3 left-3 right-3 flex justify-between items-center">
                            <span className="text-[11px] font-mono bg-black/55 backdrop-blur-sm text-white px-2.5 py-0.5 rounded-md">
                              {ev.event_code}
                            </span>
                            <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${media.badge}`}>
                              {ev.category}
                            </span>
                          </div>

                          <div className="absolute bottom-3 left-4 right-4 flex justify-between items-end text-white">
                            <p className="text-xs font-medium text-slate-200">
                              {new Date(ev.date_time).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}{" "}
                              •{" "}
                              {new Date(ev.date_time).toLocaleTimeString(undefined, {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                            <span className="text-[11px] font-semibold bg-white/20 backdrop-blur-sm px-2.5 py-1 rounded-lg group-hover:bg-indigo-600 transition">
                              Lineup & Info →
                            </span>
                          </div>
                        </div>

                        <div className="p-5">
                          <h2
                            onClick={() => setSelectedEvent(ev)}
                            className="text-lg font-bold text-slate-900 line-clamp-1 cursor-pointer hover:text-indigo-600 transition"
                          >
                            {ev.name}
                          </h2>
                          <p className="text-sm text-slate-500 mt-1">📍 {ev.venue}</p>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            <span className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
                              🎤 {media.headliners[0]}
                            </span>
                            {media.headliners.length > 1 && (
                              <span className="text-[11px] font-medium bg-slate-100 text-slate-500 px-2 py-1 rounded-md">
                                +{media.headliners.length - 1} more
                              </span>
                            )}
                          </div>

                          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-end">
                            <div>
                              <span className="text-[11px] uppercase font-semibold text-slate-400 block">Ticket Price</span>
                              <span className="text-2xl font-black text-slate-900">${ev.ticket_price}</span>
                            </div>
                            <span
                              className={`text-xs font-bold px-3 py-1 rounded-full ${
                                isSoldOut
                                  ? "bg-red-100 text-red-700"
                                  : ev.seats_available <= 10
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {isSoldOut ? "Sold Out" : `${ev.seats_available} seats left`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 pb-5 flex gap-2.5">
                        <input
                          type="number"
                          min="1"
                          max={ev.seats_available}
                          disabled={disabled}
                          value={ticketCounts[ev.id] || 1}
                          onChange={(e) => setTicketCounts({ ...ticketCounts, [ev.id]: e.target.value })}
                          className="border border-slate-300 rounded-xl py-2.5 w-20 text-center text-sm font-semibold disabled:bg-slate-100 disabled:text-slate-400"
                        />
                        <button
                          disabled={disabled}
                          onClick={() => handleBook(ev.id)}
                          className={`flex-1 py-2.5 rounded-xl font-semibold text-sm text-white transition ${
                            disabled
                              ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                              : "bg-indigo-600 hover:bg-indigo-700 shadow-sm shadow-indigo-600/20"
                          }`}
                        >
                          {isPast ? "Event Started" : isSoldOut ? "Sold Out" : "Reserve Seats"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ================= MY BOOKINGS VIEW ================= */}
        {view === "bookings" && (
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">My Digital Passes</h1>
                <p className="text-sm text-slate-500 mt-0.5">View your confirmed reservations or cancel prior to event start.</p>
              </div>
            </div>

            {bookings.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/80">
                <p className="text-lg font-bold text-slate-800">No tickets booked yet</p>
                <p className="text-sm text-slate-500 mt-1 mb-5">Explore upcoming concerts, conferences, and shows to reserve your spot.</p>
                <button
                  onClick={() => setView("events")}
                  className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition"
                >
                  Browse Events
                </button>
              </div>
            ) : (
              bookings.map((b) => {
                const canCancel = b.status === "confirmed" && b.event && new Date(b.event.date_time) > new Date();
                const media = getEventMedia(b.event);
                return (
                  <div
                    key={b.id}
                    className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col sm:flex-row justify-between"
                  >
                    <div className="sm:w-44 h-36 sm:h-auto bg-slate-900 shrink-0">
                      <img src={media.image} alt={b.event?.name} className="w-full h-full object-cover" />
                    </div>

                    <div className="p-6 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5 mb-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                            b.status === "confirmed"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {b.status}
                        </span>
                        <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          {b.event?.event_code}
                        </span>
                        <span className="text-xs text-slate-400">
                          Booked {new Date(b.booked_at).toLocaleDateString()}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-xl text-slate-900">{b.event?.name}</h3>
                      <p className="text-sm text-slate-600 mt-1">
                        📍 {b.event?.venue} • 🗓️ {b.event && new Date(b.event.date_time).toLocaleString()}
                      </p>

                      <div className="mt-4 pt-4 border-t border-dashed border-slate-200 flex flex-wrap gap-6 text-sm">
                        <div>
                          <span className="text-xs text-slate-400 block">Quantity</span>
                          <strong className="text-slate-900">{b.tickets} Ticket{b.tickets > 1 ? "s" : ""}</strong>
                        </div>
                        <div>
                          <span className="text-xs text-slate-400 block">Total Paid</span>
                          <strong className="text-slate-900">${b.total_price}</strong>
                        </div>
                        <div>
                          <span className="text-xs text-slate-400 block">Pass ID</span>
                          <strong className="font-mono text-slate-700">#TB-{String(b.id).padStart(4, "0")}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 sm:w-44 p-6 border-t sm:border-t-0 sm:border-l border-dashed border-slate-200 flex flex-col justify-center items-center gap-3">
                      {canCancel ? (
                        <button
                          onClick={() => handleCancel(b.id)}
                          className="w-full bg-white border border-red-200 text-red-600 px-4 py-2.5 rounded-xl hover:bg-red-600 hover:text-white text-xs font-bold transition"
                        >
                          Cancel Booking
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-slate-400 text-center">
                          {b.status === "cancelled" ? "Seats Released" : "Event Started"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ================= ADMIN STUDIO VIEW ================= */}
        {view === "admin" && role === "admin" && (
          <div className="space-y-8">
            <div className="flex flex-wrap justify-between items-end gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">Admin Studio</h1>
                <p className="text-sm text-slate-500 mt-0.5">
                  Manage events, seat inventory, login background videos/photos, and event cover artwork/lineups.
                </p>
              </div>
              <div className="flex gap-4 bg-white px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
                <div>
                  <span className="text-slate-400 text-xs block">Active Events</span>
                  <strong className="text-slate-900">{events.length}</strong>
                </div>
                <div className="border-l border-slate-200 pl-4">
                  <span className="text-slate-400 text-xs block">Available Seats</span>
                  <strong className="text-emerald-600">
                    {events.reduce((acc, e) => acc + e.seats_available, 0)}
                  </strong>
                </div>
              </div>
            </div>

            {/* 1. CREATE / EDIT EVENT + EVENT PHOTO & LINEUP */}
            <form onSubmit={handleSaveEvent} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Event, Cover Photo & Lineup" : "Create New Event"}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setEventForm({
                        event_code: "",
                        name: "",
                        venue: "",
                        category: "concert",
                        date_time: "",
                        ticket_price: 50,
                        seats_available: 100,
                        custom_image: "",
                        custom_headliners: "",
                        custom_highlights: "",
                      });
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline"
                  >
                    Cancel Editing
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Unique Event Code</label>
                  <input
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                    placeholder="e.g. EVT-01"
                    required
                    value={eventForm.event_code}
                    onChange={(e) => setEventForm({ ...eventForm, event_code: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Event Title</label>
                  <input
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                    placeholder="e.g. Summer Jazz Festival"
                    required
                    value={eventForm.name}
                    onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Venue Location</label>
                  <input
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                    placeholder="e.g. Grand Arena"
                    required
                    value={eventForm.venue}
                    onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm bg-white"
                    value={eventForm.category}
                    onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Date & Start Time</label>
                  <input
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                    type="datetime-local"
                    required
                    value={eventForm.date_time}
                    onChange={(e) => setEventForm({ ...eventForm, date_time: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Price ($)</label>
                    <input
                      className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                      type="number"
                      step="0.01"
                      required
                      value={eventForm.ticket_price}
                      onChange={(e) => setEventForm({ ...eventForm, ticket_price: parseFloat(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Total Seats</label>
                    <input
                      className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                      type="number"
                      required
                      value={eventForm.seats_available}
                      onChange={(e) => setEventForm({ ...eventForm, seats_available: parseInt(e.target.value, 10) })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Custom Cover Photo URL (Optional)</label>
                  <input
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                    placeholder="https://images.unsplash.com/..."
                    value={eventForm.custom_image}
                    onChange={(e) => setEventForm({ ...eventForm, custom_image: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Singers / Speakers (Comma-separated)</label>
                  <input
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                    placeholder="e.g. Arijit Singh, DJ Snake, Guest Band"
                    value={eventForm.custom_headliners}
                    onChange={(e) => setEventForm({ ...eventForm, custom_headliners: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Event Perks / Highlights (Comma-separated)</label>
                  <input
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm"
                    placeholder="e.g. VIP Lounge, Free Parking, 360° Sound"
                    value={eventForm.custom_highlights}
                    onChange={(e) => setEventForm({ ...eventForm, custom_highlights: e.target.value })}
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <button className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm hover:bg-indigo-700 transition shadow-sm">
                  {editingId ? "Save Event & Media" : "Publish Event"}
                </button>
              </div>
            </form>

            {/* 2. EVENT INVENTORY & CONTROLS */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">Event Inventory & Cover Artwork</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {events.map((ev) => {
                  const media = getEventMedia(ev);
                  const ov = eventOverrides[ev.event_code] || {};
                  return (
                    <div key={ev.id} className="p-5 flex flex-wrap justify-between items-center gap-4 hover:bg-slate-50/70 transition">
                      <div className="flex items-center gap-3.5">
                        <img src={media.image} alt={ev.name} className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{ev.event_code}</span>
                            <strong className="text-slate-900">{ev.name}</strong>
                            <span className="text-xs text-slate-500">• {ev.venue}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                            <span>${ev.ticket_price} / ticket</span>
                            <span>•</span>
                            <span className={`font-bold ${ev.seats_available === 0 ? "text-red-600" : "text-emerald-600"}`}>
                              {ev.seats_available} seats remaining
                            </span>
                            <span>•</span>
                            <span className="text-indigo-600 font-medium">🎤 {media.headliners[0]}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 items-center">
                        <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
                          <input
                            type="number"
                            min="1"
                            placeholder="+10"
                            className="px-2.5 py-1.5 w-16 text-xs focus:outline-none"
                            value={seatAdd[ev.id] || ""}
                            onChange={(e) => setSeatAdd({ ...seatAdd, [ev.id]: e.target.value })}
                          />
                          <button
                            onClick={() => handleAddSeats(ev.id)}
                            className="bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-700 transition"
                          >
                            + Add Seats
                          </button>
                        </div>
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
                              custom_image: ov.image || "",
                              custom_headliners: (ov.headliners || []).join(", "),
                              custom_highlights: (ov.highlights || []).join(", "),
                            });
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-amber-100 transition"
                        >
                          Edit Event & Photo
                        </button>
                        <button
                          onClick={() => handleDeleteEvent(ev.id)}
                          className="bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-red-100 transition"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. LOGIN PAGE VIDEO/PHOTO SLIDESHOW & CATEGORY DEFAULTS MEDIA MANAGER */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Login Page Video & Photo Slideshow</h3>
                    <p className="text-xs text-slate-500">Manage the 4–5 sec auto-looping video clips and photos on the Sign-In screen.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHeroSlides(DEFAULT_HERO_SLIDES);
                      setMsg("Login slideshow reset to defaults.");
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-indigo-600 underline"
                  >
                    Reset Defaults
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {heroSlides.map((slide, idx) => {
                    const isVideo = isVideoMedia(slide);
                    return (
                      <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 h-28 bg-slate-900">
                        {isVideo ? (
                          <video
                            src={slide.url}
                            poster={slide.poster}
                            muted
                            loop
                            autoPlay
                            playsInline
                            className="w-full h-full object-cover opacity-85"
                          />
                        ) : (
                          <img src={slide.url} alt={slide.title} className="w-full h-full object-cover opacity-85" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 flex flex-col justify-between">
                          <div className="flex justify-between items-start gap-1">
                            <span className="text-[10px] font-bold bg-indigo-600 text-white px-2 py-0.5 rounded flex items-center gap-1">
                              {isVideo ? "🎬 VIDEO" : "🖼️ PHOTO"} • {slide.tag}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveHeroSlide(idx)}
                              className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center hover:bg-red-700 shrink-0"
                              title="Remove Slide"
                            >
                              ✕
                            </button>
                          </div>
                          <p className="text-[11px] font-semibold text-white line-clamp-1">{slide.title}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleAddHeroSlide} className="pt-3 border-t border-slate-100 space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Add New Login Video or Photo</p>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      className="border border-slate-300 px-2.5 py-2 rounded-xl text-xs bg-white font-semibold"
                      value={newSlide.type}
                      onChange={(e) => setNewSlide({ ...newSlide, type: e.target.value })}
                    >
                      <option value="video">🎬 Video (.mp4)</option>
                      <option value="image">🖼️ Photo (.jpg/.png)</option>
                    </select>
                    <input
                      className="col-span-2 border border-slate-300 px-3 py-2 rounded-xl text-xs"
                      placeholder={newSlide.type === "video" ? "Direct MP4 Video URL (https://...mp4)" : "Image URL (https://...)"}
                      required
                      value={newSlide.url}
                      onChange={(e) => setNewSlide({ ...newSlide, url: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className="w-full border border-slate-300 px-3 py-2 rounded-xl text-xs"
                      placeholder="Tag (e.g. Live Concert)"
                      value={newSlide.tag}
                      onChange={(e) => setNewSlide({ ...newSlide, tag: e.target.value })}
                    />
                    <input
                      className="w-full border border-slate-300 px-3 py-2 rounded-xl text-xs"
                      placeholder="Headline Title"
                      value={newSlide.title}
                      onChange={(e) => setNewSlide({ ...newSlide, title: e.target.value })}
                    />
                  </div>
                  <button className="w-full bg-slate-900 text-white py-2 rounded-xl text-xs font-semibold hover:bg-slate-800 transition">
                    + Add {newSlide.type === "video" ? "Video Clip" : "Photo"} to Login Slideshow
                  </button>
                </form>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Default Category Photos & Lineups</h3>
                    <p className="text-xs text-slate-500">Fallback cover photo & performers used when an event has no custom photo.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryMedia(DEFAULT_CATEGORY_MEDIA);
                      setMsg("Category media reset to defaults.");
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-indigo-600 underline"
                  >
                    Reset Defaults
                  </button>
                </div>

                <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {["concert", "conference", "sports", "theatre"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setMediaCategoryTab(cat)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                        mediaCategoryTab === cat ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="h-28 rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                    <img src={activeCatMedia.image} alt={mediaCategoryTab} className="w-full h-full object-cover" />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Default Cover Photo URL ({mediaCategoryTab})
                    </label>
                    <input
                      className="w-full border border-slate-300 px-3 py-2 rounded-xl text-xs"
                      value={activeCatMedia.image}
                      onChange={(e) =>
                        setCategoryMedia({
                          ...categoryMedia,
                          [mediaCategoryTab]: { ...activeCatMedia, image: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Default Performers / Speakers (Comma-separated)
                    </label>
                    <input
                      className="w-full border border-slate-300 px-3 py-2 rounded-xl text-xs"
                      value={activeCatMedia.headliners.join(", ")}
                      onChange={(e) =>
                        setCategoryMedia({
                          ...categoryMedia,
                          [mediaCategoryTab]: {
                            ...activeCatMedia,
                            headliners: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                          },
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}