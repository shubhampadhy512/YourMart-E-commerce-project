const express = require("express");
const VerifyUser = require("../middlewar/authVerifiy.js");
const authorizeRoles = require("../middlewar/authorizeRoles.js");
const {
    listOrders,
    updateOrderStatus,
    createTestPaymentOrder,
} = require("../controllers/order.controller.js");

const router = express.Router();
router.post(
    "/test-checkout",
    VerifyUser,
    authorizeRoles("user", "sales_person"),
    createTestPaymentOrder
);
router.use(VerifyUser, authorizeRoles("admin"));

router.get("/", listOrders);
router.patch("/:id/status", updateOrderStatus);

module.exports = router;
