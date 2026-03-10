const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

router.get("/login", authController.showLogin);
router.post("/login", authController.loginUser);

router.get("/vendor-register", authController.showVendorRegister);
router.post("/vendor-register", authController.registerVendor);

router.get("/admin-dashboard", authController.adminDashboard);
router.get("/vendor-dashboard", authController.vendorDashboard);

router.get("/logout", authController.logoutUser);

module.exports = router;