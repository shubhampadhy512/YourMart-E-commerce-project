const mongoose = require("mongoose");
const asyncHandler = require("../utils/asyncHandler.js");
const Order = require("../models/order.model.js");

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

module.exports = { listOrders, updateOrderStatus, ORDER_STATUSES, STATUS_TRANSITIONS };
