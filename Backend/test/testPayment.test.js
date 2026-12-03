const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const Order = require("../src/models/order.model.js");
const {
    isTestPaymentsEnabled,
    normalizeCheckoutItems,
    normalizeShippingAddress,
} = require("../src/controllers/order.controller.js");

test("demo checkout requires explicit opt-in, including a separate production opt-in", () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousTestPayments = process.env.ENABLE_TEST_PAYMENTS;
    const previousProductionDemo = process.env.ALLOW_DEMO_CHECKOUT_IN_PRODUCTION;

    try {
        process.env.NODE_ENV = "development";
        process.env.ENABLE_TEST_PAYMENTS = "true";
        assert.equal(isTestPaymentsEnabled(), true);

        process.env.NODE_ENV = "production";
        assert.equal(isTestPaymentsEnabled(), false);
        process.env.ALLOW_DEMO_CHECKOUT_IN_PRODUCTION = "true";
        assert.equal(isTestPaymentsEnabled(), true);

        process.env.NODE_ENV = "development";
        process.env.ENABLE_TEST_PAYMENTS = "false";
        assert.equal(isTestPaymentsEnabled(), false);
    } finally {
        if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previousNodeEnv;
        if (previousTestPayments === undefined) delete process.env.ENABLE_TEST_PAYMENTS;
        else process.env.ENABLE_TEST_PAYMENTS = previousTestPayments;
        if (previousProductionDemo === undefined) delete process.env.ALLOW_DEMO_CHECKOUT_IN_PRODUCTION;
        else process.env.ALLOW_DEMO_CHECKOUT_IN_PRODUCTION = previousProductionDemo;
    }
});

test("normalizes delivery details and rejects invalid phone numbers", () => {
    const address = normalizeShippingAddress({
        recipientName: "  Sam Customer ",
        phone: "+91 98765 43210",
        street: "  10 Market Road ",
        city: "Pune",
        state: "Maharashtra",
        postalCode: "411001",
        country: "India",
    });

    assert.equal(address.recipientName, "Sam Customer");
    assert.equal(address.street, "10 Market Road");
    assert.throws(
        () => normalizeShippingAddress({ ...address, phone: "call me" }),
        /valid phone number/i
    );
});

test("validates and combines duplicate cart product lines", () => {
    const productId = new mongoose.Types.ObjectId().toString();
    const items = normalizeCheckoutItems([
        { productId, quantity: 2 },
        { productId, quantity: 3 },
    ]);

    assert.equal(items.length, 1);
    assert.equal(String(items[0].productId), productId);
    assert.equal(items[0].quantity, 5);
    assert.throws(
        () => normalizeCheckoutItems([{ productId, quantity: 0 }]),
        /whole numbers/i
    );
});

test("validates test-payment order metadata and delivery address", async () => {
    const order = new Order({
        user: new mongoose.Types.ObjectId(),
        items: [{
            product: new mongoose.Types.ObjectId(),
            name: "Test product",
            price: 99.5,
            quantity: 2,
            seller: new mongoose.Types.ObjectId(),
        }],
        totalAmount: 199,
        shippingAddress: {
            recipientName: "Sam Customer",
            phone: "+91 98765 43210",
            street: "10 Market Road",
            city: "Pune",
            state: "Maharashtra",
            postalCode: "411001",
            country: "India",
        },
        paymentProvider: "test",
        paymentStatus: "simulated",
        paymentReference: "TEST-example",
    });

    await order.validate();
    assert.equal(order.paymentProvider, "test");
    assert.equal(order.paymentStatus, "simulated");
});
