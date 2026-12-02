const express = require("express");
const { listCategories } = require("../controllers/category.controller.js");

const router = express.Router();
router.get("/", listCategories);

module.exports = router;
