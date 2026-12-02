const mongoose = require("mongoose");
const asyncHandler = require("../utils/asyncHandler.js");
const User = require("../models/user.model.js");
const Order = require("../models/order.model.js");
const CatalogProduct = require("../models/catalogProduct.model.js");
const AdminActivity = require("../models/adminActivity.model.js");

const ALLOWED_ROLES = ["user", "sales_person", "admin"];
const SALES_STATUSES = ["placed", "shipped", "delivered"];

function httpError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function lastSixMonths() {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
        const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
        return {
            date,
            period: date.toISOString().slice(0, 7),
        };
    });
}

const getAdminStats = asyncHandler(async (req, res) => {
    const months = lastSixMonths();
    const since = months[0].date;
    const salesFilter = { status: { $in: SALES_STATUSES } };

    const [
        salesResult,
        totalOrders,
        totalUsers,
        totalProducts,
        monthlySales,
        recentOrders,
        topProducts,
        salesBySeller,
        lowStockProducts,
        activityEntries,
    ] = await Promise.all([
        Order.aggregate([
            { $match: salesFilter },
            { $group: { _id: null, total: { $sum: "$totalAmount" } } },
        ]),
        Order.countDocuments(),
        User.countDocuments(),
        CatalogProduct.countDocuments(),
        Order.aggregate([
            { $match: { ...salesFilter, createdAt: { $gte: since } } },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                    sales: { $sum: "$totalAmount" },
                },
            },
            { $sort: { _id: 1 } },
        ]),
        Order.find().sort({ createdAt: -1 }).limit(5).populate("user", "username email"),
        Order.aggregate([
            { $match: salesFilter },
            { $unwind: "$items" },
            {
                $group: {
                    _id: { product: "$items.product", name: "$items.name" },
                    quantitySold: { $sum: "$items.quantity" },
                    revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
                },
            },
            { $sort: { quantitySold: -1, revenue: -1 } },
            { $limit: 5 },
            {
                $project: {
                    _id: 0,
                    productId: "$_id.product",
                    name: "$_id.name",
                    quantitySold: 1,
                    revenue: 1,
                },
            },
        ]),
        Order.aggregate([
            { $match: salesFilter },
            { $unwind: "$items" },
            { $match: { "items.seller": { $ne: null } } },
            {
                $group: {
                    _id: "$items.seller",
                    revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
                    quantitySold: { $sum: "$items.quantity" },
                },
            },
            { $sort: { revenue: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "seller",
                },
            },
            { $unwind: { path: "$seller", preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    _id: 0,
                    sellerId: "$_id",
                    name: { $ifNull: ["$seller.username", "Former seller"] },
                    revenue: 1,
                    quantitySold: 1,
                },
            },
        ]),
        CatalogProduct.find({ stock: { $lt: 5 } })
            .sort({ stock: 1, name: 1 })
            .limit(10)
            .select("name stock category")
            .populate("seller", "username"),
        AdminActivity.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .populate("actor", "username")
            .populate("target", "username"),
    ]);

    const salesByPeriod = new Map(monthlySales.map((item) => [item._id, item.sales]));
    const salesOverTime = months.map(({ period }) => ({
        period,
        sales: salesByPeriod.get(period) || 0,
    }));

    return res.status(200).json({
        stats: {
            totalSales: salesResult[0]?.total || 0,
            totalOrders,
            totalUsers,
            totalProducts,
        },
        salesOverTime,
        recentOrders,
        topProducts,
        salesBySeller,
        lowStockProducts,
        activityLog: activityEntries.map((entry) => ({
            actorName: entry.actor?.username || "Unknown admin",
            targetName: entry.target?.username || "Unknown user",
            fromRole: entry.fromRole,
            toRole: entry.toRole,
            createdAt: entry.createdAt,
        })),
    });
});

const listAdminUsers = asyncHandler(async (req, res) => {
    const { search = "", role = "" } = req.query;
    if (typeof search !== "string" || search.length > 100) {
        throw httpError(400, "Search must be 100 characters or fewer.");
    }
    if (role && !ALLOWED_ROLES.includes(role)) {
        throw httpError(400, "Select a valid user role.");
    }

    const filter = {};
    if (role) filter.role = role;
    if (search.trim()) {
        const pattern = new RegExp(escapeRegex(search.trim()), "i");
        filter.$or = [{ username: pattern }, { email: pattern }];
    }

    const users = await User.find(filter)
        .sort({ createdAt: -1 })
        .select("_id username email role isBlocked createdAt");

    return res.status(200).json({ users });
});

const updateUserRole = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) throw httpError(400, "Invalid user id.");
    if (!ALLOWED_ROLES.includes(role)) throw httpError(400, "Select a valid user role.");
    if (id === req.user._id.toString()) {
        throw httpError(403, "You cannot change your own role.");
    }

    const user = await User.findById(id);
    if (!user) throw httpError(404, "User not found.");

    const fromRole = user.role;
    user.role = role;
    await user.save();

    if (fromRole !== role) {
        await AdminActivity.create({
            actor: req.user._id,
            target: user._id,
            action: "role_changed",
            fromRole,
            toRole: role,
        });
    }

    return res.status(200).json({
        message: "User role updated.",
        user: {
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            isBlocked: user.isBlocked,
            createdAt: user.createdAt,
        },
    });
});

const setUserBlocked = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { blocked } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) throw httpError(400, "Invalid user id.");
    if (typeof blocked !== "boolean") throw httpError(400, "Blocked must be true or false.");
    if (id === req.user._id.toString()) throw httpError(403, "You cannot block or unblock your own account.");

    const user = await User.findById(id);
    if (!user) throw httpError(404, "User not found.");
    if (user.role === "admin" && blocked) throw httpError(403, "Administrator accounts cannot be blocked.");

    user.isBlocked = blocked;
    await user.save();

    return res.status(200).json({
        message: blocked ? "User blocked." : "User unblocked.",
        user: {
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            isBlocked: user.isBlocked,
            createdAt: user.createdAt,
        },
    });
});

const deleteUser = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) throw httpError(400, "Invalid user id.");
    if (id === req.user._id.toString()) throw httpError(403, "You cannot delete your own account.");

    const user = await User.findById(id);
    if (!user) throw httpError(404, "User not found.");
    if (user.role === "admin") throw httpError(403, "Administrator accounts cannot be deleted.");

    await CatalogProduct.deleteMany({ seller: user._id });
    await user.deleteOne();

    return res.status(200).json({ message: "User deleted successfully." });
});

module.exports = {
    getAdminStats,
    listAdminUsers,
    updateUserRole,
    setUserBlocked,
    deleteUser,
};
