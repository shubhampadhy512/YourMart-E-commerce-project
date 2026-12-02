const assert = require("node:assert/strict");
const test = require("node:test");
const authorizeRoles = require("../src/middlewar/authorizeRoles.js");
const { productAccessFilter } = require("../src/controllers/catalogProduct.controller.js");

function createResponse() {
    return {
        statusCode: 200,
        body: null,
        status(statusCode) {
            this.statusCode = statusCode;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };
}

test("denies user access to admin and sales product mutations", () => {
    const response = createResponse();
    let nextCalled = false;

    authorizeRoles("admin", "sales")(
        { user: { role: "user" } },
        response,
        () => { nextCalled = true; }
    );

    assert.equal(response.statusCode, 403);
    assert.equal(nextCalled, false);
    assert.match(response.body.message, /permission/i);
});

test("allows the legacy sales_person role as sales", () => {
    const response = createResponse();
    let nextCalled = false;

    authorizeRoles("admin", "sales")(
        { user: { role: "sales_person" } },
        response,
        () => { nextCalled = true; }
    );

    assert.equal(response.statusCode, 200);
    assert.equal(nextCalled, true);
});

test("keeps seller access requests customer-only", () => {
    for (const role of ["sales_person", "admin"]) {
        const response = createResponse();
        let nextCalled = false;

        authorizeRoles("user")(
            { user: { role } },
            response,
            () => { nextCalled = true; }
        );

        assert.equal(response.statusCode, 403);
        assert.equal(nextCalled, false);
    }
});

test("limits sales product mutations to products they own", () => {
    const sellerId = "sales-user-id";

    assert.deepEqual(
        productAccessFilter({ user: { role: "sales_person", _id: sellerId } }),
        { seller: sellerId }
    );
});

test("allows admins to manage products from any seller", () => {
    assert.deepEqual(
        productAccessFilter({ user: { role: "admin", _id: "admin-user-id" } }),
        {}
    );
});
