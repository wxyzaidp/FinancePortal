import { useMutation } from "@tanstack/react-query"
import type { CreateExpenseRequest, CreateExpenseResponse } from "@/types/splitwise"
import { toast } from "sonner"

async function createExpense(data: CreateExpenseRequest): Promise<CreateExpenseResponse> {
  const response = await fetch("/api/splitwise/create-expense", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || "Failed to create expense")
  }

  return response.json()
}

export function useCreateExpense() {
  return useMutation({
    mutationFn: createExpense,
    onSuccess: (data) => {
      const expense = data.expenses?.[0] || data
      const description = expense?.description || "Expense"

      toast.success("Expense added to Splitwise!", {
        description: `Successfully created: ${description}`,
      })
    },
    onError: (error: Error) => {
      toast.error("Failed to create expense", {
        description: error.message,
      })
    },
  })
}
