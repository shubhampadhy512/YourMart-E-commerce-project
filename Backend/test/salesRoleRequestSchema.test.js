const assert = require("node:assert/strict");
const test = require("node:test");
const User = require("../src/models/user.model.js");

function createUserWithRequest(overrides = {}) {
    return new User({
        username: "customer",
        email: "customer@example.com",
        phonenumber: "5551234567",
        addresses: "Example address",
        password: "unused-test-password",
        salesRoleRequest: {
            status: "pending",
            businessName: "Example Shop",
            productCategory: "Fashion",
            message: "I would like to sell clothing.",
            contactPhone: "",
            agreedToSellerGuidelines: true,
            requestedAt: new Date(),
            ...overrides,
        },
    });
}

test("requires a 3-character minimum business name for seller requests", async () => {
    await assert.rejects(
        createUserWithRequest({ businessName: "AB" }).validate(),
        (error) => error.name === "ValidationError"
    );
});

test("requires explicit acceptance of seller guidelines", async () => {
    await assert.rejects(
        createUserWithRequest({ agreedToSellerGuidelines: false }).validate(),
        (error) => error.name === "ValidationError"
    );
});
