// Tests for the transfer ownership check (gap #1).
// Uses Node's built-in test runner, so there are no extra dependencies and no real database:
// the Mongoose model methods are replaced with small in-memory fakes.
// Run: npm test

const { test, beforeEach } = require("node:test")
const assert = require("node:assert/strict")
const path = require("node:path")

// Replace the email service before the controller loads it, so the tests
// never try to connect to Gmail.
const emailServicePath = path.join(__dirname, "../src/services/email.service.js")
require.cache[emailServicePath] = {
    id: emailServicePath,
    filename: emailServicePath,
    loaded: true,
    exports: { sendTransactionEmail: async () => {} },
}

const accountModel = require("../src/models/account.model")
const transactionModel = require("../src/models/transaction.model")
const { createTransaction } = require("../src/controller/transaction.controller")

// Fake data: Alice owns account A1, Bob owns account B1.
const ALICE = "64b000000000000000000a11"
const BOB = "64b000000000000000000b0b"
const accounts = [
    { _id: "64b0000000000000000000a1", user: ALICE, status: "ACTIVE" },
    { _id: "64b0000000000000000000b1", user: BOB, status: "ACTIVE" },
]

let transactionLookups

beforeEach(() => {
    transactionLookups = 0

    // Fake findOne: matches on _id, and on user too when the query includes it.
    accountModel.findOne = async (query) =>
        accounts.find(
            (a) =>
                String(a._id) === String(query._id) &&
                (query.user === undefined || String(a.user) === String(query.user))
        ) || null

    // Pretend this idempotency key was already used for a completed transfer.
    // If the controller reaches this point, it returns 200 without opening a DB session.
    transactionModel.findOne = async () => {
        transactionLookups++
        return { status: "completed" }
    }
})

function fakeRes() {
    return {
        statusCode: null,
        body: null,
        status(code) { this.statusCode = code; return this },
        json(body) { this.body = body; return this },
    }
}

function transferRequest(userId, fromAccount, toAccount) {
    return {
        user: { _id: userId, email: "test@example.com", name: "Test" },
        body: { fromAccount, toAccount, amount: 100, idempotencyKey: "key-1" },
    }
}

test("blocks a transfer from someone else's account (404, stops early)", async () => {
    const res = fakeRes()
    // Bob tries to send money out of Alice's account A1.
    await createTransaction(transferRequest(BOB, accounts[0]._id, accounts[1]._id), res)

    assert.equal(res.statusCode, 404)
    assert.equal(res.body.message, "Sender account not found")
    assert.equal(transactionLookups, 0, "should stop before the idempotency check")
})

test("allows the owner to send from their own account", async () => {
    const res = fakeRes()
    // Alice sends from her own account A1 to Bob's B1.
    await createTransaction(transferRequest(ALICE, accounts[0]._id, accounts[1]._id), res)

    // Got past the ownership check and reached the idempotency check.
    assert.equal(transactionLookups, 1)
    assert.equal(res.statusCode, 200)
    assert.equal(res.body.message, "Transaction already completed")
})

test("returns 404 when the receiver account does not exist", async () => {
    const res = fakeRes()
    await createTransaction(transferRequest(ALICE, accounts[0]._id, "64b0000000000000000000ff"), res)

    assert.equal(res.statusCode, 404)
    assert.equal(res.body.message, "Receiver account not found")
})
