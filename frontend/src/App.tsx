import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { api } from "./api";
import NavBar from "./components/NavBar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Members from "./pages/Members";
import MemberCard from "./pages/MemberCard";
import Committees from "./pages/Committees";
import Events from "./pages/Events";
import CheckIn from "./pages/CheckIn";
import Documents from "./pages/Documents";
import Finance from "./pages/Finance";
import Elections from "./pages/Elections";
import Announcements from "./pages/Announcements";
import Team from "./pages/Team";
import Pending from "./pages/Pending";
import Gallery from "./pages/Gallery";
import Meetings from "./pages/Meetings";
import Subscription from "./pages/Subscription";
import Leadership from "./pages/Leadership";
import "./index.css";

function WakeUpBackend() {
  useEffect(() => {
    const ping = () => api.get("/health").catch(() => {});
    ping();
    const interval = setInterval(ping, 4 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);
  return null;
}

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <WakeUpBackend />
      <div className="app-shell">
        <NavBar />
        <div className="app-content">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/pending" element={<Pending />} />
            <Route
              path="/home"
              element={
                <PrivateRoute>
                  <Home />
                </PrivateRoute>
              }
            />
            <Route
              path="/members"
              element={
                <PrivateRoute>
                  <Members />
                </PrivateRoute>
              }
            />
            <Route
              path="/members/:id/card"
              element={
                <PrivateRoute>
                  <MemberCard />
                </PrivateRoute>
              }
            />
            <Route
              path="/committees"
              element={
                <PrivateRoute>
                  <Committees />
                </PrivateRoute>
              }
            />
            <Route
              path="/events"
              element={
                <PrivateRoute>
                  <Events />
                </PrivateRoute>
              }
            />
            <Route
              path="/events/:eventId/check-in"
              element={
                <PrivateRoute>
                  <CheckIn />
                </PrivateRoute>
              }
            />
            <Route
              path="/documents"
              element={
                <PrivateRoute>
                  <Documents />
                </PrivateRoute>
              }
            />
            <Route
              path="/finance"
              element={
                <PrivateRoute>
                  <Finance />
                </PrivateRoute>
              }
            />
            <Route
              path="/elections"
              element={
                <PrivateRoute>
                  <Elections />
                </PrivateRoute>
              }
            />
            <Route
              path="/announcements"
              element={
                <PrivateRoute>
                  <Announcements />
                </PrivateRoute>
              }
            />
            <Route
              path="/gallery"
              element={
                <PrivateRoute>
                  <Gallery />
                </PrivateRoute>
              }
            />
            <Route
              path="/meetings"
              element={
                <PrivateRoute>
                  <Meetings />
                </PrivateRoute>
              }
            />
            <Route
              path="/subscription"
              element={
                <PrivateRoute>
                  <Subscription />
                </PrivateRoute>
              }
            />
            <Route
              path="/team"
              element={
                <PrivateRoute>
                  <Team />
                </PrivateRoute>
              }
            />
            <Route
              path="/leadership"
              element={
                <PrivateRoute>
                  <Leadership />
                </PrivateRoute>
              }
            />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
