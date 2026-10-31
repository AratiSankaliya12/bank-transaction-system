const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const {
    createAccountController,
    getUserAccountsController,
    getAccountBalanceController
} = require('../controller/account.controller');


const router = express.Router()


// POST/api/accounts
// create a new account
// protected route
router.post("/", authMiddleware, createAccountController);


// GET /api/account
// get all accounts for the authenticated user
// protected route
router.get("/", authMiddleware, getUserAccountsController);


// GET /api/account/balance/:accountId
router.get("/balance/:accountId", authMiddleware, getAccountBalanceController);


module.exports = router