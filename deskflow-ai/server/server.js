
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

// CORS: Allow both Vite frontend ports
app.use(cors({
  origin: ["http://localhost:5173", "https://deskflow-ai-1.onrender.com", "https://deskflow-ai.vercel.app"],
  credentials: true
}));

app.use(express.json());

// Ticket schema
const schema = new mongoose.Schema({
  customerName: { type: String, required: true },
  email: { type: String, required: true },
  subject: { type: String, required: true },
  description: { type: String, required: true },

  priority: {
    type: String,
    enum: ["High", "Medium", "Low"],
    default: "Low"
  },

  category: {
    type: String,
    enum: ["Technical", "Payment", "Account", "Delivery", "General"],
    default: "General"
  },

  status: {
    type: String,
    enum: ["Open", "In Progress", "Resolved"],
    default: "Open"
  },

  suggestedReply: String

  
}, { timestamps: true });

const Ticket = mongoose.model("Ticket", schema);

// Rule-based Smart Assist
function assist(description) {
  const d = description.toLowerCase();

  const high = [
    "urgent", "critical", "not working",
    "payment failed", "security", "hacked",
    "cannot login", "down", "blocked"
  ];

  const medium = [
    "delay", "error", "issue",
    "problem", "missing", "refund"
  ];

  let priority = "Low";

  if (high.some(word => d.includes(word))) {
    priority = "High";
  } else if (medium.some(word => d.includes(word))) {
    priority = "Medium";
  }

  let category = "General";

  if (
    d.includes("payment") ||
    d.includes("refund") ||
    d.includes("transaction")
  ) {
    category = "Payment";
  } else if (
    d.includes("login") ||
    d.includes("password") ||
    d.includes("account")
  ) {
    category = "Account";
  } else if (
    d.includes("internet") ||
    d.includes("connection") ||
    d.includes("software") ||
    d.includes("technical")
  ) {
    category = "Technical";
  } else if (
    d.includes("delivery") ||
    d.includes("order") ||
    d.includes("shipping")
  ) {
    category = "Delivery";
  }

  let suggestedReply =
    "Thank you for contacting support. We have received your request and will review it shortly.";

  if (category === "Payment") {
    suggestedReply =
      "Thank you for reporting this payment issue. Our team will verify the transaction and update you shortly.";
  } else if (category === "Account") {
    suggestedReply =
      "We understand your account access issue. Our support team will help you resolve it as soon as possible.";
  } else if (category === "Technical") {
    suggestedReply =
      "We apologize for the technical inconvenience. Our technical team will investigate the issue and assist you.";
  } else if (category === "Delivery") {
    suggestedReply =
      "We are sorry for the delivery inconvenience. Our team will check your order status and provide an update.";
  }

  if (priority === "High") {
    suggestedReply =
      "We are sorry for the inconvenience. Your request has been marked as high priority. Our support team will investigate it urgently.";
  }

  return {
    priority,
    category,
    suggestedReply
  };
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Get tickets
app.get("/api/tickets", async (req, res) => {
  try {
    const { status, priority, search } = req.query;
    const filter = {};

    if (status && status !== "All") {
      filter.status = status;
    }

    if (priority && priority !== "All") {
      filter.priority = priority;
    }

    if (search) {
      filter.$or = [
        "customerName",
        "email",
        "subject",
        "description"
      ].map(key => ({
        [key]: { $regex: search, $options: "i" }
      }));
    }

    const tickets = await Ticket.find(filter).sort({
      createdAt: -1
    });

    res.json(tickets);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Could not fetch tickets"
    });
  }
});

// Dashboard statistics
app.get("/api/stats", async (_req, res) => {
  try {
    const [
      total,
      open,
      progress,
      resolved,
      high
    ] = await Promise.all([
      Ticket.countDocuments(),
      Ticket.countDocuments({ status: "Open" }),
      Ticket.countDocuments({ status: "In Progress" }),
      Ticket.countDocuments({ status: "Resolved" }),
      Ticket.countDocuments({ priority: "High" })
    ]);

    res.json({
      total,
      open,
      progress,
      resolved,
      high
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Could not load stats"
    });
  }
});

// Create ticket + Smart Assist
app.post("/api/tickets", async (req, res) => {
  try {
    const {
      customerName,
      email,
      subject,
      description
    } = req.body;

    if (
      ![customerName, email, subject, description]
        .every(value =>
          typeof value === "string" && value.trim()
        )
    ) {
      return res.status(400).json({
        message: "Please complete all fields"
      });
    }

    const smartResult = assist(description);

    const ticket = await Ticket.create({
      customerName: customerName.trim(),
      email: email.trim(),
      subject: subject.trim(),
      description: description.trim(),
      ...smartResult,
      status: "Open"
    });

    res.status(201).json(ticket);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Could not create ticket"
    });
  }
});

// Update ticket
app.patch("/api/tickets/:id", async (req, res) => {
  try {
    const update = {};

    if (
      ["Open", "In Progress", "Resolved"]
        .includes(req.body.status)
    ) {
      update.status = req.body.status;
    }

    if (
      ["High", "Medium", "Low"]
        .includes(req.body.priority)
    ) {
      update.priority = req.body.priority;
    }

    const item = await Ticket.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({
        message: "Ticket not found"
      });
    }

    res.json(item);

  } catch (err) {
    console.error(err);
    res.status(400).json({
      message: "Invalid update"
    });
  }
});

// Delete ticket
app.delete("/api/tickets/:id", async (req, res) => {
  try {
    const item = await Ticket.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Ticket not found"
      });
    }

    res.json({ message: "Deleted" });

  } catch (err) {
    console.error(err);
    res.status(400).json({
      message: "Invalid ticket ID"
    });
  }
});

// MongoDB connection and server startup
const PORT = process.env.PORT || 5000;

mongoose.connect(
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/deskflowai"
)
.then(() => {
  console.log("MongoDB connected");

  app.listen(PORT, () => {
    console.log(`API running: http://localhost:${PORT}`);
  });
})
.catch(err => {
  console.error("MongoDB connection failed:", err.message);
  process.exit(1);
});
