const express = require("express");
const app = express();
app.set("trust proxy", 1);
const cors = require("cors");
const cookieParser = require("cookie-parser");

app.use(cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(express.static("public"))
app.use(cookieParser())

// health check
app.get("/", (req, res) => res.send("API running"));

//  import routers
const userRoute = require("./router/user.router.js")

// router declearation
app.use("/api/v1/user", userRoute)

app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.statusCode || 500).json({
        message: err.message || "Something went wrong on the server"
    });
});
module.exports = app;