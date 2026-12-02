const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const test = require("node:test");
const Notification = require("../src/models/notification.js");

test("accepts seller access requests as a notification type", async () => {
    const notification = new Notification({
        senderId: new mongoose.Types.ObjectId(),
        sendername: "Customer",
        receiverId: new mongoose.Types.ObjectId(),
        message: "Customer requested seller access.",
        type: "SalesRoleRequest",
    });

    await notification.validate();
});
