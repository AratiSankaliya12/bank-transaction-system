const express = require("express")
const cookieParser = require("cookie-parser")

const app = express(); // save express instance into app 


app.use(express.json()) // to read data from req.body
app.use(cookieParser())

// Registering routes
const authRouter = require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transactionRouter = require("./routes/transaction.routes")


// Using the routes
app.use("/api/auth", authRouter)
app.use("/api/account", accountRouter)
app.use("/api/transactions", transactionRouter)


module.exports = app
