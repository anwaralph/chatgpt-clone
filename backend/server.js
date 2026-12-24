require("dotenv").config();

const express = require("express");
const cors = require("cors");

const chatRoutes = require("./routes/chatRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Test route
app.get("/", (req, res) => {
    res.send("ChatGPT Clone Backend is running!");
});

// Chat API routes
app.use("/api/chat", chatRoutes);

// Start server
const PORT = process.env.PORT || 3777;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});