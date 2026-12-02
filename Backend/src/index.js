require("dotenv").config();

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