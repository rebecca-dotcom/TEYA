import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type EventOut, type DashboardSummary, type MeetingOut, type AnnouncementOut } from "../api";
import teyaLogo from "../assets/teya-logo.webp";

function CalendarIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
}
function LocationIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
}
function UsersIcon() {
  return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
}
function EventStatIcon() {
  return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
}
function GalleryIcon() {
  return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;
}
function CommunityIcon() {
  return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
}
function MegaphoneIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>;
}
function VideoIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${Math.floor(days / 7) > 1 ? "s" : ""} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export default function Home() {
  const [view, setView] = useState<"hero" | "about" | "events" | "community">("hero");
  const [events, setEvents] = useState<EventOut[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [meetings, setMeetings] = useState<MeetingOut[]>([]);

  useEffect(() => {
    api.get<EventOut[]>("/events").then(r => {
      const upcoming = r.data
        .filter(e => new Date(e.starts_at) >= new Date())
        .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
        .slice(0, 3);
      setEvents(upcoming);
    }).catch(() => {});

    api.get<DashboardSummary>("/dashboard/summary").then(r => setSummary(r.data)).catch(() => {});

    api.get<MeetingOut[]>("/meetings").then(r => {
      const recent = r.data
        .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime())
        .slice(0, 3);
      setMeetings(recent);
    }).catch(() => {});
  }, []);

  function toggle(section: "about" | "events" | "community") {
    setView(v => v === section ? "hero" : section);
  }

  const recentAnnouncements: AnnouncementOut[] = summary?.recent_announcements ?? [];

  return (
    <div className="home-page">

      {/* ── Hero ── */}
      <section className="home-hero">
        <div className="home-hero-rays" />
        <div className="home-hero-content">
          <img src={teyaLogo} alt="TEYA Logo" className="home-logo" />
          <h1 className="home-hero-title">Twic East Youth Association<br/>in Europe</h1>
          <p className="home-hero-tagline">One Family, One Purpose</p>
          <div className="home-hero-actions">
            <button className={`home-btn-primary${view === "about" ? " active" : ""}`} onClick={() => toggle("about")}>
              {view === "about" ? "✕ Close" : "About TEYA"}
            </button>
            <button className={`home-btn-secondary${view === "events" ? " active" : ""}`} onClick={() => toggle("events")}>
              {view === "events" ? "✕ Close" : "Upcoming Events"}
            </button>
            <button className={`home-btn-secondary${view === "community" ? " active" : ""}`} onClick={() => toggle("community")}>
              {view === "community" ? "✕ Close" : "Our Community"}
            </button>
          </div>
        </div>
        <div className="home-hero-wave">
          <svg viewBox="0 0 1440 80" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="#f4f6f9"/>
          </svg>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section className="home-stats">
        <div className="home-stat">
          <UsersIcon />
          <div>
            <div className="home-stat-value">{summary?.member_count ?? "—"}</div>
            <div className="home-stat-label">Members</div>
          </div>
        </div>
        <div className="home-stat">
          <EventStatIcon />
          <div>
            <div className="home-stat-value">{summary?.upcoming_events ?? "—"}</div>
            <div className="home-stat-label">Upcoming Events</div>
          </div>
        </div>
        <div className="home-stat" style={{ cursor: "pointer" }} onClick={() => window.location.href = "/gallery"}>
          <GalleryIcon />
          <div>
            <div className="home-stat-value">Gallery</div>
            <div className="home-stat-label">Photos &amp; Memories</div>
          </div>
        </div>
        <div className="home-stat" style={{ cursor: "pointer" }} onClick={() => toggle("community")}>
          <CommunityIcon />
          <div>
            <div className="home-stat-value">Community</div>
            <div className="home-stat-label">Recent Activities</div>
          </div>
        </div>
      </section>

      {/* ── About (toggle) ── */}
      {view === "about" && (
        <section className="home-about">
          <div className="home-about-inner">
            <div className="home-about-logo">
              <img src={teyaLogo} alt="TEYA" />
            </div>
            <div className="home-about-text">
              <div className="home-section-tag">Who We Are</div>
              <h2>Twic East Youth Association in Europe</h2>
              <p>
                TEYA is a platform built to connect the youth of Twic East living across Europe. Wherever
                we are, we remain one people with shared roots, shared values, and a shared future.
              </p>
              <p>
                Through meetings, events, elections, and community support, TEYA brings our members
                together, keeps our culture alive, and empowers the next generation to lead with purpose.
              </p>
              <Link to="/members" className="home-btn-primary" style={{ display: "inline-block", marginTop: "1.25rem" }}>
                Meet Our Members
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Upcoming Events (toggle) ── */}
      {view === "events" && (
        <section className="home-events">
          <div className="home-events-inner">
            <div className="home-section-tag" style={{ textAlign: "center" }}>What's Coming</div>
            <h2 style={{ textAlign: "center", marginBottom: "2rem" }}>Upcoming Events</h2>
            {events.length === 0 ? (
              <p style={{ textAlign: "center", color: "var(--muted)" }}>No upcoming events scheduled yet.</p>
            ) : (
              <div className="home-events-grid">
                {events.map(ev => (
                  <div key={ev.id} className="home-event-card">
                    <div className="home-event-date-badge">
                      <span className="home-event-month">
                        {new Date(ev.starts_at).toLocaleDateString("en-GB", { month: "short" }).toUpperCase()}
                      </span>
                      <span className="home-event-day">{new Date(ev.starts_at).getDate()}</span>
                    </div>
                    <div className="home-event-info">
                      <div className="home-event-icon"><CalendarIcon /></div>
                      <h3 className="home-event-title">{ev.title}</h3>
                      <p className="home-event-time">{formatDate(ev.starts_at)} · {formatTime(ev.starts_at)}</p>
                      {ev.location && <p className="home-event-location"><LocationIcon /> {ev.location}</p>}
                      {ev.description && <p className="home-event-desc">{ev.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ textAlign: "center", marginTop: "2rem" }}>
              <Link to="/events" className="home-btn-secondary">View All Events</Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Our Community (toggle) ── */}
      {view === "community" && (
        <section className="home-community">
          <div className="home-community-inner">
            <div className="home-section-tag" style={{ textAlign: "center" }}>Our Community</div>
            <h2 style={{ textAlign: "center", marginBottom: "2rem" }}>Recent Activities</h2>

            <div className="home-community-grid">

              {/* Announcements */}
              <div className="home-community-col">
                <div className="home-community-col-title">
                  <MegaphoneIcon /> Announcements
                </div>
                {recentAnnouncements.length === 0 ? (
                  <p className="home-community-empty">No announcements yet.</p>
                ) : (
                  recentAnnouncements.map(a => (
                    <div key={a.id} className="home-activity-item">
                      <div className="home-activity-dot announcement" />
                      <div className="home-activity-body">
                        <div className="home-activity-title">{a.title}</div>
                        <div className="home-activity-meta">
                          {a.posted_by.full_name} · {timeAgo(a.created_at)}
                        </div>
                        <div className="home-activity-preview">{a.body}</div>
                      </div>
                    </div>
                  ))
                )}
                <Link to="/announcements" className="home-community-link">View all announcements →</Link>
              </div>

              {/* Meetings */}
              <div className="home-community-col">
                <div className="home-community-col-title">
                  <VideoIcon /> Meetings
                </div>
                {meetings.length === 0 ? (
                  <p className="home-community-empty">No meetings recorded yet.</p>
                ) : (
                  meetings.map(m => (
                    <div key={m.id} className="home-activity-item">
                      <div className="home-activity-dot meeting" />
                      <div className="home-activity-body">
                        <div className="home-activity-title">{m.title}</div>
                        <div className="home-activity-meta">
                          {formatDate(m.starts_at)} {m.location ? `· ${m.location}` : ""}
                        </div>
                        {m.description && <div className="home-activity-preview">{m.description}</div>}
                      </div>
                    </div>
                  ))
                )}
                <Link to="/meetings" className="home-community-link">View all meetings →</Link>
              </div>

            </div>
          </div>
        </section>
      )}

      <footer className="home-footer">
        <p>© {new Date().getFullYear()} Twic East Youth Association in Europe · TEYA Connect</p>
      </footer>

    </div>
  );
}
