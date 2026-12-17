import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Headset,
  Plus,
  Search,
  Trash2,
  RefreshCw,
  Sparkles,
  X,
  Tag,
  AlertCircle,
  CheckCircle,
  Clock
} from "lucide-react";

// FIX 1: Vercel la env var illana kooda Render URL-a use pannum
const API = `${import.meta.env.VITE_API_URL || "https://deskflow-ai-1.onrender.com"}/api`;

const blank = {
  customerName: "",
  email: "",
  subject: "",
  description: ""
};

// FIX 2: Time paathu greeting maarum
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning 👋";
  if (hour < 17) return "Good afternoon 👋";
  return "Good evening 👋";
}

export default function App() {
  const [tickets, setTickets] = useState([]);

  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    progress: 0,
    resolved: 0,
    high: 0
  });

  const [form, setForm] = useState(blank);
  const [show, setShow] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [priority, setPriority] = useState("All");
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Load tickets and dashboard statistics
  async function load() {
    try {
      setLoading(true);

      const [a, b] = await Promise.all([
        axios.get(API + "/tickets", {
          params: { search, status, priority }
        }),
        axios.get(API + "/stats")
      ]);

      setTickets(a.data);
      setStats(b.data);
      setError("");
    } catch (err) {
      console.error(err);
      setError(
        "Cannot connect. Start MongoDB and backend server."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [search, status, priority]);

  // Create ticket
  async function create(e) {
    e.preventDefault();

    try {
      await axios.post(API + "/tickets", form);

      setForm(blank);
      setShow(false);
      setError("");

      await load();
    } catch (err) {
      console.error(err);
      setError(
        "Unable to create ticket. Check all fields and server."
      );
    }
  }

  // Update ticket status
  async function update(id, next) {
    try {
      const response = await axios.patch(
        `${API}/tickets/${id}`,
        { status: next }
      );

      setSelected(response.data);
      await load();
    } catch (err) {
      console.error(err);
      setError("Unable to update ticket.");
    }
  }

  // Delete ticket
  async function remove(id) {
    if (window.confirm("Delete this ticket?")) {
      try {
        await axios.delete(`${API}/tickets/${id}`);

        setSelected(null);
        await load();
      } catch (err) {
        console.error(err);
        setError("Unable to delete ticket.");
      }
    }
  }

  // Dashboard cards
  const cards = [
    {
      label: "Total tickets",
      value: stats.total,
      desc: "All requests",
      icon: <Headset />
    },
    {
      label: "Open",
      value: stats.open,
      desc: "Awaiting support",
      icon: <Clock />
    },
    {
      label: "In Progress",
      value: stats.progress,
      desc: "Being handled",
      icon: <RefreshCw />
    },
    {
      label: "Resolved",
      value: stats.resolved,
      desc: "Completed",
      icon: <CheckCircle />
    },
    {
      label: "High Priority",
      value: stats.high,
      desc: "Needs attention",
      icon: <AlertCircle />
    }
  ];

  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <span className="logo">
            <Headset />
          </span>

          <span>
            DeskFlow<span className="muted"> AI</span>
          </span>
        </div>

        <div className="nav active">
          ▦ &nbsp; Overview
        </div>

        <div className="side-note">
          SUPPORT WORKSPACE
        </div>

        <p className="side-help">
          Manage customer requests in one simple workspace.
        </p>

        <div className="profile">
          <div className="avatar">DF</div>

          <div>
            <b>Support Team</b>
            <small>Administrator</small>
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main">

        {/* HEADER */}
        <header>
          <div>
            <div className="eyebrow">
              WORKSPACE / OVERVIEW
            </div>

            <h1>{getGreeting()}</h1>

            <p className="sub">
              Here's what's happening with your support tickets.
            </p>
          </div>

          <button
            className="primary"
            onClick={() => setShow(true)}
          >
            <Plus size={17} />
            Create ticket
          </button>
        </header>

        {error && (
          <div className="error">
            {error}
          </div>
        )}

        {/* DASHBOARD STATISTICS */}
        <section className="stats">

          {cards.map((card) => (
            <div className="stat" key={card.label}>

              <div className="stat-top">
                <span>{card.label}</span>

                <span className="stat-icon">
                  {card.icon}
                </span>
              </div>

              <strong>{card.value}</strong>

              <small>{card.desc}</small>

            </div>
          ))}

        </section>

        {/* TICKET MANAGEMENT */}
        <section className="panel">

          <div className="panel-head">

            <div>
              <h2>Support tickets</h2>

              <p className="sub">
                Track and manage customer conversations.
              </p>
            </div>

            <button
              className="icon-btn"
              onClick={load}
              title="Refresh"
              disabled={loading}
            >
              <RefreshCw
                size={17}
                className={loading ? "spin" : ""}
              />
            </button>

          </div>

          {/* SEARCH AND FILTER */}
          <div className="filters">

            <div className="search">
              <Search size={17} />

              <input
                placeholder="Search tickets..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option>All</option>
              <option>Open</option>
              <option>In Progress</option>
              <option>Resolved</option>
            </select>

            <select
              value={priority}
              onChange={e => setPriority(e.target.value)}
            >
              <option>All</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>

          </div>

          {/* TICKET TABLE */}
          <div className="table-wrap">

            <table>

              <thead>
                <tr>
                  <th>Customer / Subject</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>

                {tickets.map(t => (

                  <tr
                    key={t._id}
                    onClick={() => setSelected(t)}
                  >

                    <td>
                      <b>{t.subject}</b>

                      <small>
                        {t.customerName} · {t.email}
                      </small>
                    </td>

                    <td>
                      <span
                        className={
                          "pill " +
                          (t.priority || "Low").toLowerCase()
                        }
                      >
                        {t.priority || "Low"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={
                          "status " +
                          (t.status || "Open")
                            .toLowerCase()
                            .replace(" ", "-")
                        }
                      >
                        {t.status}
                      </span>
                    </td>

                    <td>
                      {new Date(t.createdAt).toLocaleDateString()}
                    </td>

                    <td>
                      <button
                        className="delete"
                        onClick={e => {
                          e.stopPropagation();
                          remove(t._id);
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

            {tickets.length === 0 && (
              <div className="empty">
                No tickets found. Create your first support ticket.
              </div>
            )}

          </div>

        </section>

        {/* FOOTER */}
        <footer>
          DeskFlow AI

          <span>
            · Smart support ticket management
          </span>

          <span className="powered">
            <Sparkles size={13} />
            Rule-based Smart Assist
          </span>
        </footer>

      </main>

      {/* CREATE TICKET MODAL */}
      {show && (

        <div className="overlay">

          <form
            className="modal"
            onSubmit={create}
          >

            <div className="modal-head">

              <div>
                <h2>Create support ticket</h2>

                <p className="sub">
                  Add a customer request to your workspace.
                </p>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setShow(false)}
              >
                <X />
              </button>

            </div>

            {[
              ["customerName", "Customer name", "text"],
              ["email", "Email address", "email"],
              ["subject", "Subject", "text"]
            ].map(([key, label, type]) => (

              <label key={key}>
                {label}

                <input
                  required
                  type={type}
                  value={form[key]}
                  onChange={e =>
                    setForm({
                      ...form,
                      [key]: e.target.value
                    })
                  }
                />
              </label>

            ))}

            <label>
              Description

              <textarea
                required
                rows="4"
                value={form.description}
                onChange={e =>
                  setForm({
                    ...form,
                    description: e.target.value
                  })
                }
                placeholder="Describe the customer's issue..."
              />
            </label>

            {/* SMART ASSIST INFORMATION */}
            <div className="hint">
              <Sparkles size={15} />

              <span>
                Smart Assist automatically detects complaint
                category, suggests priority and generates a reply.
              </span>
            </div>

            <div className="actions">

              <button
                type="button"
                className="secondary"
                onClick={() => setShow(false)}
              >
                Cancel
              </button>

              <button
                className="primary"
                type="submit"
              >
                Create ticket
              </button>

            </div>

          </form>

        </div>

      )}

      {/* TICKET DETAILS MODAL */}
      {selected && (

        <div
          className="overlay"
          onClick={() => setSelected(null)}
        >

          <div
            className="modal detail"
            onClick={e => e.stopPropagation()}
          >

            <div className="modal-head">

              <div>
                <span className="eyebrow">
                  TICKET DETAILS
                </span>

                <h2>{selected.subject}</h2>
              </div>

              <button
                className="icon-btn"
                onClick={() => setSelected(null)}
              >
                <X />
              </button>

            </div>

            <p>
              <b>{selected.customerName}</b>
              {" · "}
              {selected.email}
            </p>

            <p>{selected.description}</p>

            {/* SMART ASSIST ANALYSIS */}
            <div className="hint smart-analysis">

              <div className="smart-title">
                <Sparkles size={17} />

                <b>Smart Assist Analysis</b>
              </div>

              <div className="smart-info">
                <Tag size={15} />

                <span>
                  Category:{" "}
                  <b>{selected.category || "General"}</b>
                </span>
              </div>

              <div className="smart-info">
                <AlertCircle size={15} />

                <span>
                  Priority:{" "}
                  <b>{selected.priority || "Low"}</b>
                </span>
              </div>

            </div>

            {/* SUGGESTED REPLY */}
            <div className="hint">

              <div className="smart-title">
                <Sparkles size={17} />

                <b>Suggested Reply</b>
              </div>

              <p>
                {selected.suggestedReply ||
                  "Thank you for contacting support. We will review your request shortly."}
              </p>

            </div>

            {/* UPDATE STATUS */}
            <label>
              Update status

              <select
                value={selected.status}
                onChange={e =>
                  update(selected._id, e.target.value)
                }
              >
                <option>Open</option>
                <option>In Progress</option>
                <option>Resolved</option>
              </select>

            </label>

            {/* ACTIONS */}
            <div className="actions">

              <button
                className="secondary"
                onClick={() => remove(selected._id)}
              >
                Delete ticket
              </button>

              <button
                className="primary"
                onClick={() => setSelected(null)}
              >
                Done
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}