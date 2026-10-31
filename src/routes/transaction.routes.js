const { Router } = require('express');
const { authMiddleware, authSystemUserMiddleware } = require('../middleware/auth.middleware');
const transactionController = require('../controller/transaction.controller');

const transactionRoutes = Router();

// POST /api/transaction
// Create a new transaction
transactionRoutes.post("/", authMiddleware, transactionController.createTransaction);



// POST /api/transactions/system/initial-funds
// Create initial funds for system user
transactionRoutes.post("/system/initial-funds", authSystemUserMiddleware, transactionController.createInitialFunds);


module.exports = transactionRoutes;