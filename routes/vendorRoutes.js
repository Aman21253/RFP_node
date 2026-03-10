const express = require("express");
const router = express.Router();
const vendorController = require("../controllers/vendorController");
const { isVendor } = require("../middleware/authMiddleware");

router.get("/dashboard", isVendor, vendorController.dashboard);
router.get("/rfps", isVendor, vendorController.rfpList);
router.get("/rfp/:id/apply", isVendor, vendorController.applyQuotePage);
router.post("/rfp/:id/apply", isVendor, vendorController.submitQuote);
router.get("/quotes", isVendor, vendorController.myQuotes);

module.exports = router;