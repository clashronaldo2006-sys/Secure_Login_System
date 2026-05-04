require("dotenv").config();
const express = require("express");
const connectDB = require("./config/db");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const app = express();

// middleware
app.use(cors({ origin: true, credentials: true })); // Allow all for simplicity
app.use(express.json());
app.use(cookieParser());

// Serve static files
app.use(express.static("../frontend"));

// DB
connectDB();

// routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api", require("./routes/testRoute"));

app.get("/", (req, res) => {
  res.send("API running 🚀");
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});