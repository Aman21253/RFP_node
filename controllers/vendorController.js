const db = require("../config/db");

exports.dashboard = (req, res) => {
    const vendorId = req.session.user.id;

    const stats = {
        assignedRfps: 0,
        submittedQuotes: 0,
    };

    db.query(
        "SELECT COUNT(*) AS total FROM rfp_vendors WHERE vendor_id=?",
        [vendorId],
        (err, assignedResult) => {
            if (err) return res.send("DB Error");

            stats.assignedRfps = assignedResult[0].total;

            db.query(
                "SELECT COUNT(*) AS total FROM quotes WHERE vendor_id=?",
                [vendorId],
                (err, quoteResult) => {
                    if (err) return res.send("DB Error");

                    stats.submittedQuotes = quoteResult[0].total;

                    db.query("SELECT * FROM vendors WHERE id=?", [vendorId], (err, vendors) => {
                        if (err || vendors.length === 0) return res.send("Vendor not found");

                        res.render("vendor/dashboard", {
                            user: req.session.user,
                            vendor: vendors[0],
                            stats,
                        });
                    });
                }
            );
        }
    );
};

exports.rfpList = (req, res) => {
    const vendorId = req.session.user.id;

    const sql = `
    SELECT 
      rfps.id,
      rfps.title,
      rfps.last_date,
      rfps.min_amount,
      rfps.max_amount,
      rfps.status,
      quotes.id AS quote_id
    FROM rfp_vendors
    INNER JOIN rfps ON rfp_vendors.rfp_id = rfps.id
    LEFT JOIN quotes 
      ON quotes.rfp_id = rfps.id 
      AND quotes.vendor_id = rfp_vendors.vendor_id
    WHERE rfp_vendors.vendor_id = ?
    ORDER BY rfps.id DESC
  `;

    db.query(sql, [vendorId], (err, rfps) => {
        if (err) return res.send("DB Error");

        res.render("vendor/rfps", {
            user: req.session.user,
            rfps,
        });
    });
};

exports.applyQuotePage = (req, res) => {
    const vendorId = req.session.user.id;
    const rfpId = req.params.id;

    const sql = `
    SELECT rfps.*
    FROM rfp_vendors
    INNER JOIN rfps ON rfp_vendors.rfp_id = rfps.id
    WHERE rfp_vendors.vendor_id = ? AND rfps.id = ?
  `;

    db.query(sql, [vendorId, rfpId], (err, result) => {
        if (err) return res.send("DB Error");
        if (result.length === 0) return res.send("RFP not assigned");

        res.render("vendor/apply-quote", {
            user: req.session.user,
            rfp: result[0],
            error: null,
        });
    });
};

exports.submitQuote = (req, res) => {
    const vendorId = req.session.user.id;
    const rfpId = req.params.id;
    const { amount, remarks } = req.body;

    if (!amount) {
        return res.render("vendor/apply-quote", {
            user: req.session.user,
            rfp: { id: rfpId },
            error: "Amount is required",
        });
    }

    const checkSql = "SELECT * FROM quotes WHERE vendor_id=? AND rfp_id=?";
    db.query(checkSql, [vendorId, rfpId], (err, existingQuotes) => {
        if (err) return res.send("DB Error");

        if (existingQuotes.length > 0) {
            return res.redirect("/vendor/rfps");
        }

        const insertSql =
            "INSERT INTO quotes (rfp_id, vendor_id, amount, remarks) VALUES (?, ?, ?, ?)";

        db.query(insertSql, [rfpId, vendorId, amount, remarks], (err) => {
            if (err) return res.send("DB Error");
            res.redirect("/vendor/quotes");
        });
    });
};

exports.myQuotes = (req, res) => {
    const vendorId = req.session.user.id;

    const sql = `
    SELECT 
      quotes.id,
      quotes.amount,
      quotes.remarks,
      quotes.created_at,
      rfps.title AS rfp_title
    FROM quotes
    INNER JOIN rfps ON quotes.rfp_id = rfps.id
    WHERE quotes.vendor_id = ?
    ORDER BY quotes.id DESC
  `;

    db.query(sql, [vendorId], (err, quotes) => {
        if (err) return res.send("DB Error");

        res.render("vendor/quotes", {
            user: req.session.user,
            quotes,
        });
    });
};