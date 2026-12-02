const mongoose = require("mongoose")
const jwt = require("jsonwebtoken")
const bcrypt = require("bcryptjs");

const salesRoleRequestSchema = new mongoose.Schema({
    status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        required: true,
    },
    businessName: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 60,
    },
    productCategory: {
        type: String,
        enum: ["", "Electronics", "Fashion", "Home", "Beauty", "Sports", "Books", "Toys", "Food & Grocery", "Other"],
        default: "",
    },
    message: {
        type: String,
        trim: true,
        maxlength: 300,
        default: "",
    },
    contactPhone: {
        type: String,
        trim: true,
        maxlength: 32,
        default: "",
    },
    agreedToSellerGuidelines: {
        type: Boolean,
        required: true,
        validate: {
            validator: (value) => value === true,
            message: "Seller guidelines must be accepted.",
        },
    },
    requestedAt: {
        type: Date,
        required: true,
    },
    reviewedAt: {
        type: Date,
        default: null,
    },
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
    reviewNote: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
    },
}, { _id: false });

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true
    },
    storename: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    phonenumber: {
        type: String,
        required: true
    },
    addresses: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["admin", "sales_person", "user"],
        default: "user"
    },
    isBlocked: {
        type: Boolean,
        default: false,
    },
    salesRoleRequest: {
        type: salesRoleRequestSchema,
        default: undefined,
    },
    refreshToken: {
        type: String
    }
}, { timestamps: true });

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 10)
});

userSchema.methods.isPasswordMatch = async function (password) {
    return await bcrypt.compare(password, this.password)
}

userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            username: this.username,
            email: this.email
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}
userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}
module.exports = mongoose.model("User", userSchema);