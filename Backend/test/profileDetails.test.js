const assert = require("node:assert/strict");
const test = require("node:test");
const { normalizeUserDetails } = require("../src/controllers/user.controllers.js");

test("normalizes editable profile details and preserves an omitted store name", () => {
    const details = normalizeUserDetails({
        username: "  Sam Customer ",
        phonenumber: "+91 98765 43210",
        addresses: "  10 Market Road, Pune ",
    }, "Sam's Store");

    assert.deepEqual(details, {
        username: "Sam Customer",
        phonenumber: "+91 98765 43210",
        addresses: "10 Market Road, Pune",
        storename: "Sam's Store",
    });
});

test("rejects invalid phone numbers and oversized addresses", () => {
    const details = {
        username: "Sam Customer",
        phonenumber: "call me",
        addresses: "10 Market Road, Pune",
    };

    assert.throws(() => normalizeUserDetails(details), /valid phone number/i);
    assert.throws(
        () => normalizeUserDetails({ ...details, phonenumber: "9876543210", addresses: "a".repeat(501) }),
        /address is required/i
    );
});
