const bcrypt = require("bcryptjs");
const db = require("../config/db");

// LOGIN PAGE
exports.showLogin = (req, res) => {
    res.render("auth/login", { error: null });
};

// VENDOR REGISTER PAGE
exports.showVendorRegister = (req, res) => {
    db.query(
        "SELECT * FROM categories WHERE status='ACTIVE' ORDER BY name ASC",
        (err, categories) => {
            if (err) {
                return res.render("auth/vendor-register", {
                    error: "Unable to load categories.",
                    success: null,
                    categories: [],
                });
            }

            res.render("auth/vendor-register", {
                error: null,
                success: null,
                categories,
            });
        }
    );
};

// LOGIN LOGIC
exports.loginUser = async (req, res) => {

    const { email, password } = req.body;

    if (!email || !password) {
        return res.render("auth/login", { error: "All fields are required." });
    }

    // CHECK ADMIN FIRST
    const adminSql = "SELECT * FROM admins WHERE email=?";

    db.query(adminSql, [email], async (err, adminResults) => {

        if (adminResults.length > 0) {

            const admin = adminResults[0];
            const match = await bcrypt.compare(password, admin.password);

            if (!match) {
                return res.render("auth/login", { error: "Invalid password" });
            }

            req.session.user = {
                id: admin.id,
                name: admin.name,
                role: "admin",
            };

            return res.redirect("/admin/dashboard");
        }

        // CHECK VENDOR
        const vendorSql = "SELECT * FROM vendors WHERE email=?";

        db.query(vendorSql, [email], async (err, vendorResults) => {

            if (vendorResults.length === 0) {
                return res.render("auth/login", { error: "User not found" });
            }

            const vendor = vendorResults[0];
            const match = await bcrypt.compare(password, vendor.password);

            if (!match) {
                return res.render("auth/login", { error: "Invalid password" });
            }

            req.session.user = {
                id: vendor.id,
                name: vendor.first_name,
                role: "vendor",
            };

            res.redirect("/vendor/dashboard");

        });

    });

};

// VENDOR REGISTER
exports.registerVendor = async (req, res) => {
    const {
        first_name,
        last_name,
        email,
        phone,
        password,
        confirm_password,
        revenue,
        employees,
        gst_no,
        pan_no,
        category_id,
    } = req.body;

    const renderWithCategories = (error, success = null) => {
        db.query(
            "SELECT * FROM categories WHERE status='ACTIVE' ORDER BY name ASC",
            (categoryErr, categories) => {
                return res.render("auth/vendor-register", {
                    error: categoryErr ? error || "Unable to load categories." : error,
                    success,
                    categories: categoryErr ? [] : categories,
                });
            }
        );
    };

    if (!first_name || !last_name || !email || !phone || !password || !confirm_password || !category_id) {
        return renderWithCategories("Please fill all required fields.");
    }

    if (password !== confirm_password) {
        return renderWithCategories("Passwords do not match");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const sql = `
    INSERT INTO vendors(
      first_name,
      last_name,
      email,
      phone,
      password,
      revenue,
      employees,
      gst_no,
      pan_no,
      category_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

    db.query(
        sql,
        [
            first_name,
            last_name,
            email,
            phone,
            hashedPassword,
            revenue || null,
            employees || null,
            gst_no || null,
            pan_no || null,
            category_id,
        ],
        (err) => {
            if (err) {
                return renderWithCategories("Vendor already exists or data is invalid");
            }

            return renderWithCategories(null, "Vendor registered successfully");
        }
    );
};

// ADMIN DASHBOARD
exports.adminDashboard = (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") {
        return res.redirect("/auth/login");
    }

    res.render("admin/dashboard", { user: req.session.user });
};

// VENDOR DASHBOARD
exports.vendorDashboard = (req, res) => {
    if (!req.session.user || req.session.user.role !== "vendor") {
        return res.redirect("/auth/login");
    }

    res.render("vendor/dashboard", { user: req.session.user });
};

// LOGOUT
exports.logoutUser = (req, res) => {
    req.session.destroy(() => {
        res.redirect("/auth/login");
    });
};