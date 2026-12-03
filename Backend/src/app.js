const express = require("express");
const app = express();
app.set("trust proxy", 1);
const cors = require("cors");
const cookieParser = require("cookie-parser");

const configuredOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
const normalizedConfiguredOrigins = configuredOrigins.map((origin) => {
    let parsedOrigin;
    try {
        parsedOrigin = new URL(origin);
    } catch {
        throw new Error(`Invalid CORS_ORIGIN entry: ${origin}`);
    }

    if (!["http:", "https:"].includes(parsedOrigin.protocol)) {
        throw new Error(`CORS_ORIGIN must use HTTP or HTTPS: ${origin}`);
    }
    return parsedOrigin.origin;
});
const allowedOrigins = new Set(configuredOrigins.length
    ? normalizedConfiguredOrigins
    : process.env.NODE_ENV === "production"
        ? []
        : ["http://localhost:5173"]);
const localDevelopmentOrigins = new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]);

app.use(cors({
    origin(origin, callback) {
        const isLocalDevelopmentOrigin =
            process.env.NODE_ENV !== "production" && localDevelopmentOrigins.has(origin);

        if (!origin || allowedOrigins.has(origin) || isLocalDevelopmentOrigin) {
            return callback(null, true);
        }

        return callback(new Error("Origin is not allowed by CORS"));
    },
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
const catalogProductRoute = require("./router/catalogProduct.router.js")
const categoryRoute = require("./router/category.router.js")
const adminRoute = require("./router/admin.router.js")
const orderRoute = require("./router/order.router.js")

// router declearation
app.use("/api/v1/user", userRoute)
app.use("/api/products", catalogProductRoute)
app.use("/api/categories", categoryRoute)
app.use("/api/admin", adminRoute)
app.use("/api/orders", orderRoute)

app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.statusCode || 500).json({
        message: err.message || "Something went wrong on the server"
    });
});
module.exports = app;