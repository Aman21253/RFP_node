const bcrypt = require("bcryptjs");

bcrypt.hash("Aman@2003", 10).then((hash) => {
    console.log(hash);
});