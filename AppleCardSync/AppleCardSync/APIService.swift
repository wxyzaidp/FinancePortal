import Foundation

struct SyncRequest: Codable {
    let accounts: [AppleCardAccount]
    let transactions: [AppleCardTransaction]
    let apiKey: String?
}

struct SyncResponse: Codable {
    let success: Bool
    let message: String
    let data: SyncData?
}

struct SyncData: Codable {
    let accounts: [TellerAccount]
    let transactions: [TellerTransaction]
}

// Teller-formatted structures (as returned by the API)
struct TellerAccount: Codable {
    let id: String
    let name: String
    let type: String
    let subtype: String
    let status: String
    let balance: Balance
    let currency: String
    let last_four: String
    let institution: Institution
    let _source: String
}

struct Balance: Codable {
    let available: String
    let ledger: String
}

struct Institution: Codable {
    let id: String
    let name: String
}

struct TellerTransaction: Codable {
    let id: String
    let account_id: String
    let date: String
    let description: String
    let amount: String
    let status: String
    let type: String
    let details: TransactionDetails
}

struct TransactionDetails: Codable {
    let category: String
    let processing_status: String
}

class APIService {
    private let serverURL: String
    private let apiKey: String?

    init(serverURL: String, apiKey: String?) {
        self.serverURL = serverURL
        self.apiKey = apiKey
    }

    func syncData(accounts: [AppleCardAccount], transactions: [AppleCardTransaction]) async throws {
        // Construct the API endpoint URL
        guard let url = URL(string: "\(serverURL)/api/applecard/sync") else {
            throw APIError.invalidURL
        }

        // Create the request body
        let requestBody = SyncRequest(
            accounts: accounts,
            transactions: transactions,
            apiKey: apiKey
        )

        // Create the request
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")

        // Encode the request body
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        request.httpBody = try encoder.encode(requestBody)

        // Send the request
        let (data, response) = try await URLSession.shared.data(for: request)

        // Check the response
        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }

        guard (200...299).contains(httpResponse.statusCode) else {
            // Try to parse error message
            if let errorResponse = try? JSONDecoder().decode(ErrorResponse.self, from: data) {
                throw APIError.serverError(errorResponse.error)
            }
            throw APIError.httpError(httpResponse.statusCode)
        }

        // Parse the response
        let decoder = JSONDecoder()
        let syncResponse = try decoder.decode(SyncResponse.self, from: data)

        guard syncResponse.success else {
            throw APIError.syncFailed(syncResponse.message)
        }

        // Success! The data has been synced
        print("Successfully synced data: \(syncResponse.message)")

        // Store the transformed data in UserDefaults for the web app to access
        if let tellerData = syncResponse.data {
            try storeInUserDefaults(accounts: tellerData.accounts, transactions: tellerData.transactions)
        }
    }

    // Store the Teller-formatted data in a way the web app can access it
    private func storeInUserDefaults(accounts: [TellerAccount], transactions: [TellerTransaction]) throws {
        let encoder = JSONEncoder()

        // Store accounts
        let accountsData = try encoder.encode(accounts)
        UserDefaults.standard.set(accountsData, forKey: "applecard_accounts")

        // Store transactions (grouped by account)
        let transactionsData = try encoder.encode(transactions)
        UserDefaults.standard.set(transactionsData, forKey: "applecard_transactions")

        // Also create an enrollment entry similar to Teller
        let enrollment = [
            "accessToken": "applecard_local",
            "institution": "Apple Card",
            "enrollmentId": "applecard_\(UUID().uuidString)",
            "userId": "local_user"
        ]

        // Get existing enrollments
        var enrollments: [[String: String]] = []
        if let existingData = UserDefaults.standard.data(forKey: "teller_enrollments"),
           let existing = try? JSONDecoder().decode([[String: String]].self, from: existingData) {
            enrollments = existing
        }

        // Add or update Apple Card enrollment
        if let index = enrollments.firstIndex(where: { $0["institution"] == "Apple Card" }) {
            enrollments[index] = enrollment
        } else {
            enrollments.append(enrollment)
        }

        // Save back to UserDefaults
        let enrollmentsData = try encoder.encode(enrollments)
        UserDefaults.standard.set(enrollmentsData, forKey: "teller_enrollments")

        print("Stored data in UserDefaults")
    }
}

struct ErrorResponse: Codable {
    let error: String
}

enum APIError: Error, LocalizedError {
    case invalidURL
    case invalidResponse
    case httpError(Int)
    case serverError(String)
    case syncFailed(String)

    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "Invalid server URL"
        case .invalidResponse:
            return "Invalid response from server"
        case .httpError(let code):
            return "HTTP error: \(code)"
        case .serverError(let message):
            return "Server error: \(message)"
        case .syncFailed(let message):
            return "Sync failed: \(message)"
        }
    }
}
