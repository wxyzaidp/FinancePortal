import Foundation

// Structures matching the Next.js API expected format
struct AppleCardAccount: Codable {
    let id: String
    let displayName: String
    let accountType: String
    let balance: Double
    let currency: String
    let lastFour: String
}

struct AppleCardTransaction: Codable {
    let id: String
    let accountId: String
    let date: String // ISO 8601 format
    let merchantName: String
    let amount: Double
    let currency: String
    let category: String
    let status: String
}

class DataTransformer {
    private let dateFormatter: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime]
        return formatter
    }()

    // Transform SimpleAccount to AppleCardAccount
    func transformAccounts(_ accounts: [SimpleAccount]) -> [AppleCardAccount] {
        return accounts.map { account in
            AppleCardAccount(
                id: account.id,
                displayName: account.displayName,
                accountType: account.accountType,
                balance: account.balance,
                currency: account.currency,
                lastFour: account.lastFour
            )
        }
    }

    // Transform SimpleTransaction to AppleCardTransaction
    func transformTransactions(_ transactions: [SimpleTransaction]) -> [AppleCardTransaction] {
        return transactions.map { transaction in
            AppleCardTransaction(
                id: transaction.id,
                accountId: transaction.accountId,
                date: dateFormatter.string(from: transaction.date),
                merchantName: transaction.merchantName,
                amount: transaction.amount,
                currency: transaction.currency,
                category: transaction.category,
                status: transaction.status
            )
        }
    }
}
