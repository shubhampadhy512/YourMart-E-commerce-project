const mongoose = require("mongoose");
const asyncHandler = require("../utils/asyncHandler.js");
const Category = require("../models/category.model.js");
const CatalogProduct = require("../models/catalogProduct.model.js");

function httpError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const listCategories = asyncHandler(async (req, res) => {
    const [categories, productCategories] = await Promise.all([
        Category.find().sort({ name: 1 }).select("_id name"),
        CatalogProduct.distinct("category", { category: { $nin: ["", null] } }),
    ]);

    const byName = new Map(
        categories.map((category) => [category.name.toLocaleLowerCase("en"), category.toObject()])
    );

    productCategories
        .filter((name) => typeof name === "string" && name.trim())
        .forEach((name) => {
            const trimmedName = name.trim();
            const key = trimmedName.toLocaleLowerCase("en");
            if (!byName.has(key)) byName.set(key, { _id: `catalog-${key}`, name: trimmedName });
        });

    const result = Array.from(byName.values()).sort((left, right) => left.name.localeCompare(right.name));
    return res.status(200).json({ categories: result });
});

const listAdminCategories = asyncHandler(async (req, res) => {
    const categories = await Category.find().sort({ name: 1 }).select("_id name createdAt");
    return res.status(200).json({ categories });
});

const createCategory = asyncHandler(async (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    if (name.length < 2 || name.length > 60) {
        throw httpError(400, "Category name must be between 2 and 60 characters.");
    }

    try {
        const category = await Category.create({ name });
        return res.status(201).json({ message: "Category created.", category });
    } catch (error) {
        if (error.code === 11000) throw httpError(409, "That category already exists.");
        throw error;
    }
});

const updateCategory = asyncHandler(async (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    if (name.length < 2 || name.length > 60) {
        throw httpError(400, "Category name must be between 2 and 60 characters.");
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) throw httpError(400, "Invalid category id.");

    const category = await Category.findById(req.params.id);
    if (!category) throw httpError(404, "Category not found.");

    const previousName = category.name;
    category.name = name;

    try {
        await category.save();
    } catch (error) {
        if (error.code === 11000) throw httpError(409, "That category already exists.");
        throw error;
    }

    if (previousName !== category.name) {
        await CatalogProduct.updateMany(
            { category: new RegExp(`^${escapeRegex(previousName)}$`, "i") },
            { $set: { category: category.name } }
        );
    }

    return res.status(200).json({ message: "Category updated.", category });
});

const deleteCategory = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) throw httpError(400, "Invalid category id.");
    const category = await Category.findById(req.params.id);
    if (!category) throw httpError(404, "Category not found.");

    const assignedProducts = await CatalogProduct.countDocuments({
        category: new RegExp(`^${escapeRegex(category.name)}$`, "i"),
    });
    if (assignedProducts > 0) {
        throw httpError(409, "Move products to another category before deleting this category.");
    }

    await category.deleteOne();
    return res.status(200).json({ message: "Category deleted." });
});

module.exports = {
    listCategories,
    listAdminCategories,
    createCategory,
    updateCategory,
    deleteCategory,
};
