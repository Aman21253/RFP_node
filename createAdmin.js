require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./config/db");

const createAdmin = async () => {
    const name = "Admin";
    const email = "aman@gmail.com";
    const password = "Admin@123";

    const hashedPassword = await bcrypt.hash(password, 10);

    const sql = "INSERT INTO admins (name,email,password) VALUES (?,?,?)";

    db.query(sql, [name, email, hashedPassword], (err, result) => {
        if (err) {
            console.log("Admin creation error:", err.message);
            process.exit();
        }

        console.log("Admin created successfully");
        console.log("Email:", email);
        console.log("Password:", password);

        process.exit();
    });
};

createAdmin();