const db = require("../config/db");

exports.dashboard = (req, res) => {
    const stats = {
        totalVendors: 0,
        pendingVendors: 0,
        totalCategories: 0,
        totalRfps: 0,
    };

    db.query("SELECT COUNT(*) AS total FROM vendors", (err, vendorResult) => {
        if (err) return res.send("DB Error");

        stats.totalVendors = vendorResult[0].total;

        db.query(
            "SELECT COUNT(*) AS total FROM vendors WHERE status='PENDING'",
            (err, pendingResult) => {
                if (err) return res.send("DB Error");

                stats.pendingVendors = pendingResult[0].total;

                db.query("SELECT COUNT(*) AS total FROM categories", (err, catResult) => {
                    if (err) return res.send("DB Error");

                    stats.totalCategories = catResult[0].total;

                    db.query("SELECT COUNT(*) AS total FROM rfps", (err, rfpResult) => {
                        if (err) return res.send("DB Error");

                        stats.totalRfps = rfpResult[0].total;

                        res.render("admin/dashboard", {
                            user: req.session.user,
                            stats,
                        });
                    });
                });
            }
        );
    });
};

exports.vendorList = (req, res) => {
    db.query("SELECT * FROM vendors ORDER BY id DESC", (err, vendors) => {
        if (err) return res.send("DB Error");

        res.render("admin/vendors", {
            user: req.session.user,
            vendors,
        });
    });
};

exports.toggleVendorStatus = (req, res) => {
    const vendorId = req.params.id;

    db.query("SELECT * FROM vendors WHERE id=?", [vendorId], (err, result) => {
        if (err) return res.send("DB Error");
        if (result.length === 0) return res.send("Vendor not found");

        const currentStatus = result[0].status;
        const newStatus = currentStatus === "APPROVED" ? "REJECTED" : "APPROVED";

        db.query(
            "UPDATE vendors SET status=? WHERE id=?",
            [newStatus, vendorId],
            (err) => {
                if (err) return res.send("DB Error");
                res.redirect("/admin/vendors");
            }
        );
    });
};

exports.categoryPage = (req, res) => {
    db.query("SELECT * FROM categories ORDER BY id DESC", (err, categories) => {
        if (err) return res.send("DB Error");

        res.render("admin/categories", {
            user: req.session.user,
            categories,
        });
    });
};

exports.addCategory = (req, res) => {
    const { name } = req.body;

    if (!name) return res.redirect("/admin/categories");

    db.query(
        "INSERT INTO categories (name, status) VALUES (?, 'ACTIVE')",
        [name],
        (err) => {
            if (err) return res.send("DB Error");
            res.redirect("/admin/categories");
        }
    );
};

exports.toggleCategory = (req, res) => {
    const id = req.params.id;

    db.query("SELECT * FROM categories WHERE id=?", [id], (err, result) => {
        if (err || result.length === 0) return res.send("Category not found");

        const currentStatus = result[0].status;
        const newStatus = currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";

        db.query(
            "UPDATE categories SET status=? WHERE id=?",
            [newStatus, id],
            (err) => {
                if (err) return res.send("DB Error");
                res.redirect("/admin/categories");
            }
        );
    });
};

exports.rfpPage = (req, res) => {
    db.query(
        `SELECT rfps.*, categories.name AS category_name
     FROM rfps
     LEFT JOIN categories ON rfps.category_id = categories.id
     ORDER BY rfps.id DESC`,
        (err, rfps) => {
            if (err) return res.send("DB Error");

            res.render("admin/rfps", {
                user: req.session.user,
                rfps,
            });
        }
    );
};

exports.showSelectCategoryPage = (req, res) => {
    db.query(
        "SELECT * FROM categories WHERE status='ACTIVE' ORDER BY name ASC",
        (err, categories) => {
            if (err) return res.send("DB Error");

            res.render("admin/select-category", {
                user: req.session.user,
                categories,
            });
        }
    );
};

exports.redirectToCreateRfpForm = (req, res) => {
    const { category_id } = req.body;

    if (!category_id) {
        return res.redirect("/admin/rfps/create");
    }

    res.redirect(`/admin/rfps/create/form?category_id=${category_id}`);
};

exports.showCreateRfpForm = (req, res) => {
    const categoryId = req.query.category_id;

    if (!categoryId) {
        return res.redirect("/admin/rfps/create");
    }

    db.query(
        "SELECT * FROM categories WHERE id=? LIMIT 1",
        [categoryId],
        (err, categoryResult) => {
            if (err) return res.send("DB Error");
            if (categoryResult.length === 0) return res.send("Category not found");

            const category = categoryResult[0];

            db.query(
                "SELECT * FROM vendors WHERE category_id=? AND status='APPROVED' ORDER BY first_name ASC",
                [categoryId],
                (err, vendors) => {
                    if (err) return res.send("DB Error");

                    res.render("admin/create-rfp", {
                        user: req.session.user,
                        category,
                        vendors,
                    });
                }
            );
        }
    );
};

exports.createRfpWithVendors = (req, res) => {
    const {
        category_id,
        item_name,
        item_description,
        quantity,
        last_date,
        min_amount,
        max_amount,
        vendor_ids,
    } = req.body;

    if (!category_id || !item_name || !last_date || !min_amount || !max_amount) {
        return res.send("All required fields must be filled");
    }

    const selectedVendorIds = Array.isArray(vendor_ids)
        ? vendor_ids
        : vendor_ids
            ? [vendor_ids]
            : [];

    const insertRfpSql = `
    INSERT INTO rfps
    (title, description, quantity, category_id, last_date, min_amount, max_amount, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN')
  `;

    db.query(
        insertRfpSql,
        [
            item_name,
            item_description || "",
            quantity || 1,
            category_id,
            last_date,
            min_amount,
            max_amount,
        ],
        (err, rfpResult) => {
            if (err) {
                console.log(err);
                return res.send("DB Error while creating RFP");
            }

            const rfpId = rfpResult.insertId;

            if (selectedVendorIds.length === 0) {
                return res.redirect("/admin/rfps");
            }

            const values = selectedVendorIds.map((vendorId) => [rfpId, vendorId]);

            db.query(
                "INSERT INTO rfp_vendors (rfp_id, vendor_id) VALUES ?",
                [values],
                (err) => {
                    if (err) {
                        console.log(err);
                        return res.send("DB Error while assigning vendors");
                    }

                    res.redirect("/admin/rfps");
                }
            );
        }
    );
};

exports.reportsPage = (req, res) => {
    const reportData = {};

    db.query("SELECT COUNT(*) AS total FROM vendors", (err, vendors) => {
        if (err) return res.send("DB Error");
        reportData.totalVendors = vendors[0].total;

        db.query("SELECT COUNT(*) AS total FROM categories", (err, categories) => {
            if (err) return res.send("DB Error");
            reportData.totalCategories = categories[0].total;

            db.query("SELECT COUNT(*) AS total FROM rfps", (err, rfps) => {
                if (err) return res.send("DB Error");
                reportData.totalRfps = rfps[0].total;

                db.query(
                    "SELECT COUNT(*) AS total FROM vendors WHERE status='APPROVED'",
                    (err, approved) => {
                        if (err) return res.send("DB Error");
                        reportData.approvedVendors = approved[0].total;

                        res.render("admin/reports", {
                            user: req.session.user,
                            reportData,
                        });
                    }
                );
            });
        });
    });
};