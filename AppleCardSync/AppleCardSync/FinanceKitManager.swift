import Foundation
import FinanceKit

// Simple structs to hold account and transaction data
struct SimpleAccount: Identifiable {
    let id: String
    let displayName: String
    let accountType: String
    let balance: Double
    let currency: String
    let lastFour: String
}

struct SimpleTransaction: Identifiable {
    let id: String
    let accountId: String
    let date: Date
    let merchantName: String
    let amount: Double
    let currency: String
    let category: String
    let status: String
}

@MainActor
class FinanceKitManager: ObservableObject {
    @Published var isAuthorized = false
    @Published var accounts: [SimpleAccount] = []
    @Published var transactions: [SimpleTransaction] = []

    private let store = FinanceStore.shared

    // Request authorization to access financial data
    func requestAuthorization() async throws {
        let authStatus = FinanceStore.authorizationStatus()

        switch authStatus {
        case .notDetermined:
            // Request authorization
            let granted = try await store.requestAuthorization()
            if !granted {
                throw FinanceKitError.authorizationDenied
            }
            isAuthorized = true
        case .authorized:
            isAuthorized = true
        case .denied:
            throw FinanceKitError.authorizationDenied
        @unknown default:
            throw FinanceKitError.unknown
        }
    }

    // Fetch all available accounts (Apple Card, Apple Cash, etc.)
    func fetchAccounts() async throws {
        guard isAuthorized else {
            throw FinanceKitError.notAuthorized
        }

        // Create a query for all accounts
        let accountQuery = AccountQuery()

        // Fetch accounts
        let fetchedAccounts = try await store.accounts(query: accountQuery)

        // Convert to our simple struct
        var simpleAccounts: [SimpleAccount] = []

        for account in fetchedAccounts {
            // Get the balance
            let balance = try await store.balance(for: account)

            simpleAccounts.append(SimpleAccount(
                id: account.id.uuidString,
                displayName: account.displayName,
                accountType: mapAccountType(account.accountType),
                balance: balance.current.doubleValue,
                currency: balance.current.currencyCode ?? "USD",
                lastFour: extractLastFour(from: account.displayName)
            ))
        }

        self.accounts = simpleAccounts
    }

    // Fetch transactions for all accounts
    func fetchTransactions() async throws {
        guard isAuthorized else {
            throw FinanceKitError.notAuthorized
        }

        var allTransactions: [SimpleTransaction] = []

        // Fetch transactions for the last 90 days
        let endDate = Date()
        let startDate = Calendar.current.date(byAdding: .day, value: -90, to: endDate) ?? endDate

        // Create transaction query
        let transactionQuery = TransactionQuery(
            from: startDate,
            to: endDate
        )

        // Fetch transactions
        let fetchedTransactions = try await store.transactions(query: transactionQuery)

        // Convert to our simple struct
        for transaction in fetchedTransactions {
            allTransactions.append(SimpleTransaction(
                id: transaction.id.uuidString,
                accountId: transaction.accountID.uuidString,
                date: transaction.transactionDate,
                merchantName: transaction.merchantName ?? "Unknown Merchant",
                amount: transaction.transactionAmount.doubleValue,
                currency: transaction.transactionAmount.currencyCode ?? "USD",
                category: extractCategory(from: transaction),
                status: mapStatus(transaction.status)
            ))
        }

        self.transactions = allTransactions
    }

    // Helper function to map account type
    private func mapAccountType(_ type: AccountType) -> String {
        switch type {
        case .credit:
            return "credit"
        case .debit:
            return "depository"
        default:
            return "other"
        }
    }

    // Helper function to extract last four digits
    private func extractLastFour(from displayName: String) -> String {
        // Try to extract last 4 digits from display name
        let digits = displayName.components(separatedBy: CharacterSet.decimalDigits.inverted).joined()
        if digits.count >= 4 {
            return String(digits.suffix(4))
        }
        return "0000"
    }

    // Helper function to extract category
    private func extractCategory(from transaction: Transaction) -> String {
        // FinanceKit might provide category information
        // For now, we'll use a simple categorization based on merchant name
        if let merchant = transaction.merchantName?.lowercased() {
            if merchant.contains("restaurant") || merchant.contains("food") {
                return "Food & Dining"
            } else if merchant.contains("gas") || merchant.contains("fuel") {
                return "Transportation"
            } else if merchant.contains("grocery") || merchant.contains("market") {
                return "Groceries"
            }
        }
        return "General"
    }

    // Helper function to map transaction status
    private func mapStatus(_ status: Transaction.Status) -> String {
        switch status {
        case .pending:
            return "pending"
        case .posted:
            return "posted"
        default:
            return "unknown"
        }
    }
}

// Custom errors
enum FinanceKitError: Error, LocalizedError {
    case notAuthorized
    case authorizationDenied
    case unknown

    var errorDescription: String? {
        switch self {
        case .notAuthorized:
            return "Not authorized to access financial data"
        case .authorizationDenied:
            return "User denied authorization to access financial data"
        case .unknown:
            return "An unknown error occurred"
        }
    }
}
