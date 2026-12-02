const mongoose = require("mongoose");

const adminActivitySchema = new mongoose.Schema({
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    target: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    action: {
        type: String,
        enum: ["role_changed"],
        required: true,
    },
    fromRole: {
        type: String,
        required: true,
    },
    toRole: {
        type: String,
        required: true,
    },
}, { timestamps: true });

adminActivitySchema.index({ createdAt: -1 });

module.exports = mongoose.model("AdminActivity", adminActivitySchema);
