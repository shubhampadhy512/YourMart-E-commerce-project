const mongoose = require("mongoose")

const productSchema = new mongoose.Schema(
    {
        storemanId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        productname: {
            type: String,
            required: true,
            trim: true,
        },
        barcode: {
            type: String,
            trim: true,
            default: "",
        },
        category: {
            type: String,
            trim: true,
            default: "Other",
        },
        unit: {
            type: String,
            required: true,
            enum: ["kg", "litre", "packet", "bag", "piece", "box"],
            default: "kg",
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        image: {
            type: String,
            trim: true,
            default: "",
        },
    },
    { timestamps: true }
)

productSchema.index({ storemanId: 1, barcode: 1 })

module.exports = mongoose.model("Product", productSchema)