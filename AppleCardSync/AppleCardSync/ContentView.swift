import SwiftUI

struct ContentView: View {
    @StateObject private var financeKitManager = FinanceKitManager()
    @State private var isSyncing = false
    @State private var syncStatus = ""
    @State private var showError = false
    @State private var errorMessage = ""

    // Update this with your server URL
    private let serverURL = "http://localhost:3000"
    // Optional: Add API key if you configured it in .env.local
    private let apiKey = "" // Set this if using APPLECARD_API_KEY

    var body: some View {
        NavigationView {
            VStack(spacing: 20) {
                Image(systemName: "creditcard.fill")
                    .resizable()
                    .aspectRatio(contentMode: .fit)
                    .frame(width: 80, height: 80)
                    .foregroundColor(.green)

                Text("Apple Card Sync")
                    .font(.title)
                    .fontWeight(.bold)

                Text("Sync your Apple Card transactions to MyFinance Portal")
                    .font(.subheadline)
                    .foregroundColor(.secondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal)

                if !syncStatus.isEmpty {
                    Text(syncStatus)
                        .font(.caption)
                        .foregroundColor(.blue)
                        .padding()
                        .background(Color.blue.opacity(0.1))
                        .cornerRadius(8)
                }

                Spacer()

                // Account Info
                if financeKitManager.isAuthorized {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Accounts Found:")
                            .font(.headline)

                        ForEach(financeKitManager.accounts, id: \.id) { account in
                            HStack {
                                Image(systemName: "building.columns.fill")
                                    .foregroundColor(.orange)
                                VStack(alignment: .leading) {
                                    Text(account.displayName)
                                        .font(.subheadline)
                                    Text("Balance: $\(account.balance, specifier: "%.2f")")
                                        .font(.caption)
                                        .foregroundColor(.secondary)
                                }
                                Spacer()
                            }
                            .padding()
                            .background(Color.gray.opacity(0.1))
                            .cornerRadius(8)
                        }
                    }
                    .padding()
                }

                Spacer()

                // Sync Button
                Button(action: syncAppleCard) {
                    HStack {
                        if isSyncing {
                            ProgressView()
                                .progressViewStyle(CircularProgressViewStyle(tint: .white))
                        } else {
                            Image(systemName: "arrow.triangle.2.circlepath")
                        }
                        Text(isSyncing ? "Syncing..." : "Sync Apple Card")
                            .fontWeight(.semibold)
                    }
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(isSyncing ? Color.gray : Color.green)
                    .foregroundColor(.white)
                    .cornerRadius(12)
                }
                .disabled(isSyncing)
                .padding(.horizontal)
            }
            .padding()
            .navigationTitle("Apple Card Sync")
            .alert("Error", isPresented: $showError) {
                Button("OK", role: .cancel) { }
            } message: {
                Text(errorMessage)
            }
        }
    }

    private func syncAppleCard() {
        isSyncing = true
        syncStatus = "Requesting authorization..."

        Task {
            do {
                // Step 1: Request authorization
                try await financeKitManager.requestAuthorization()

                // Step 2: Fetch accounts
                syncStatus = "Fetching accounts..."
                try await financeKitManager.fetchAccounts()

                // Step 3: Fetch transactions
                syncStatus = "Fetching transactions..."
                try await financeKitManager.fetchTransactions()

                // Step 4: Transform data
                syncStatus = "Transforming data..."
                let transformer = DataTransformer()
                let transformedAccounts = transformer.transformAccounts(financeKitManager.accounts)
                let transformedTransactions = transformer.transformTransactions(financeKitManager.transactions)

                // Step 5: Send to server
                syncStatus = "Sending to server..."
                let apiService = APIService(serverURL: serverURL, apiKey: apiKey.isEmpty ? nil : apiKey)
                try await apiService.syncData(accounts: transformedAccounts, transactions: transformedTransactions)

                await MainActor.run {
                    syncStatus = "✓ Successfully synced \(transformedAccounts.count) accounts and \(transformedTransactions.count) transactions!"
                    isSyncing = false
                }
            } catch {
                await MainActor.run {
                    syncStatus = ""
                    errorMessage = error.localizedDescription
                    showError = true
                    isSyncing = false
                }
            }
        }
    }
}

#Preview {
    ContentView()
}
