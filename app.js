const express = require("express");
const app = express();
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const mongoose = require("mongoose");
const User = require("./models/user");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const session = require("express-session");
const companyUser = require("./models/companyUser");
const nodemailer = require("nodemailer");
const ApprovalRule = require("./models/approvalRule");
const Expense = require("./models/expense");


app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "/public")));

function generateRandomPassword(length = 8) {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: "chunaradivyang@gmail.com", // your Gmail
    pass: "yeyf xbfv lhjl zapn", // App password (not your Gmail password)
  },
});

//Mongoo Connection
main()
  .then(() => {
    console.log("connected to DB");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/claimmate");
}

app.use(
  session({
    secret: "thisshouldbeabettersecret", // change this in production
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 }, // 1 day
  })
);

//Passport initialization
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

const crypto = require("crypto");

//forgot password
app.get("/forgot",(req,res)=>{
    res.render("users/forgot")
})

app.post("/forgot", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
    return res.render("users/login", { error: "No account with that email found." });
    }

    // Generate token
    const token = crypto.randomBytes(20).toString("hex");

    // Save token and expiration in user document
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    // Send email with link
    const resetLink = `http://localhost:8080/reset/${token}`;
    const mailOptions = {
      from: "chunaradivyang@gmail.com",
      to: email,
      subject: "Password Reset",
      text: `You requested a password reset. Click the link to reset: ${resetLink}`
    };

    transporter.sendMail(mailOptions, (err, info) => {
      if (err) console.error(err);
      else console.log("Email sent:", info.response);
    });

    res.send("Password reset email sent!");
  } catch (err) {
    console.error(err);
    res.send("Something went wrong.");
  }
});

app.post("/reset/:token", async (req, res) => {
  try {
    const user = await User.findOne({ 
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() } // token not expired
    });

    if (!user) {
      return res.send("Password reset token is invalid or has expired.");
    }

    const { password, confirmPassword } = req.body;
    if (password !== confirmPassword) {
      return res.send("Passwords do not match.");
    }

    await user.setPassword(password); // Passport-local-mongoose method
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.send("Password has been reset successfully! You can now login.");
  } catch (err) {
    console.error(err);
    res.send("Something went wrong.");
  }
});



//User Express submit form
app.get("/expenseform",(req,res)=>{
    res.render("user_pages/expenseform");
})
//Post user express
app.post("/expenseform", async (req, res) => {
  try {
    const { description, expenseDate, category, amount, currency, remarks } = req.body;

    // If no currency selected, default to INR (or any default you want)
    const expenseCurrency = currency || "INR";

    const newExpense = new Expense({
      description,
      expenseDate,
      category,
      amount,
      currency: expenseCurrency,
      remarks
    });

    await newExpense.save();
    console.log("Expense saved:", newExpense);
    res.redirect("/details"); // or redirect to a success page
  } catch (err) {
    console.error("Error saving expense:", err);
    res.status(500).send("Error saving expense");
  }
});

//Accecpt reject 
// Approve an expense
app.post("/expense/:id/approve", async (req, res) => {
  try {
    await Expense.findByIdAndUpdate(req.params.id, { status: "approved" });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Reject an expense
app.post("/expense/:id/reject", async (req, res) => {
  try {
    await Expense.findByIdAndUpdate(req.params.id, { status: "rejected" });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


// GET route to show all expenses to manager
app.get("/showdetails", async (req, res) => {
  try {
    // Fetch all expenses, optionally populate user info
    const expenses = await Expense.find({}) // populate if Expense has user reference

    // Render the EJS page and pass expenses
    res.render("manager_pages/managerdetails", { expenses });
  } catch (err) {
    console.error("Error fetching expenses:", err);
    res.status(500).send("Something went wrong");
  }
});


//get details of expense
app.get("/details", async (req, res) => {
  try {
    const expenses = await Expense.find({}); // No need to populate unless you want user info
    let summary = { toSubmit: 0, waitingApproval: 0, approved: 0 };

    expenses.forEach(exp => {
      if (exp.status === "draft") summary.toSubmit += exp.amount;
      else if (exp.status === "submitted") summary.waitingApproval += exp.amount;
      else if (exp.status === "approved") summary.approved += exp.amount;
    });

    res.render("user_pages/showdetails", { expenses, summary });
  } catch (err) {
    console.error("Error fetching expenses:", err);
    res.status(500).send("Something went wrong");
  }
});


//Expensis-admin page
app.get("/expenses", (req, res) => {
  res.render("admin_pages/expenses");
});

//Users-admin page
app.get("/users", async (req, res) => {
  try {
    const allUsers = await companyUser.find({}); // fetch all users from DB
    res.render("admin_pages/users", { allUsers }); // pass to template
  } catch (err) {
    console.error(err);
    res.send("Error fetching users");
  }
});

//Post route for the users form
app.post("/users", (req, res) => {
  res.redirect("/users");
});

//Form for adding new user post route
app.post("/usersform", async (req, res) => {
  try {
    let { username, email, role, manager } = req.body;
    const randomPassword = generateRandomPassword(10);

    const companyuser = new companyUser({
      username,
      email,
      role,
      manager,
      password: randomPassword,
    });
    await companyuser.save();
    const newUser = new User({ username, email });
    await User.register(newUser, randomPassword);

    console.log("CompanyUser added:", companyuser.username);
    console.log("User credentials saved for login:", newUser.username);
    console.log(companyuser);
    const mailOptions = {
      from: "yourgmail@gmail.com",
      to: email,
      subject: "Your account password",
      text: `Hello ${username},\n\nYour account has been created.\nYour password: ${randomPassword}\n\nPlease login and change your password.`,
    };
    transporter.sendMail(mailOptions, (err, info) => {
      if (err) {
        console.error("Error sending email:", err);
      } else {
        console.log("Email sent:", info.response);
      }
    });

    console.log("User added:", companyuser.username);
    res.redirect("/users");
  } catch (err) {
    console.error("Error adding user:", err.message);
  }
});

app.get("/userform", (req, res) => {
  res.render("admin_pages/userform");
});

//home page
app.get("/home", (req, res) => {
  res.render("/users",{ user: req.user });
});

//approval rules
app.post("/approval-rules", async (req, res) => {
  try {
    const {
      user,
      description,
      manager,
      isManagerApprover,
      approvers,
      sequence,
      minApprovalPercentage,
    } = req.body;

    // Make sure approvers is always an array of strings
    let approversArray = [];
    if (approvers) {
      if (Array.isArray(approvers)) {
        approversArray = approvers;
      } else {
        approversArray = [approvers]; // wrap single value in array
      }
    }

    const newRule = new ApprovalRule({
      user,
      description,
      manager,
      isManagerApprover: isManagerApprover === "on",
      approvers: approversArray,
      sequence: sequence === "on",
      minApprovalPercentage: minApprovalPercentage || 100,
    });

    await newRule.save();
    console.log("Approval Rule saved:", newRule);
    res.redirect("/approval-rules");
  } catch (err) {
    console.error("Error saving approval rule:", err);
    res.status(500).send("Something went wrong");
  }
});

//Get form
app.get("/approval-rules", async (req, res) => {
  try {
    const rules = await ApprovalRule.find({});
    res.render("admin_pages/approvalRules", { rules }); // create this EJS
  } catch (err) {
    console.error(err);
    res.send("Error fetching approval rules");
  }
});

//Signup post route
app.post("/signup", async (req, res, next) => {
  try {
    let { username, email, password, company, country } = req.body;

    const newUser = new User({ username, email, company, country });

    const registeredUser = await User.register(newUser, password);

    // Auto-login after registration
    req.login(registeredUser, (err) => {
      if (err) return next(err);
      console.log("User registered:", registeredUser.username);
      res.redirect("/users");
    });
  } catch (err) {
    console.error("Signup error:", err.message);
    res.redirect("/signup");
  }
});

//Signup route
app.get("/signup", (req, res) => {
  const countries = [
    { code: "IN", name: "India", flag: "🇮🇳" },
    { code: "US", name: "United States", flag: "🇺🇸" },
    { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
    { code: "JP", name: "Japan", flag: "🇯🇵" },
    { code: "FR", name: "France", flag: "🇫🇷" },
    { code: "DE", name: "Germany", flag: "🇩🇪" },
    // … rest
  ];
  res.render("users/signup", { countries });
});

//login route
app.get("/login", (req, res) => {
  res.render("users/login");
});

//login post route
app.post(
  "/login",
  passport.authenticate("local", {
    failureRedirect: "/login",
  }),
  (req, res) => {
    res.redirect("/users");
  }
);

//Root route
app.get("/", (req, res) => {
  res.send("Hello i am root");
});

app.listen(8080, () => {
  console.log("Server listing at port 8080");
});
