exports.isAdmin = (req, res, next) => {
    if (!req.session.user || req.session.user.role !== "admin") {
        return res.redirect("/auth/login");
    }
    next();
};

exports.isVendor = (req, res, next) => {
    if (!req.session.user || req.session.user.role !== "vendor") {
        return res.redirect("/auth/login");
    }
    next();
};