const express = require("express")
const router = express.Router()
const { registerUser,
    registerVerification,
    loginUser,
    logoutUser,
    refreshAccesstoken,
    FindStoremanOrMerchant,
    resendOtp,
    ResetPassword,
    VerifyOtp,
    Changepass_validateEmail, getMerchantdetails, getUserdetails, UpdateUserData,
    getSalesRoleRequest, createSalesRoleRequest, listSalesRoleRequests,
    markSalesRoleRequestNotificationsRead, reviewSalesRoleRequest
} = require("../controllers/user.controllers.js")

const { Listofmessage, NormalMessageSeen } = require("../controllers/message.js")
const { getProductList, AddProduct, RemoveProduct, UpdateProduct } = require("../controllers/product.js")
const VerifyUser = require("../middlewar/authVerifiy.js")
const authorizeRoles = require("../middlewar/authorizeRoles.js")

router.route("/register").post(registerUser)

router.route("/registerverification").post(registerVerification)

router.route("/login").post(loginUser)

router.route("/logout").post(VerifyUser, logoutUser)

router.route("/refreshacces-token").post(refreshAccesstoken)

router.route("/forgot-password/send-otp").post(Changepass_validateEmail)

router.route("/forgot-password/verify-otp").post(VerifyOtp)

router.route("/forgot-password/reset").post(ResetPassword)

router.route("/resendOtp").post(resendOtp)

router.route("/user").get(VerifyUser, getUserdetails)

router.route("/sales-role-request")
    .get(VerifyUser, authorizeRoles("user"), getSalesRoleRequest)
    .post(VerifyUser, authorizeRoles("user"), createSalesRoleRequest)

router.route("/admin/sales-role-requests")
    .get(VerifyUser, authorizeRoles("admin"), listSalesRoleRequests)

router.route("/admin/sales-role-requests/notifications/read")
    .patch(VerifyUser, authorizeRoles("admin"), markSalesRoleRequestNotificationsRead)

router.route("/admin/sales-role-requests/:userId")
    .patch(VerifyUser, authorizeRoles("admin"), reviewSalesRoleRequest)

router.route("/updateuserdetails").put(VerifyUser, UpdateUserData);

//Notification

router.route("/notification").get(VerifyUser, Listofmessage)

router.route("/handleseenmessage").patch(VerifyUser, NormalMessageSeen)

// Product

router.route("/getallproducts").get(VerifyUser, getProductList)

router.route("/addproduct").post(VerifyUser, AddProduct)

router.route("/deleteproduct/:id").delete(VerifyUser, RemoveProduct);

router.route("/updateproduct/:id").put(VerifyUser, UpdateProduct);

module.exports = router