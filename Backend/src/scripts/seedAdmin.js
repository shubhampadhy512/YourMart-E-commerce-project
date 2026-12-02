require("dotenv").config({ path: require("node:path").resolve(__dirname, "../../.env") });

if (process.env.NODE_ENV !== "production") {
    require("node:dns").setServers(["8.8.8.8", "1.1.1.1"]);
}

const mongoose = require("mongoose");
const connectMongoose = require("../db/connectdb.js");
const User = require("../models/user.model.js");

async function seedAdmin() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Admin seeding is disabled in production.");
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;
    const username = process.env.ADMIN_USERNAME?.trim();
    const phonenumber = process.env.ADMIN_PHONE_NUMBER?.trim();
    const addresses = process.env.ADMIN_ADDRESS?.trim();

    const missing = [
        ["ADMIN_EMAIL", adminEmail],
        ["ADMIN_PASSWORD", adminPassword],
        ["ADMIN_USERNAME", username],
        ["ADMIN_PHONE_NUMBER", phonenumber],
        ["ADMIN_ADDRESS", addresses],
    ].filter(([, value]) => !value).map(([name]) => name);

    if (missing.length) {
        throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
    }

    await connectMongoose();

    try {
        let admin = await User.findOne({ email: adminEmail });

        if (!admin) {
            admin = new User({ email: adminEmail });
        }

        admin.username = username;
        admin.phonenumber = phonenumber;
        admin.addresses = addresses;
        admin.role = "admin";
        admin.password = adminPassword;
        admin.refreshToken = undefined;

        await admin.save();
        console.log("Admin account is ready.");
    } finally {
        await mongoose.disconnect();
    }
}

seedAdmin().catch((error) => {
    console.error("Admin seed failed:", error.message);
    process.exitCode = 1;
});
