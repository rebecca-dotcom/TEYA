import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { api, type AttendanceOut } from "../api";

export default function CheckIn() {
  const { eventId } = useParams();
  const [attendance, setAttendance] = useState<AttendanceOut[]>([]);
  const [manualCode, setManualCode] = useState("");
  const [message, setMessage] = useState<{ text: string; kind: "ok" | "error" } | null>(null);
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  async function loadAttendance() {
    const { data } = await api.get<AttendanceOut[]>(`/events/${eventId}/attendance`);
    setAttendance(data);
  }

  useEffect(() => {
    loadAttendance();
  }, [eventId]);

  async function submitCode(publicId: string) {
    try {
      const { data } = await api.post<AttendanceOut>(`/events/${eventId}/check-in`, {
        public_id: publicId,
      });
      setMessage({ text: `Checked in: ${data.member.full_name}`, kind: "ok" });
      await loadAttendance();
    } catch (err: any) {
      setMessage({ text: err?.response?.data?.detail || "Check-in failed", kind: "error" });
    }
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualCode.trim()) return;
    await submitCode(manualCode.trim());
    setManualCode("");
  }

  async function startScanner() {
    setScanning(true);
    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;
    try {
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 250 },
        async (decodedText) => {
          await submitCode(decodedText);
        },
        undefined
      );
    } catch {
      setMessage({ text: "Could not access camera. Use manual entry instead.", kind: "error" });
      setScanning(false);
    }
  }

  async function stopScanner() {
    if (scannerRef.current) {
      await scannerRef.current.stop().catch(() => {});
      try {
        scannerRef.current.clear();
      } catch {
        // ignore
      }
      scannerRef.current = null;
    }
    setScanning(false);
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="page">
      <Link to="/events">← Back to events</Link>
      <h2>Event Check-in</h2>

      {message && <div className={message.kind === "ok" ? "success" : "error"}>{message.text}</div>}

      <div className="card">
        <h3>Scan QR code</h3>
        {!scanning ? (
          <button onClick={startScanner}>Start camera scanner</button>
        ) : (
          <button onClick={stopScanner}>Stop scanner</button>
        )}
        <div id="qr-reader" style={{ width: "300px", marginTop: "1rem" }} />
      </div>

      <div className="card">
        <h3>Or enter code manually</h3>
        <form className="inline-form" onSubmit={handleManualSubmit}>
          <input
            placeholder="Member public ID"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <button type="submit">Check in</button>
        </form>
      </div>

      <h3>Checked in ({attendance.length})</h3>
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Committee</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {attendance.map((a) => (
            <tr key={a.id}>
              <td>{a.member.full_name}</td>
              <td>{a.member.committee || "—"}</td>
              <td>{new Date(a.checked_in_at).toLocaleTimeString()}</td>
            </tr>
          ))}
          {attendance.length === 0 && (
            <tr>
              <td colSpan={3} className="empty">
                No check-ins yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
