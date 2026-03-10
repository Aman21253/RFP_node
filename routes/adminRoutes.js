const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { isAdmin } = require("../middleware/authMiddleware");

router.get("/dashboard", isAdmin, adminController.dashboard);

router.get("/vendors", isAdmin, adminController.vendorList);
router.post("/vendors/:id/toggle", isAdmin, adminController.toggleVendorStatus);

router.get("/categories", isAdmin, adminController.categoryPage);
router.post("/categories/add", isAdmin, adminController.addCategory);
router.post("/categories/:id/toggle", isAdmin, adminController.toggleCategory);

router.get("/rfps", isAdmin, adminController.rfpPage);
router.get("/rfps/create", isAdmin, adminController.showSelectCategoryPage);
router.post("/rfps/create", isAdmin, adminController.redirectToCreateRfpForm);
router.get("/rfps/create/form", isAdmin, adminController.showCreateRfpForm);
router.post("/rfps/create/form", isAdmin, adminController.createRfpWithVendors);

router.get("/reports", isAdmin, adminController.reportsPage);

module.exports = router;