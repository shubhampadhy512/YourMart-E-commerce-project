const express = require("express");
const VerifyUser = require("../middlewar/authVerifiy.js");
const authorizeRoles = require("../middlewar/authorizeRoles.js");
const {
    getAdminStats,
    listAdminUsers,
    updateUserRole,
    setUserBlocked,
    deleteUser,
} = require("../controllers/admin.controller.js");
const {
    listAdminCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} = require("../controllers/category.controller.js");

const router = express.Router();
router.use(VerifyUser, authorizeRoles("admin"));

router.get("/stats", getAdminStats);
router.get("/users", listAdminUsers);
router.patch("/users/:id/role", updateUserRole);
router.patch("/users/:id/blocked", setUserBlocked);
router.delete("/users/:id", deleteUser);
router.get("/categories", listAdminCategories);
router.post("/categories", createCategory);
router.patch("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

module.exports = router;
