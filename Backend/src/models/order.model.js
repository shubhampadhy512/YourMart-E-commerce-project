const mongoose = require("mongoose");

const shippingAddressSchema = new mongoose.Schema({
    recipientName: { type: String, trim: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 32 },
    street: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    country: { type: String, trim: true, maxlength: 80 },
}, { _id: false });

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
    shippingAddress: {
        type: shippingAddressSchema,
        default: undefined,
    },
    paymentProvider: {
        type: String,
        enum: ["", "razorpay", "test"],
        default: "",
    },
    paymentStatus: {
        type: String,
        enum: ["pending", "paid", "failed", "simulated"],
        default: "pending",
        required: true,
    },
    paymentReference: {
        type: String,
        trim: true,
        default: "",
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
