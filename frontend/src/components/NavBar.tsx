import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROLE_LABELS: Record<string, string> = {
  developer: "Developer",
  secretary: "Secretary",
  treasurer: "Treasurer",
  deputy_president: "Deputy President",
  chairlady: "Chairlady",
  deputy_chairlady: "Deputy Chairlady",
  vice_chairman: "Vice Chairman",
  sports_culture: "Sports & Culture",
  information: "Information",
  member: "Member",
};

export default function NavBar() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <nav className="sidebar">
      <span className="brand">TEYA Connect</span>
      <div className="sidebar-links">
        <NavLink to="/home">Home</NavLink>
        <NavLink to="/members">Members</NavLink>
        <NavLink to="/committees">Committees</NavLink>
        <NavLink to="/events">Events</NavLink>
        <NavLink to="/documents">Documents</NavLink>
        <NavLink to="/finance">Finance</NavLink>
        <NavLink to="/elections">Elections</NavLink>
        <NavLink to="/announcements">Announcements</NavLink>
        <NavLink to="/gallery">Gallery</NavLink>
        <NavLink to="/meetings">Meetings</NavLink>
        <NavLink to="/subscription">Subscription</NavLink>
        {user.role !== "member" && <NavLink to="/team">Team</NavLink>}
      </div>
      <div className="sidebar-footer">
        <span className="whoami">
          {user.full_name} · {user.title || ROLE_LABELS[user.role] || user.role}
        </span>
        <button className="link-button" onClick={logout}>
          Log out
        </button>
      </div>
    </nav>
  );
}
