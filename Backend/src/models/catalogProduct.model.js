const mongoose = require("mongoose");

const catalogProductSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120,
    },
    description: {
        type: String,
        trim: true,
        default: "",
        maxlength: 2000,
    },
    price: {
        type: Number,
        required: true,
        min: 0.01,
    },
    category: {
        type: String,
        trim: true,
        default: "Other",
        maxlength: 100,
    },
    imageUrl: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
    },
    stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
        validate: {
            validator: Number.isInteger,
            message: "Stock must be a whole number.",
        },
    },
    quantityForSale: {
        type: Number,
        min: 0,
        validate: {
            validator: Number.isInteger,
            message: "Quantity for sale must be a whole number.",
        },
    },
    quantitySold: {
        type: Number,
        min: 0,
        default: 0,
        validate: {
            validator: Number.isInteger,
            message: "Quantity sold must be a whole number.",
        },
    },
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
}, { timestamps: true });

catalogProductSchema.index({ category: 1, price: 1 });
catalogProductSchema.index({ name: "text", description: "text" });

module.exports = mongoose.model("CatalogProduct", catalogProductSchema);
