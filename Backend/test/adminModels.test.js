const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const Category = require("../src/models/category.model.js");
const Order = require("../src/models/order.model.js");
const { STATUS_TRANSITIONS } = require("../src/controllers/order.controller.js");

test("normalizes category names for case-insensitive uniqueness", async () => {
    const category = new Category({ name: "  Home & Living  " });

    await category.validate();

    assert.equal(category.name, "Home & Living");
    assert.equal(category.normalizedName, "home & living");
});

test("validates order snapshots and rejects invalid quantities", async () => {
    const order = new Order({
        user: new mongoose.Types.ObjectId(),
        items: [{
            product: new mongoose.Types.ObjectId(),
            name: "Lamp",
            price: 250,
            quantity: 2,
            seller: new mongoose.Types.ObjectId(),
        }],
        totalAmount: 500,
    });

    await order.validate();

    order.items[0].quantity = 1.5;
    await assert.rejects(order.validate(), (error) => error.name === "ValidationError");
});

test("allows only sequential order status changes or cancellation", () => {
    assert.deepEqual(STATUS_TRANSITIONS.placed, ["shipped", "cancelled"]);
    assert.deepEqual(STATUS_TRANSITIONS.shipped, ["delivered", "cancelled"]);
    assert.deepEqual(STATUS_TRANSITIONS.delivered, []);
    assert.deepEqual(STATUS_TRANSITIONS.cancelled, []);
});
