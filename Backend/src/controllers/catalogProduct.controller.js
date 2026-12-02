const mongoose = require("mongoose");
const CatalogProduct = require("../models/catalogProduct.model.js");
const asyncHandler = require("../utils/asyncHandler.js");
const { uploadImageBuffer } = require("../config/cloudinary.js");

const DEFAULT_PAGE_SIZE = 24;
const MAX_PAGE_SIZE = 100;

function httpError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function hasField(object, field) {
    return Object.prototype.hasOwnProperty.call(object, field);
}

function parseProductFields(body, partial = false) {
    const fields = {};

    if (!partial || hasField(body, "name")) {
        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (!name || name.length > 120) {
            throw httpError(400, "Product name is required and must be 120 characters or fewer.");
        }
        fields.name = name;
    }

    if (!partial || hasField(body, "description")) {
        const description = body.description === undefined ? "" : body.description;
        if (typeof description !== "string" || description.length > 2000) {
            throw httpError(400, "Description must be 2000 characters or fewer.");
        }
        fields.description = description.trim();
    }

    if (!partial || hasField(body, "price")) {
        const price = Number(body.price);
        if (!Number.isFinite(price) || price <= 0) {
            throw httpError(400, "Price must be a number greater than zero.");
        }
        fields.price = price;
    }

    if (!partial || hasField(body, "category")) {
        const category = body.category === undefined ? "Other" : body.category;
        if (typeof category !== "string" || category.trim().length > 100) {
            throw httpError(400, "Category must be 100 characters or fewer.");
        }
        fields.category = category.trim() || "Other";
    }

    if (!partial || hasField(body, "quantityForSale") || hasField(body, "stock")) {
        const quantityValue = body.quantityForSale !== undefined ? body.quantityForSale : body.stock;
        const quantityForSale = Number(quantityValue);
        if (!Number.isInteger(quantityForSale) || quantityForSale < 0) {
            throw httpError(400, "Quantity for sale must be a non-negative whole number.");
        }
        fields.quantityForSale = quantityForSale;
        fields.stock = quantityForSale;
    }

    return fields;
}

function parseQueryNumber(value, name) {
    if (value === undefined) return undefined;
    if (typeof value !== "string" || value.trim() === "") {
        throw httpError(400, `${name} must be a non-negative number.`);
    }

    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) {
        throw httpError(400, `${name} must be a non-negative number.`);
    }
    return number;
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function productAccessFilter(req) {
    return req.user.role === "admin" ? {} : { seller: req.user._id };
}

const listProducts = asyncHandler(async (req, res) => {
    const { keyword, category } = req.query;
    if (keyword !== undefined && (typeof keyword !== "string" || keyword.length > 100)) {
        throw httpError(400, "Keyword must be 100 characters or fewer.");
    }
    if (category !== undefined && (typeof category !== "string" || category.length > 100)) {
        throw httpError(400, "Category must be 100 characters or fewer.");
    }

    const minPrice = parseQueryNumber(req.query.minPrice, "minPrice");
    const maxPrice = parseQueryNumber(req.query.maxPrice, "maxPrice");
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
        throw httpError(400, "minPrice cannot be greater than maxPrice.");
    }

    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const pageSize = req.query.limit === undefined ? DEFAULT_PAGE_SIZE : Number(req.query.limit);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
        throw httpError(400, `Page must be positive and limit must be between 1 and ${MAX_PAGE_SIZE}.`);
    }

    const filter = {};
    if (keyword?.trim()) {
        const search = new RegExp(escapeRegex(keyword.trim()), "i");
        filter.$or = [{ name: search }, { description: search }, { category: search }];
    }
    if (category?.trim()) {
        filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
        filter.price = {};
        if (minPrice !== undefined) filter.price.$gte = minPrice;
        if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    const [products, total] = await Promise.all([
        CatalogProduct.find(filter)
            .populate("seller", "username")
            .sort({ createdAt: -1 })
            .skip((page - 1) * pageSize)
            .limit(pageSize),
        CatalogProduct.countDocuments(filter),
    ]);

    return res.status(200).json({
        message: "Products retrieved successfully.",
        products,
        pagination: {
            page,
            limit: pageSize,
            total,
            pages: Math.ceil(total / pageSize),
        },
    });
});

const listMyProducts = asyncHandler(async (req, res) => {
    const products = await CatalogProduct.find({ seller: req.user._id })
        .sort({ createdAt: -1 });

    return res.status(200).json({
        message: "Your products were retrieved successfully.",
        products,
    });
});

const getProduct = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw httpError(400, "Invalid product id.");
    }

    const product = await CatalogProduct.findById(req.params.id).populate("seller", "username");
    if (!product) throw httpError(404, "Product not found.");

    return res.status(200).json({ message: "Product retrieved successfully.", product });
});

const createProduct = asyncHandler(async (req, res) => {
    const fields = parseProductFields(req.body);
    if (!req.file) throw httpError(400, "A product image is required.");

    const image = await uploadImageBuffer(req.file.buffer);
    fields.imageUrl = image.url;

    const product = await CatalogProduct.create({
        ...fields,
        seller: req.user._id,
    });

    return res.status(201).json({ message: "Product created successfully.", product });
});

const updateProduct = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw httpError(400, "Invalid product id.");
    }

    const fields = parseProductFields(req.body, true);
    if (req.file) {
        const image = await uploadImageBuffer(req.file.buffer);
        fields.imageUrl = image.url;
    }
    if (Object.keys(fields).length === 0) {
        throw httpError(400, "Provide at least one product field to update.");
    }

    const product = await CatalogProduct.findOne({
        _id: req.params.id,
        ...productAccessFilter(req),
    });
    if (!product) throw httpError(404, "Product not found.");
    if (!product.imageUrl && !fields.imageUrl) {
        throw httpError(400, "A product image is required.");
    }

    if (fields.quantityForSale !== undefined) {
        const quantitySold = product.quantitySold || 0;
        if (fields.quantityForSale < quantitySold) {
            throw httpError(400, "Quantity for sale cannot be lower than the quantity already sold.");
        }
        fields.stock = fields.quantityForSale - quantitySold;
    }

    Object.assign(product, fields);
    await product.save();

    return res.status(200).json({ message: "Product updated successfully.", product });
});

const deleteProduct = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw httpError(400, "Invalid product id.");
    }

    const product = await CatalogProduct.findOneAndDelete({
        _id: req.params.id,
        ...productAccessFilter(req),
    });
    if (!product) throw httpError(404, "Product not found.");

    return res.status(200).json({ message: "Product deleted successfully." });
});

module.exports = {
    listProducts,
    listMyProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    productAccessFilter,
};
