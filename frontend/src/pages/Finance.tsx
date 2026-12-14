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
    const [txRes, summaryRes] = await Promise.all([
      api.get<TransactionOut[]>("/finance/transactions"),
      api.get<FinanceSummary>("/finance/summary"),
    ]);
    setTransactions(txRes.data);
    setSummary(summaryRes.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/finance/transactions", {
        type,
        category,
        amount: Number(amount),
        description: description || null,
        occurred_on: occurredOn || null,
      });
      setCategory("");
      setAmount("");
      setDescription("");
      setOccurredOn("");
      setShowForm(false);
      await load();
    } catch {
      setError("Could not record transaction.");
    }
  }

  async function handleDelete(id: number) {
    await api.delete(`/finance/transactions/${id}`);
    await load();
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Finance</h2>
        {canManage && (
          <button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Record transaction"}</button>
        )}
      </div>

      {summary && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Income</div>
            <div className="stat-value">{summary.total_income.toLocaleString()}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Expense</div>
            <div className="stat-value">{summary.total_expense.toLocaleString()}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Balance</div>
            <div className="stat-value">{summary.balance.toLocaleString()}</div>
          </div>
        </div>
      )}

      {showForm && (
        <form className="card inline-form" onSubmit={handleCreate}>
          {error && <div className="error">{error}</div>}
          <label>Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <label>Category</label>
          <input value={category} onChange={(e) => setCategory(e.target.value)} required />
          <label>Amount</label>
          <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          <label>Date</label>
          <input type="date" value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} />
          <label>Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
          <button type="submit">Save transaction</button>
        </form>
      )}

      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Category</th>
            <th>Amount</th>
            <th>Recorded by</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id}>
              <td>{t.occurred_on}</td>
              <td>{t.type}</td>
              <td>{t.category}</td>
              <td>{t.amount.toLocaleString()}</td>
              <td>{t.recorded_by.full_name}</td>
              <td>{canManage && <button onClick={() => handleDelete(t.id)}>Delete</button>}</td>
            </tr>
          ))}
          {transactions.length === 0 && (
            <tr>
              <td colSpan={6} className="empty">
                No transactions yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
