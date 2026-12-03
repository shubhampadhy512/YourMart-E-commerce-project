require("dotenv").config();

if (process.env.NODE_ENV === "production") {
    const requiredEnvironment = [
        "MONGO_URI",
        "ACCESS_TOKEN_SECRET",
        "ACCESS_TOKEN_EXPIRY",
        "REFRESH_TOKEN_SECRET",
        "REFRESH_TOKEN_EXPIRY",
        "CORS_ORIGIN",
        "BREVO_API_KEY",
        "EMAIL_USER",
        "CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET",
    ];
    const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]?.trim());

    if (missingEnvironment.length) {
        console.error(`Missing required production environment variables: ${missingEnvironment.join(", ")}`);
        process.exit(1);
    }

    const shortSecrets = ["ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"]
        .filter((name) => Buffer.byteLength(process.env[name], "utf8") < 32);
    if (shortSecrets.length) {
        console.error(`Production token secrets must be at least 32 bytes: ${shortSecrets.join(", ")}`);
        process.exit(1);
    }
}

if (process.env.NODE_ENV !== "production") {
    require("node:dns").setServers(["8.8.8.8", "1.1.1.1"]);
}

const app = require("./app.js");
const connectMongoose = require("./db/connectdb.js");

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

connectMongoose()
    .then(() => console.log("MongoDB connected"))
    .catch((err) => {
        console.log("MongoDB connection error:", err);
        process.exit(1);
    });