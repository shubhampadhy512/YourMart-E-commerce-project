const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CatalogProduct",
        default: null,
    },
    name: {
        type: String,
        required: true,
        trim: true,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
        validate: Number.isInteger,
    },
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
}, { _id: false });

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    items: {
        type: [orderItemSchema],
        required: true,
        validate: {
            validator: (items) => items.length > 0,
            message: "An order must contain at least one item.",
        },
    },
    totalAmount: {
        type: Number,
        required: true,
        min: 0,
    },
    razorpayOrderId: {
        type: String,
        trim: true,
        default: "",
    },
    razorpayPaymentId: {
        type: String,
        trim: true,
        default: "",
    },
    status: {
        type: String,
        enum: ["placed", "shipped", "delivered", "cancelled"],
        default: "placed",
        required: true,
        index: true,
    },
}, { timestamps: true });

orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
