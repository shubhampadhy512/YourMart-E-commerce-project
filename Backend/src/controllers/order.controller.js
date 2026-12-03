const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const asyncHandler = require("../utils/asyncHandler.js");
const Order = require("../models/order.model.js");
const CatalogProduct = require("../models/catalogProduct.model.js");

const ORDER_STATUSES = ["placed", "shipped", "delivered", "cancelled"];
const STATUS_TRANSITIONS = {
    placed: ["shipped", "cancelled"],
    shipped: ["delivered", "cancelled"],
    delivered: [],
    cancelled: [],
};

function httpError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function parseDate(value, field, endOfDay = false) {
    if (value === undefined || value === "") return undefined;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw httpError(400, `${field} must be a date in YYYY-MM-DD format.`);
    }
    const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw httpError(400, `${field} is not a valid date.`);
    }
    return date;
}

function isTestPaymentsEnabled() {
    if (process.env.ENABLE_TEST_PAYMENTS !== "true") return false;
    return process.env.NODE_ENV !== "production"
        || process.env.ALLOW_DEMO_CHECKOUT_IN_PRODUCTION === "true";
}

function normalizeShippingAddress(address) {
    if (!address || typeof address !== "object" || Array.isArray(address)) {
        throw httpError(400, "Enter a delivery address.");
    }

    const fields = {
        recipientName: ["Recipient name", 120],
        phone: ["Phone number", 32],
        street: ["Street address", 200],
        city: ["City", 100],
        state: ["State", 100],
        postalCode: ["Postal code", 20],
        country: ["Country", 80],
    };
    const normalized = {};

    for (const [field, [label, maxLength]] of Object.entries(fields)) {
        const value = address[field];
        if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
            throw httpError(400, `${label} is required and must be ${maxLength} characters or fewer.`);
        }
        normalized[field] = value.trim();
    }

    if (!/^[+()\d\s-]+$/.test(normalized.phone) || normalized.phone.replace(/\D/g, "").length < 7) {
        throw httpError(400, "Enter a valid phone number.");
    }

    return normalized;
}

function normalizeCheckoutItems(items) {
    if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
        throw httpError(400, "Your cart must contain between 1 and 20 products.");
    }

    const quantitiesByProduct = new Map();
    for (const item of items) {
        if (!item || typeof item.productId !== "string" || !mongoose.Types.ObjectId.isValid(item.productId)) {
            throw httpError(400, "Your cart contains an invalid product.");
        }
        if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50) {
            throw httpError(400, "Product quantities must be whole numbers between 1 and 50.");
        }

        const productId = item.productId;
        const quantity = (quantitiesByProduct.get(productId) || 0) + item.quantity;
        if (quantity > 50) {
            throw httpError(400, "A product quantity cannot exceed 50.");
        }
        quantitiesByProduct.set(productId, quantity);
    }

    return Array.from(quantitiesByProduct, ([productId, quantity]) => ({
        productId: new mongoose.Types.ObjectId(productId),
        quantity,
    }));
}

const createTestPaymentOrder = asyncHandler(async (req, res) => {
    if (!isTestPaymentsEnabled()) {
        throw httpError(403, "Demo checkout is disabled for this deployment.");
    }

    if (req.body?.paymentOutcome === "declined") {
        throw httpError(402, "Demo checkout declined. No order was placed and no money was charged.");
    }
    if (req.body?.paymentOutcome !== "success") {
        throw httpError(400, "Choose a demo checkout outcome.");
    }

    const shippingAddress = normalizeShippingAddress(req.body.shippingAddress);
    const requestedItems = normalizeCheckoutItems(req.body.items);
    const expectedTotalCents = req.body.expectedTotalCents;
    if (!Number.isSafeInteger(expectedTotalCents) || expectedTotalCents < 0) {
        throw httpError(400, "The order total is invalid. Review your cart and try again.");
    }
    const products = await CatalogProduct.find({
        _id: { $in: requestedItems.map((item) => item.productId) },
    }).select("name price stock seller");
    const productsById = new Map(products.map((product) => [String(product._id), product]));
    const orderItems = [];
    let totalCents = 0;

    for (const requestedItem of requestedItems) {
        const product = productsById.get(String(requestedItem.productId));
        if (!product) throw httpError(404, "A product in your cart is no longer available.");
        if (product.stock < requestedItem.quantity) {
            throw httpError(409, `${product.name} does not have enough stock for this order.`);
        }

        const lineTotalCents = Math.round(
            Number(product.price) * requestedItem.quantity * 100
        );
        totalCents += lineTotalCents;
        orderItems.push({
            product: product._id,
            name: product.name,
            price: product.price,
            quantity: requestedItem.quantity,
            seller: product.seller,
            currentPrice: product.price,
        });
    }

    if (expectedTotalCents !== totalCents) {
        throw httpError(409, "A product price changed while checking out. Review your cart and try again.");
    }

    const reservedItems = [];
    try {
        for (const item of orderItems) {
            const reserved = await CatalogProduct.findOneAndUpdate(
                {
                    _id: item.product,
                    stock: { $gte: item.quantity },
                    price: item.currentPrice,
                },
                {
                    $inc: {
                        stock: -item.quantity,
                        quantitySold: item.quantity,
                    },
                },
                { new: true, runValidators: true }
            );
            if (!reserved) {
                throw httpError(409, "Stock or price changed while checking out. Review your cart and try again.");
            }
            reservedItems.push(item);
        }

        const order = await Order.create({
            user: req.user._id,
            items: orderItems.map(({ currentPrice, ...item }) => item),
            totalAmount: totalCents / 100,
            shippingAddress,
            paymentProvider: "test",
            paymentStatus: "simulated",
            paymentReference: `TEST-${randomUUID()}`,
        });

        return res.status(201).json({
            message: "Demo checkout completed. No money was charged.",
            order,
        });
    } catch (error) {
        const rollbackResults = await Promise.all(reservedItems.map((item) => (
            CatalogProduct.updateOne(
                { _id: item.product, quantitySold: { $gte: item.quantity } },
                {
                    $inc: {
                        stock: item.quantity,
                        quantitySold: -item.quantity,
                    },
                }
            )
        )));
        if (rollbackResults.some((result) => result.matchedCount !== 1)) {
            throw httpError(500, "The order could not be completed and inventory needs administrator review.");
        }
        throw error;
    }
});

const listOrders = asyncHandler(async (req, res) => {
    const { status } = req.query;
    if (status && !ORDER_STATUSES.includes(status)) {
        throw httpError(400, "Select a valid order status.");
    }

    const from = parseDate(req.query.from, "from");
    const to = parseDate(req.query.to, "to", true);
    if (from && to && from > to) throw httpError(400, "The start date must be before the end date.");

    const filter = {};
    if (status) filter.status = status;
    if (from || to) {
        filter.createdAt = {};
        if (from) filter.createdAt.$gte = from;
        if (to) filter.createdAt.$lte = to;
    }

    const orders = await Order.find(filter)
        .sort({ createdAt: -1 })
        .populate("user", "username email")
        .populate("items.seller", "username");

    return res.status(200).json({ orders });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) throw httpError(400, "Invalid order id.");
    if (!ORDER_STATUSES.includes(status)) throw httpError(400, "Select a valid order status.");

    const order = await Order.findById(id);
    if (!order) throw httpError(404, "Order not found.");
    if (!STATUS_TRANSITIONS[order.status]?.includes(status)) {
        throw httpError(409, `An order cannot move from ${order.status} to ${status}.`);
    }

    order.status = status;
    await order.save();
    await order.populate([
        { path: "user", select: "username email" },
        { path: "items.seller", select: "username" },
    ]);

    return res.status(200).json({ message: "Order status updated.", order });
});

module.exports = {
    listOrders,
    updateOrderStatus,
    createTestPaymentOrder,
    isTestPaymentsEnabled,
    normalizeShippingAddress,
    normalizeCheckoutItems,
    ORDER_STATUSES,
    STATUS_TRANSITIONS,
};
