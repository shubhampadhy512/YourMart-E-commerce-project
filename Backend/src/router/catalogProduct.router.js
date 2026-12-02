const express = require("express");
const multer = require("multer");
const {
    listProducts,
    listMyProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
} = require("../controllers/catalogProduct.controller.js");
const VerifyUser = require("../middlewar/authVerifiy.js");
const authorizeRoles = require("../middlewar/authorizeRoles.js");

const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter(req, file, callback) {
        if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.mimetype)) {
            const error = new Error("Upload a JPEG, PNG, WebP, or AVIF image.");
            error.statusCode = 400;
            return callback(error);
        }
        return callback(null, true);
    },
});

function uploadProductImage(req, res, next) {
    upload.single("image")(req, res, (error) => {
        if (!error) return next();

        const statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : error.statusCode || 400;
        const message = error.code === "LIMIT_FILE_SIZE"
            ? "Image must be 5 MB or smaller."
            : error.message;
        return res.status(statusCode).json({ message });
    });
}

router.get("/", listProducts);
router.get("/mine", VerifyUser, authorizeRoles("sales"), listMyProducts);
router.get("/:id", getProduct);
router.post("/", VerifyUser, authorizeRoles("admin", "sales"), uploadProductImage, createProduct);
router.put("/:id", VerifyUser, authorizeRoles("admin", "sales"), uploadProductImage, updateProduct);
router.delete("/:id", VerifyUser, authorizeRoles("admin", "sales"), deleteProduct);

module.exports = router;
