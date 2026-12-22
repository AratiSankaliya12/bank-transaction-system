const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")
const accountModel = require("../models/account.model")
const emailService = require("../services/email.service")
const mongoose = require("mongoose")
const { resolve } = require("nodemailer/lib/shared/url.js")


// Create a new transaction
// THE 10 STEP TRANSACTION FLOW:
// 1. Validate the request 
// 2. Validate idempotency key
// 3. Check account status
// 4. Derive sender balance from ledger
// 5. Create transaction with status pending
// 6. Create DEBIT ledger entry for sender
// 7. Create CREDIT ledger entry for receiver
// 8. Update transaction status to completed
// 9. Commit MONGODB session
// 10. Send email notification


async function createTransaction(req, res) {

    // 1. Validate the request
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body

    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "Missing required fields: fromAccount, toAccount, amount, idempotencyKey"
        })
    }

    // Ownership check: the sender account must belong to the logged-in user.
    // Without `user: req.user._id`, anyone with a valid token could move money
    // out of any account whose ID they know.
    // We return 404 (not 403) so we don't reveal that someone else's account exists.
    const fromUserAccount = await accountModel.findOne({ _id: fromAccount, user: req.user._id })

    if (!fromUserAccount) {
        return res.status(404).json({
            message: "Sender account not found"
        })
    }

    const toUserAccount = await accountModel.findOne({ _id: toAccount })

    if (!toUserAccount) {
        return res.status(404).json({
            message: "Receiver account not found"
        })
    }

    // 2. Validate idempotency key

    const isTransactionAlreadyExists = await transactionModel.findOne({ idempotencyKey: idempotencyKey })

    if (isTransactionAlreadyExists) {
        if (isTransactionAlreadyExists.status === "completed") {
            return res.status(200).json({
                message: "Transaction already completed",
                transaction: isTransactionAlreadyExists
            })
        }
        if (isTransactionAlreadyExists.status === "pending") {
            return res.status(200).json({
                message: "Transaction is still pending",
                transaction: isTransactionAlreadyExists
            })
        }
        if (isTransactionAlreadyExists.status === "failed") {
            return res.status(500).json({
                message: "Transaction has failed",
                transaction: isTransactionAlreadyExists
            })
        }
        if (isTransactionAlreadyExists.status === "reversed") {
            return res.status(500).json({
                message: "Transaction has been reversed, Please try again with a new idempotency key",
                transaction: isTransactionAlreadyExists
            })
        }
    }


    // 3. Check account status

    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "One or both accounts are not active"
        })
    }

    // 4. Derive sender balance from ledger

    const balance = await fromUserAccount.getBalance()

    if (balance <  amount) {
        return res.status(400).json({
            message: ` Insufficient balance. Current balance is ${balance} and transaction amount is ${amount}`
        })
    }

    // 5. Create transaction with status pending

    let transaction;

    try{
    const session = await mongoose.startSession()
    session.startTransaction()
    transaction = (await transactionModel.create([{
        fromAccount: fromUserAccount._id,
        toAccount: toUserAccount._id,
        amount,
        idempotencyKey,
        status: "pending"
    }], {session})) [0]

    const debitLedgerEntry = await ledgerModel.create([{
        account: fromUserAccount._id,
        amount: amount,
        transaction: transaction._id,
        type: "debit",
    }], { session })

    await (() => {
        return new Promise ((resolve) => setTimeout(resolve, 15 * 1000));
    })()

    const creditLedgerEntry = await ledgerModel.create([{
        account: toUserAccount._id,
        amount: amount,
        transaction: transaction._id,
        type: "credit",
    }], { session })

    await transactionModel.findOneAndUpdate(
        {_id: transaction._id},
        { status: "completed"},
        { session }
    )

    await session.commitTransaction()
    session.endSession()
    } catch(error){
      
        return res.status(400).json({
            message: "Transaction is Pending due to some issue, please retry after some time."
        })
}


    // 10. Send email notification
    await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toUserAccount._id)

    return res.status(201).json({
        message: "Transaction completed successfully",
        transaction: transaction
    })
}

async function createInitialFunds(req, res) {

    const { toAccount, amount, idempotencyKey } = req.body

    if (!toAccount || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || !idempotencyKey) {
        return res.status(400).json({
            message: "Valid toAccount, positive amount, and idempotencyKey are required"
        })
    }

    const existingTransaction = await transactionModel.findOne({ idempotencyKey })

    if (existingTransaction) {
        return res.status(200).json({
            message: "Transaction already exists",
            transaction: existingTransaction
        })
    }

    const toUserAccount = await accountModel.findById(toAccount)

    if (!toUserAccount) {
        return res.status(404).json({
            message: "Account not found"
        })
    }

    if (toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Cannot add funds to an inactive account"
        })
    }

    const fromUserAccount = await accountModel.findOne({ user: req.user._id })
    
    if (!fromUserAccount) {
        return res.status(404).json({
            message: "System user account not found. Create an account for the system user first."
        })  
    }

    if (fromUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "System user account is not active"
        })
    }

    const session = await mongoose.startSession()
    let transaction
    try {
        await session.withTransaction(async () => {
            transaction = new transactionModel({
                fromAccount: fromUserAccount._id,
                toAccount: toUserAccount._id,
                amount: Number(amount),
                idempotencyKey,
                status: "pending"
            })
            await transaction.save({ session })

            await ledgerModel.create([
                {
                    account: fromUserAccount._id,
                    amount: Number(amount),
                    transaction: transaction._id,
                    type: "debit"
                },
                {
                    account: toUserAccount._id,
                    amount: Number(amount),
                    transaction: transaction._id,
                    type: "credit"
                }
            ], { session, ordered: true })

            transaction.status = "completed"
            await transaction.save({ session })
        })
    } finally {
        await session.endSession()
    }

    return res.status(201).json({
        message: "Initial funds added successfully",
        transaction: transaction
    })
}

module.exports = {
    createTransaction, createInitialFunds
}