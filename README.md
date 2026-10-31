# Bank Transaction System

A backend banking application built with Node.js, Express, and MongoDB. This project explores user authentication, bank account management, ledger-based balance calculation, and secure transaction processing.

## Features

- **User Authentication:** User registration and login using JWT.
- **Password Security:** Password hashing with bcryptjs.
- **Account Management:** Create accounts, retrieve user accounts, and check balances.
- **Fund Transfers:** Transfer funds between bank accounts.
- **Ledger-Based Accounting:** Record debit and credit entries for transactions and derive account balances from the ledger.
- **Idempotency:** Use unique idempotency keys to identify repeated transaction requests.
- **Database Transactions:** Use MongoDB sessions to coordinate transaction and ledger updates.
- **Email Notifications:** Send registration and transaction emails using Nodemailer and Gmail OAuth2.
- **Token Blacklisting:** Store logged-out tokens in a blacklist.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | REST API framework |
| MongoDB | Database |
| Mongoose | MongoDB object modeling |
| JSON Web Token (JWT) | Authentication |
| bcryptjs | Password hashing |
| Nodemailer | Email notifications |
| Gmail OAuth2 | Email authentication |
| dotenv | Environment variable configuration |
| cookie-parser | Cookie handling |

## Project Structure

```text
bank-transaction-system/
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
├── README.md
└── src/
    ├── app.js
    ├── config/
    │   └── db.js
    ├── controller/
    │   ├── auth.controller.js
    │   ├── account.controller.js
    │   └── transaction.controller.js
    ├── middleware/
    │   └── auth.middleware.js
    ├── models/
    │   ├── user.model.js
    │   ├── account.model.js
    │   ├── transaction.model.js
    │   ├── ledger.model.js
    │   └── blacklist.model.js
    ├── routes/
    │   ├── auth.routes.js
    │   ├── account.routes.js
    │   └── transaction.routes.js
    └── services/
        └── email.service.js
```

## Getting Started

### Prerequisites

Make sure you have the following installed or configured:

- Node.js and npm
- A MongoDB instance, such as MongoDB Atlas
- Gmail OAuth2 credentials if you want to use email notifications

**Important:** MongoDB transactions require a deployment that supports sessions and transactions, such as a replica set. Configure your MongoDB instance accordingly.

### 1. Clone the repository

```bash
git clone https://github.com/AratiSankaliya12/bank-transaction-system.git
cd bank-transaction-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```bash
touch .env
```

Add the following variables and replace the placeholders with your own credentials:

```dotenv
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret

EMAIL_USER=your_gmail_address
CLIENT_ID=your_google_oauth_client_id
CLIENT_SECRET=your_google_oauth_client_secret
REFRESH_TOKEN=your_google_oauth_refresh_token
```

The MongoDB connection string and JWT secret are required for the core application. Configure the Gmail OAuth2 variables for email functionality.

**Security:** Never commit your `.env` file, database credentials, OAuth secrets, or JWT secret to GitHub.

### 4. Start the server

For development:

```bash
npm run dev
```

For normal execution:

```bash
npm start
```

The server listens on:

```text
http://localhost:3000
```

## API Documentation

Base URL:

```text
http://localhost:3000
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user and create an initial account |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/logout` | Log out and blacklist the token |

### Account Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/account` | Create a new account |
| GET | `/api/account` | Retrieve accounts belonging to the authenticated user |
| GET | `/api/account/balance/:accountId` | Retrieve an account's balance |

Account endpoints require authentication.

### Transactions

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/transactions` | Initiate a fund transfer |
| POST | `/api/transactions/system/initial-funds` | Add initial funds through the system-user endpoint |

Transaction endpoints require the appropriate authentication and authorization middleware.

### Example: Transfer Funds

Send a `POST` request to:

```text
http://localhost:3000/api/transactions
```

Example JSON request body:

```json
{
  "fromAccount": "SENDER_ACCOUNT_ID",
  "toAccount": "RECEIVER_ACCOUNT_ID",
  "amount": 100,
  "idempotencyKey": "unique-transfer-request-001"
}
```

Replace the account IDs with valid account IDs from your database.

The transaction request includes an idempotency key so that a repeated request with the same key can be recognized instead of being processed as a new transfer.

A successful transfer creates a transaction record, records a debit entry for the sender, records a credit entry for the receiver, and updates the transaction status within a MongoDB session.

## How Ledger-Based Balances Work

The application calculates an account's balance using its ledger entries rather than relying only on a separately stored balance.

Conceptually:

**Account balance = Total credits − Total debits**

For a transfer of 100 units:

1. A transaction record is created with a pending status.
2. A debit ledger entry is created for the sender.
3. A credit ledger entry is created for the receiver.
4. The transaction is marked completed.
5. The MongoDB session is committed.

The transaction and ledger operations are grouped in a database transaction to help maintain consistency.

## Learning Objectives

This project provides practical exposure to:

- Building REST APIs with Express
- Implementing authentication middleware
- Modeling related data with Mongoose
- Designing ledger-based accounting
- Using MongoDB sessions and transactions
- Handling idempotency in transaction requests
- Integrating Gmail OAuth2 with Nodemailer
- Organizing backend code into routes, controllers, models, middleware, and services

## Current Limitations

This is a learning project and should not be treated as production-ready banking software. Additional security reviews, comprehensive automated testing, robust transaction recovery, concurrency testing, and financial correctness validation would be necessary before any real financial use.

## Author

**Arati Sankaliya**

GitHub: [@AratiSankaliya12](https://github.com/AratiSankaliya12)

---

*Built as a hands-on backend development project to understand banking transactions, ledger accounting, and database consistency.*
