import { useEffect, useState } from "react";
import { api, type TransactionOut, type TransactionType, type FinanceSummary } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Finance() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<TransactionOut[]>([]);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<TransactionType>("income");
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [occurredOn, setOccurredOn] = useState("");
  const [error, setError] = useState("");

  const canManage = user?.role === "developer" || user?.role === "treasurer";

  async function load() {
    const [txRes, sumRes] = await Promise.all([
      api.get<TransactionOut[]>("/finance/transactions"),
      api.get<FinanceSummary>("/finance/summary"),
    ]);
    setTransactions(txRes.data);
    setSummary(sumRes.data);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/finance/transactions", {
        type, category, amount: Number(amount),
        description: description || null,
        occurred_on: occurredOn || null,
      });
      setCategory(""); setAmount(""); setDescription(""); setOccurredOn("");
      setShowForm(false);
      await load();
    } catch { setError("Could not record transaction."); }
  }

  async function handleDelete(id: number) {
    await api.delete(`/finance/transactions/${id}`);
    await load();
  }

  const maxVal = summary ? Math.max(summary.total_income, summary.total_expense, 1) : 1;
  const incomeWidth  = summary ? Math.round((summary.total_income  / maxVal) * 100) : 0;
  const expenseWidth = summary ? Math.round((summary.total_expense / maxVal) * 100) : 0;
  const balancePct   = summary ? Math.min(Math.round((Math.abs(summary.balance) / maxVal) * 100), 100) : 0;

  return (
    <div className="module-page">

      <div className="module-banner module-banner--finance">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Finance App</div>
            <h1>Finance</h1>
            <p className="module-banner-desc">Track income, expenses and association balance</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ Record Transaction"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ color: "#10b981" }}>
            {summary ? `€${summary.total_income.toLocaleString()}` : "—"}
          </div>
          <div className="module-stat-box-label">Total Income</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ color: "#ef4444" }}>
            {summary ? `€${summary.total_expense.toLocaleString()}` : "—"}
          </div>
          <div className="module-stat-box-label">Total Expenses</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ color: summary && summary.balance >= 0 ? "var(--primary-dark)" : "#ef4444" }}>
            {summary ? `€${summary.balance.toLocaleString()}` : "—"}
          </div>
          <div className="module-stat-box-label">Balance</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{transactions.length}</div>
          <div className="module-stat-box-label">Transactions</div>
        </div>
      </div>

      <div className="module-content">

        {error && <div className="error">{error}</div>}

        {showForm && (
          <form className="card inline-form" onSubmit={handleCreate} style={{ marginBottom: "1.5rem" }}>
            <label>Type</label>
            <select value={type} onChange={e => setType(e.target.value as TransactionType)}>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <label>Category</label>
            <input value={category} onChange={e => setCategory(e.target.value)} required />
            <label>Amount (€)</label>
            <input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} required />
            <label>Date</label>
            <input type="date" value={occurredOn} onChange={e => setOccurredOn(e.target.value)} />
            <label>Description</label>
            <input value={description} onChange={e => setDescription(e.target.value)} />
            <button type="submit">Save transaction</button>
          </form>
        )}

        {summary && (
          <>
            <div className="module-section-title">Financial Overview</div>
            <div className="finance-bar-row" style={{ marginBottom: "2rem" }}>
              <div className="finance-bar-card">
                <h4>Income</h4>
                <div className="fbc-value income">€{summary.total_income.toLocaleString()}</div>
                <div className="finance-bar"><div className="finance-bar-fill income" style={{ width: `${incomeWidth}%` }} /></div>
              </div>
              <div className="finance-bar-card">
                <h4>Expenses</h4>
                <div className="fbc-value expense">€{summary.total_expense.toLocaleString()}</div>
                <div className="finance-bar"><div className="finance-bar-fill expense" style={{ width: `${expenseWidth}%` }} /></div>
              </div>
              <div className="finance-bar-card">
                <h4>Balance</h4>
                <div className="fbc-value balance">€{summary.balance.toLocaleString()}</div>
                <div className="finance-bar"><div className="finance-bar-fill balance" style={{ width: `${balancePct}%` }} /></div>
              </div>
            </div>
          </>
        )}

        <div className="module-section-title">Transaction History ({transactions.length})</div>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Description</th>
              <th>Recorded by</th>
              {canManage && <th></th>}
            </tr>
          </thead>
          <tbody>
            {transactions.map(t => (
              <tr key={t.id}>
                <td>{t.occurred_on}</td>
                <td>
                  <span className={`badge badge-${t.type === "income" ? "open" : "closed"}`}>
                    {t.type}
                  </span>
                </td>
                <td>{t.category}</td>
                <td><strong>€{t.amount.toLocaleString()}</strong></td>
                <td>{t.description || "—"}</td>
                <td>{t.recorded_by.full_name}</td>
                {canManage && <td><button onClick={() => handleDelete(t.id)}>Delete</button></td>}
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr><td colSpan={7} className="empty">No transactions yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
