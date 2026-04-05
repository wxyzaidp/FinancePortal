"use client"

import { useState, useEffect } from "react"
import { useCreateExpense } from "@/hooks/use-create-expense"
import { useSplitwiseFriends } from "@/hooks/use-splitwise-friends"
import { useSplitwiseGroups } from "@/hooks/use-splitwise-groups"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, Users, Folder } from "lucide-react"
import type { TellerTransaction } from "@/types/teller"

interface SplitwiseModalProps {
  transaction: TellerTransaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SplitwiseModal({ transaction, open, onOpenChange }: SplitwiseModalProps) {
  const { mutate: createExpense, isPending } = useCreateExpense()
  const { data: friendsData, isLoading: loadingFriends } = useSplitwiseFriends()
  const { data: groupsData, isLoading: loadingGroups } = useSplitwiseGroups()

  const [description, setDescription] = useState("")
  const [cost, setCost] = useState("")
  const [selectedFriendId, setSelectedFriendId] = useState<string>("")
  const [selectedGroupId, setSelectedGroupId] = useState<string>("none")
  const [paidBy, setPaidBy] = useState<"you" | "friend" | "split">("you")
  const [splitType, setSplitType] = useState<"equal" | "custom">("equal")

  // Pre-fill form when transaction changes
  useEffect(() => {
    if (transaction) {
      setDescription(transaction.description)
      // Teller returns negative amounts for expenses, so we use absolute value
      const amount = Math.abs(parseFloat(transaction.amount))
      setCost(amount.toFixed(2))
    }
  }, [transaction])

  // Auto-select first friend if available
  useEffect(() => {
    if (friendsData?.friends && friendsData.friends.length > 0 && !selectedFriendId) {
      setSelectedFriendId(friendsData.friends[0].id.toString())
    }
  }, [friendsData, selectedFriendId])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!cost || !description || !selectedFriendId) return

    createExpense(
      {
        cost,
        description,
        currency_code: "USD",
        split_type: splitType,
        paid_by: paidBy,
        friend_id: parseInt(selectedFriendId),
        group_id: selectedGroupId !== "none" ? parseInt(selectedGroupId) : undefined,
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          // Reset form
          setDescription("")
          setCost("")
          setSelectedFriendId("")
          setSelectedGroupId("none")
          setPaidBy("you")
          setSplitType("equal")
        },
      }
    )
  }

  // Calculate split amounts based on who paid and split type
  const calculateSplitDisplay = () => {
    if (!cost || !selectedFriendId) return null

    const amount = parseFloat(cost)
    const friendName = friendsData?.friends.find(f => f.id.toString() === selectedFriendId)?.first_name || "Friend"

    if (splitType === "equal") {
      const halfAmount = (amount / 2).toFixed(2)

      if (paidBy === "you") {
        return `You paid $${amount.toFixed(2)} • ${friendName} owes you $${halfAmount}`
      } else if (paidBy === "friend") {
        return `${friendName} paid $${amount.toFixed(2)} • You owe ${friendName} $${halfAmount}`
      } else {
        return `You each paid $${halfAmount}`
      }
    }

    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add expense to Splitwise</DialogTitle>
          <DialogDescription>
            Split this expense with a friend. Choose who paid and how to divide the cost.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Dinner at restaurant"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="cost">Amount (USD)</Label>
              <Input
                id="cost"
                type="number"
                step="0.01"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="friend">
                <Users className="inline h-4 w-4 mr-1" />
                Split with
              </Label>
              {loadingFriends ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading friends...
                </div>
              ) : friendsData?.friends && friendsData.friends.length > 0 ? (
                <Select value={selectedFriendId} onValueChange={setSelectedFriendId} required>
                  <SelectTrigger id="friend">
                    <SelectValue placeholder="Select a friend" />
                  </SelectTrigger>
                  <SelectContent>
                    {friendsData.friends.map((friend) => (
                      <SelectItem key={friend.id} value={friend.id.toString()}>
                        {friend.first_name} {friend.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No friends found. Add friends on Splitwise first.
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="paidBy">Who paid?</Label>
              <Select value={paidBy} onValueChange={(value) => setPaidBy(value as "you" | "friend" | "split")}>
                <SelectTrigger id="paidBy">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="you">You paid</SelectItem>
                  <SelectItem value="friend">
                    {selectedFriendId && friendsData?.friends.find(f => f.id.toString() === selectedFriendId)?.first_name || "Friend"} paid
                  </SelectItem>
                  <SelectItem value="split">Split payment equally</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="splitType">Split type</Label>
              <Select value={splitType} onValueChange={(value) => setSplitType(value as "equal" | "custom")}>
                <SelectTrigger id="splitType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="equal">Split equally</SelectItem>
                  <SelectItem value="custom" disabled>Custom split (coming soon)</SelectItem>
                </SelectContent>
              </Select>
              {calculateSplitDisplay() && (
                <p className="text-xs text-muted-foreground bg-blue-50 dark:bg-blue-900/20 p-2 rounded border border-blue-200 dark:border-blue-800">
                  <strong>Split:</strong> {calculateSplitDisplay()}
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="group">
                <Folder className="inline h-4 w-4 mr-1" />
                Group (optional)
              </Label>
              {loadingGroups ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading groups...
                </div>
              ) : (
                <Select value={selectedGroupId} onValueChange={setSelectedGroupId}>
                  <SelectTrigger id="group">
                    <SelectValue placeholder="No group (personal expense)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No group (personal expense)</SelectItem>
                    {groupsData?.groups && groupsData.groups.map((group) => (
                      <SelectItem key={group.id} value={group.id.toString()}>
                        {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || !cost || !description || !selectedFriendId}
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Expense
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
