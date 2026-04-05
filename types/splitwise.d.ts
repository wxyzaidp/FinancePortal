declare module 'splitwise' {
  interface SplitwiseOptions {
    consumerKey: string
    consumerSecret: string
    accessToken?: string
  }

  interface SplitwiseClient {
    getCurrentUser(): Promise<any>
    getFriends(): Promise<any>
    getGroups(): Promise<any>
    createExpense(expense: any): Promise<any>
  }

  function Splitwise(options: SplitwiseOptions): SplitwiseClient

  export = Splitwise
}
