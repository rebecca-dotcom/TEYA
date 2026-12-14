import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";

interface SubStatus {
  status: string;
  current_period_end?: string | null;
}

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  inactive: "Not subscribed",
  pending: "Payment pending",
  past_due: "Payment overdue",
  canceled: "Canceled",
};

const STATUS_COLOR: Record<string, string> = {
  active: "#22c55e",
  inactive: "#94a3b8",
  pending: "#f59e0b",
  past_due: "#ef4444",
  canceled: "#94a3b8",
};

export default function Subscription() {
  const [sub, setSub] = useState<SubStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState("");
  const [searchParams] = useSearchParams();

  const success = searchParams.get("success") === "1";
  const canceled = searchParams.get("canceled") === "1";

  useEffect(() => {
    api.get<SubStatus>("/subscription/status")
      .then(r => setSub(r.data))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubscribe() {
    setError("");
    setRedirecting(true);
    try {
      const { data } = await api.post<{ checkout_url: string }>("/subscription/checkout");
      window.location.href = data.checkout_url;
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not start checkout. Try again.");
      setRedirecting(false);
    }
  }

  const status = sub?.status || "inactive";
  const isActive = status === "active";

  return (
    <div className="page">
      <h2>Monthly Membership</h2>
      <p style={{ color: "var(--color-text-muted, #666)", marginBottom: "1.5rem" }}>
        TEYA membership costs <strong>€10 per month</strong>. This fee funds association activities and events.
      </p>

      {success && (
        <div style={{ background: "#dcfce7", border: "1px solid #86efac", borderRadius: "8px", padding: "0.75rem 1rem", marginBottom: "1rem" }}>
          Payment successful! Your membership is now active.
        </div>
      )}
      {canceled && (
        <div style={{ background: "#fef9c3", border: "1px solid #fde047", borderRadius: "8px", padding: "0.75rem 1rem", marginBottom: "1rem" }}>
          Payment was canceled. You can try again whenever you're ready.
        </div>
      )}

      {loading ? (
        <p>Loading…</p>
      ) : (
        <div style={{ border: "1px solid var(--color-border, #ddd)", borderRadius: "10px", padding: "1.5rem", maxWidth: "400px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
            <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: STATUS_COLOR[status] || "#94a3b8", display: "inline-block" }} />
            <strong>{STATUS_LABEL[status] || status}</strong>
          </div>

          {isActive && sub?.current_period_end && (
            <p style={{ fontSize: "0.9rem", color: "var(--color-text-muted, #666)", marginBottom: "1rem" }}>
              Next payment: {new Date(sub.current_period_end).toLocaleDateString(undefined, { dateStyle: "long" })}
            </p>
          )}

          {!isActive && (
            <>
              <p style={{ fontSize: "0.9rem", marginBottom: "1rem" }}>
                Subscribe to become a full TEYA member and support association activities.
              </p>
              {error && <div className="error">{error}</div>}
              <button onClick={handleSubscribe} disabled={redirecting}>
                {redirecting ? "Opening payment page…" : "Subscribe — €10/month"}
              </button>
            </>
          )}

          {isActive && (
            <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted, #666)" }}>
              Your subscription renews automatically. To cancel, contact the secretary.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
