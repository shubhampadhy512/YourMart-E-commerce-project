const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const asyncHandler = require("../utils/asyncHandler.js")
const User = require("../models/user.model.js")
const { sendOtp } = require("../utils/sendotp.js");
const OtpSchema = require("../models/OtpSchema.js");
const Notification = require("../models/notification.js");

// One cookie options object used everywhere (set + clear must match)
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
};

const generateAccessandRefreshToken = async (userId) => {
    const user = await User.findById(userId);
    if (!user) {
        throw new Error("User not found while generating tokens");
    }

    const accessToken = user.generateAccessToken()
    const refreshToken = user.generateRefreshToken()

    user.refreshToken = refreshToken
    await user.save({ validateBeforeSave: false })

    return { accessToken, refreshToken }
}

const registerUser = asyncHandler(async (req, res, next) => {
    // Get all field which required are provided by user 

    const { username, email } = req.body

    if ([username, email].some(data => !data || data?.trim() === "")) {
        return res.status(400).json({
            message: "All fields are required"
        })
    }

    // Check that user which registrating is already exist or not

    const userExist = await User.findOne({
        $or: [{ username }, { email }]
    })

    if (userExist) {
        return res.status(409).json({
            message: "User already exist"
        })
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const sendotp = await sendOtp(email, username, otp);

    if (!sendotp?.accepted?.length) {
        return res.status(502).json({
            message: "Could not send OTP email"
        });
    }

    // Remove any old OTP for this email so only one record exists
    await OtpSchema.deleteMany({ email: email })

    const createotp = await OtpSchema.create({
        email: email,
        otpHash: otp,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000)
    })

    if (!createotp) {
        return res.status(500).json({
            message: "Otp not send Retry"
        })
    }
    return res.status(201).json({
        message: "Check your E-Mail"
    })
})

const resendOtp = asyncHandler(async (req, res) => {
    const { email, username } = req.body

    // Check the record first, so we don't send an email for nothing
    const otpRecord = await OtpSchema.findOne({ email });

    if (!otpRecord) {
        return res.status(404).json({
            message: "OTP record not found"
        });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const sendotp = await sendOtp(email, username, otp);

    if (!sendotp?.accepted?.length) {
        return res.status(502).json({
            message: "Could not send OTP email"
        });
    }

    otpRecord.otpHash = otp;
    otpRecord.expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await otpRecord.save();

    return res.status(201).json({
        message: "Check your E-Mail"
    })
})

const registerVerification = asyncHandler(async (req, res, next) => {
    // check the otp verification 
    const { username, email, phonenumber, password, addresses, otp, role, storename } = req.body
    const registrationRole = role || "user"
    const supportedRoles = ["admin", "sales_person", "user"]

    if (!supportedRoles.includes(registrationRole)) {
        return res.status(400).json({
            message: "Invalid role"
        })
    }

    if (registrationRole === "admin" || registrationRole === "sales_person") {
        return res.status(403).json({
            message: "Admin and Sales Person accounts must be assigned by an administrator"
        })
    }

    if (!otp) {
        return res.status(400).json({
            message: "Fill up all box"
        })
    }

    //check time 
    const record = await OtpSchema.findOne({ email: email })
    if (!record || record.expiresAt < new Date()) {
        if (record) await OtpSchema.deleteOne({ _id: record._id });
        return res.status(400).json({
            message: "OTP expired. Please request a new one."
        });
    }
    //check attempts
    if (record.attempts <= 1) {
        await OtpSchema.deleteOne({ _id: record._id });
        return res.status(429).json({
            message: "Too many attempt"
        })
    }

    //check otp
    const matchOtp = await record.isOtpMatch(otp)

    if (!matchOtp) {
        record.attempts -= 1;
        await record.save()
        return res.status(405).json({
            message: "Incorrect Otp"
        })
    }


    // All test cases is verfied then create new user in mongo db

    const user = await User.create({
        username: username,
        email,
        storename,
        phonenumber,
        role: registrationRole,
        addresses,
        password
    })

    // OTP is used, remove it
    await OtpSchema.deleteMany({ email: email })

    const newuser = await User.findById(user._id).select("-password -refreshToken")

    return res.status(201).json({
        message: "User registered successfully",
        user: {
            _id: newuser._id,
            username: newuser.username,
            email: newuser.email,
            addresses: newuser.addresses,
            role: newuser.role,
            storename: newuser.storename,
            phonenumber: newuser.phonenumber
        }

    })

})

const loginUser = asyncHandler(async (req, res, next) => {
    const { username, email, password } = req.body || {}
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : ""
    const normalizedUsername = typeof username === "string" ? username.trim() : ""
    const query = normalizedEmail
        ? { email: normalizedEmail }
        : normalizedUsername
            ? { username: normalizedUsername }
            : null

    if (!query || typeof password !== "string" || !password) {
        return res.status(400).json({
            message: "Email or username and password are required"
        })
    }

    const finduser = await User.findOne(query)
    const isPassword = finduser
        ? await finduser.isPasswordMatch(password)
        : false

    if (!isPassword) {
        return res.status(401).json({
            message: "Invalid email/username or password"
        })
    }

    if (finduser.isBlocked) {
        return res.status(403).json({
            message: "This account has been blocked. Contact an administrator."
        })
    }

    const { accessToken, refreshToken } = await generateAccessandRefreshToken(finduser._id)

    const loggedUser = await User.findById(finduser._id)
        .select("_id username email role storename phonenumber addresses")

    return res.status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json({
            port: 200,
            user: loggedUser,
            message: "User logged in successfully"
        })
})

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        { $unset: { refreshToken: 1 } },
        { returnDocument: 'after' }
    )

    return res.status(200)
        .clearCookie("accessToken", cookieOptions)
        .clearCookie("refreshToken", cookieOptions)
        .json({
            message: "User Logged Out!!"
        })

})

const refreshAccesstoken = asyncHandler(async (req, res, next) => {

    const token = req.cookies?.refreshToken || req.body.refreshToken
    if (!token) {
        return res.status(401).json({
            message: 'Unauthorized refreshtoken'
        })
    }

    try {
        const decode = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET)

        const user = await User.findById(decode?._id)

        if (!user) {
            return res.status(401).json({
                message: "Invalid refresh token"
            })
        }

        if (token !== user?.refreshToken) {
            return res.status(401).json({
                message: "Refresh Token is expired"
            })
        }

        const { accessToken, refreshToken } = await generateAccessandRefreshToken(user._id)

        return res.status(200)
            .cookie("accessToken", accessToken, cookieOptions)
            .cookie("refreshToken", refreshToken, cookieOptions)
            .json({
                port: 200,
                accessToken,
                refreshToken,
                message: "User logged in successfully"
            })
    } catch (error) {
        return res.status(401).json({
            message: 'New refresh token is not generate'
        })
    }
})

const Changepass_validateEmail = asyncHandler(async (req, res) => {

    const { email, role } = req.body

    if (!email || !role) {
        return res.status(400).json({
            message: 'All field require'
        })
    }

    const user = await User.findOne({ email: email })

    if (!user) {
        return res.status(400).json({
            message: 'User not found in this email'
        })
    }

    if (role !== user.role) {
        return res.status(401).json({
            message: `This Email_Id is not register for this ${role}`
        })
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const sendotp = await sendOtp(email, user.username, otp);

    if (!sendotp?.accepted?.length) {
        return res.status(502).json({
            message: "Could not send OTP email"
        });
    }

    // Remove any old OTP for this email so only one record exists
    await OtpSchema.deleteMany({ email: email })

    const createotp = await OtpSchema.create({
        email: email,
        otpHash: otp,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000)
    })

    if (!createotp) {
        return res.status(500).json({
            message: "Otp not send Retry"
        })
    }
    return res.status(201).json({
        message: "Check your E-Mail"
    })


})

const VerifyOtp = asyncHandler(async (req, res) => {
    const { otp, email } = req.body

    if (!otp) {
        return res.status(400).json({
            message: "Fill up all box"
        })
    }

    //check time 
    const record = await OtpSchema.findOne({ email: email })
    if (!record || record.expiresAt < new Date()) {
        if (record) await OtpSchema.deleteOne({ _id: record._id });
        return res.status(400).json({
            message: "OTP expired. Please request a new one."
        });
    }
    //check attempts
    if (record.attempts <= 1) {
        await OtpSchema.deleteOne({ _id: record._id });
        return res.status(429).json({
            message: "Too many attempt"
        })
    }

    //check otp
    const matchOtp = await record.isOtpMatch(otp)

    if (!matchOtp) {
        record.attempts -= 1;
        await record.save()
        return res.status(405).json({
            message: "Incorrect Otp"
        })
    }

    return res.status(200).json({
        message: "Otp verified"
    })

})

const ResetPassword = asyncHandler(async (req, res) => {
    const { email, newPassword } = req.body

    if (!email || !newPassword) {
        return res.status(400).json({
            message: "Email and new password are required"
        });
    }

    const user = await User.findOne({ email: email })


    if (!user) {
        return res.status(401).json({
            message: 'User not found'
        })
    }

    const checkoldpassword = await user.isPasswordMatch(newPassword)

    if (checkoldpassword) {
        return res.status(401).json({
            message: "New password is same to Old password"
        })
    }


    user.password = newPassword
    await user.save({ validateBeforeSave: false })

    return res.status(200).json({
        message: "Changed your password Successfully"
    })
})

const getUserdetails = asyncHandler(async (req, res) => {
    const { _id } = req.user

    if (!_id) {
        return res.status(400).json({
            message: 'User not found'
        })
    }
    const user = await User.findById(_id).select("-password -refreshToken")

    return res.status(200).json({
        message: 'This details',
        body: user
    })
})

function normalizeUserDetails(details, currentStoreName = "") {
    const invalid = (message) => {
        const error = new Error(message);
        error.statusCode = 400;
        return error;
    };

    if (!details || typeof details !== "object" || Array.isArray(details)) {
        throw invalid("Enter your account details.");
    }

    const username = typeof details.username === "string" ? details.username.trim() : "";
    const phonenumber = typeof details.phonenumber === "string" ? details.phonenumber.trim() : "";
    const addresses = typeof details.addresses === "string" ? details.addresses.trim() : "";
    const storename = details.storename === undefined
        ? String(currentStoreName || "").trim()
        : typeof details.storename === "string"
            ? details.storename.trim()
            : null;

    if (!username || username.length > 120) {
        throw invalid("Your name is required and must be 120 characters or fewer.");
    }
    if (!addresses || addresses.length > 500) {
        throw invalid("Your address is required and must be 500 characters or fewer.");
    }
    if (!/^[+()\d\s-]+$/.test(phonenumber) || phonenumber.replace(/\D/g, "").length < 7 || phonenumber.length > 32) {
        throw invalid("Enter a valid phone number (up to 32 characters).");
    }
    if (storename === null || storename.length > 80) {
        throw invalid("Store name must be 80 characters or fewer.");
    }

    return { username, phonenumber, addresses, storename };
}

const UpdateUserData = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("-password -refreshToken");
    if (!user) {
        return res.status(404).json({ message: "Account not found." });
    }

    const details = normalizeUserDetails(req.body, user.storename);
    const unchanged = user.username === details.username
        && user.phonenumber === details.phonenumber
        && user.addresses === details.addresses
        && (user.storename || "") === details.storename;
    if (unchanged) {
        return res.status(200).json({
            message: "Your account details are already up to date.",
            user,
        });
    }

    Object.assign(user, details);
    await user.save();

    return res.status(200).json({
        message: "Your account details were updated.",
        user,
    });
});

const getSalesRoleRequest = asyncHandler(async (req, res) => {
    return res.status(200).json({
        request: req.user.salesRoleRequest || null,
    });
});

const createSalesRoleRequest = asyncHandler(async (req, res) => {
    const {
        businessName,
        productCategory = "",
        message = "",
        contactPhone = "",
        agreedToSellerGuidelines,
    } = req.body || {};
    const normalizedBusinessName = typeof businessName === "string" ? businessName.trim() : "";
    const allowedCategories = [
        "",
        "Electronics",
        "Fashion",
        "Home",
        "Beauty",
        "Sports",
        "Books",
        "Toys",
        "Food & Grocery",
        "Other",
    ];

    if (normalizedBusinessName.length < 3 || normalizedBusinessName.length > 60) {
        return res.status(400).json({
            message: "Shop or business name must be between 3 and 60 characters.",
        });
    }
    if (typeof productCategory !== "string" || !allowedCategories.includes(productCategory)) {
        return res.status(400).json({ message: "Choose a valid product category." });
    }
    if (typeof message !== "string" || message.length > 300) {
        return res.status(400).json({
            message: "Reason for selling must be 300 characters or fewer.",
        });
    }
    if (typeof contactPhone !== "string" || contactPhone.length > 32) {
        return res.status(400).json({
            message: "Contact phone must be 32 characters or fewer.",
        });
    }
    if (agreedToSellerGuidelines !== true) {
        return res.status(400).json({
            message: "You must agree to the seller guidelines before submitting.",
        });
    }

    const admins = await User.find({ role: "admin" }).select("_id").lean();
    if (admins.length === 0) {
        return res.status(503).json({
            message: "No administrator is available to receive seller access requests.",
        });
    }

    const request = {
        status: "pending",
        businessName: normalizedBusinessName,
        productCategory,
        message: message.trim(),
        contactPhone: contactPhone.trim(),
        agreedToSellerGuidelines: true,
        requestedAt: new Date(),
        reviewedAt: null,
        reviewedBy: null,
        reviewNote: "",
    };
    const user = await User.findOneAndUpdate(
        {
            _id: req.user._id,
            role: "user",
            "salesRoleRequest.status": { $ne: "pending" },
        },
        { $set: { salesRoleRequest: request } },
        { new: true, runValidators: true }
    ).select("_id salesRoleRequest");

    if (!user) {
        const currentUser = await User.findById(req.user._id).select("role salesRoleRequest.status");
        if (!currentUser) {
            return res.status(404).json({ message: "Account not found." });
        }
        if (currentUser.role !== "user") {
            return res.status(409).json({ message: "Only customer accounts can request seller access." });
        }
        return res.status(409).json({ message: "You already have a pending seller access request." });
    }

    try {
        await Notification.insertMany(admins.map((admin) => ({
            senderId: req.user._id,
            sendername: req.user.username,
            receiverId: admin._id,
            message: `${req.user.username} requested seller access.`,
            type: "SalesRoleRequest",
            isRead: false,
        })));
    } catch (error) {
        const notificationError = new Error(
            "The seller access request was saved, but its admin notification could not be created."
        );
        notificationError.statusCode = 500;
        notificationError.cause = error;
        throw notificationError;
    }

    return res.status(201).json({
        message: "Seller access request sent to the admin.",
        request: user.salesRoleRequest,
    });
});

const listSalesRoleRequests = asyncHandler(async (req, res) => {
    const status = req.query.status || "pending";
    if (!["pending", "approved", "rejected", "all"].includes(status)) {
        return res.status(400).json({
            message: "Status must be pending, approved, rejected, or all.",
        });
    }

    const filter = status === "all"
        ? { "salesRoleRequest.status": { $in: ["pending", "approved", "rejected"] } }
        : { "salesRoleRequest.status": status };
    const accounts = await User.find(filter)
        .select("_id username email role salesRoleRequest")
        .sort({ "salesRoleRequest.requestedAt": 1 })
        .lean();

    return res.status(200).json({
        requests: accounts.map((account) => ({
            userId: account._id,
            username: account.username,
            email: account.email,
            role: account.role,
            ...account.salesRoleRequest,
        })),
    });
});

const markSalesRoleRequestNotificationsRead = asyncHandler(async (req, res) => {
    const result = await Notification.updateMany(
        {
            receiverId: req.user._id,
            type: "SalesRoleRequest",
            isRead: false,
        },
        { $set: { isRead: true } }
    );

    return res.status(200).json({
        message: "Seller access notifications marked as read.",
        modifiedCount: result.modifiedCount,
    });
});

const reviewSalesRoleRequest = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ message: "Invalid account id." });
    }

    const { decision, reviewNote = "" } = req.body || {};
    if (!["approve", "reject"].includes(decision)) {
        return res.status(400).json({ message: "Decision must be approve or reject." });
    }
    if (typeof reviewNote !== "string" || reviewNote.length > 500) {
        return res.status(400).json({ message: "Review note must be 500 characters or fewer." });
    }

    const nextStatus = decision === "approve" ? "approved" : "rejected";
    const update = {
        "salesRoleRequest.status": nextStatus,
        "salesRoleRequest.reviewedAt": new Date(),
        "salesRoleRequest.reviewedBy": req.user._id,
        "salesRoleRequest.reviewNote": reviewNote.trim(),
    };
    if (decision === "approve") update.role = "sales_person";

    const account = await User.findOneAndUpdate(
        {
            _id: userId,
            role: "user",
            "salesRoleRequest.status": "pending",
        },
        { $set: update },
        { new: true, runValidators: true }
    ).select("_id username email role salesRoleRequest");

    if (!account) {
        const existingAccount = await User.findById(userId).select("_id role salesRoleRequest.status");
        if (!existingAccount) {
            return res.status(404).json({ message: "Account not found." });
        }
        return res.status(409).json({ message: "This account has no pending seller access request." });
    }

    return res.status(200).json({
        message: decision === "approve"
            ? "Seller access approved."
            : "Seller access request rejected.",
        user: {
            id: account._id,
            username: account.username,
            email: account.email,
            role: account.role,
        },
        request: account.salesRoleRequest,
    });
});


module.exports = {
    registerUser,
    registerVerification,
    loginUser,
    logoutUser,
    refreshAccesstoken,
    resendOtp,
    ResetPassword,
    Changepass_validateEmail,
    VerifyOtp,
    getUserdetails,
    UpdateUserData,
    normalizeUserDetails,
    getSalesRoleRequest,
    createSalesRoleRequest,
    listSalesRoleRequests,
    markSalesRoleRequestNotificationsRead,
    reviewSalesRoleRequest,
}