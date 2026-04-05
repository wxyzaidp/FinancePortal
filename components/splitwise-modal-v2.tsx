"use client"

import { useState, useEffect, useMemo } from "react"
import { useCreateExpense } from "@/hooks/use-create-expense"
import { useSplitwiseFriends } from "@/hooks/use-splitwise-friends"
import { useSplitwiseGroups } from "@/hooks/use-splitwise-groups"
import { Tray } from "@coinbase/cds-web/overlays/tray/Tray"
import { PageFooter } from "@coinbase/cds-web/page/PageFooter"
import { useBreakpoints } from "@coinbase/cds-web/hooks/useBreakpoints"
import { Button } from "@coinbase/cds-web/buttons/Button"
import { IconButton } from "@coinbase/cds-web/buttons/IconButton"
import { TextInput } from "@coinbase/cds-web/controls/TextInput"
import { Checkbox } from "@coinbase/cds-web/controls/Checkbox"
import { Radio } from "@coinbase/cds-web/controls/Radio"
import { Select } from "@coinbase/cds-web/controls/Select"
import { SelectOption } from "@coinbase/cds-web/controls/SelectOption"
import { VStack } from "@coinbase/cds-web/layout/VStack"
import { HStack } from "@coinbase/cds-web/layout/HStack"
import { Box } from "@coinbase/cds-web/layout/Box"
import { Text } from "@coinbase/cds-web/typography/Text"
import { Spinner } from "@coinbase/cds-web/loaders/Spinner"
import { Icon } from "@coinbase/cds-web/icons/Icon"
import { Divider } from "@coinbase/cds-web/layout/Divider"
import { DatePicker } from "@coinbase/cds-web/dates/DatePicker"
import { AlertCircle } from "lucide-react"
import type { TellerTransaction } from "@/types/teller"
import type { SplitMethod, ExpenseParticipant } from "@/types/splitwise"

interface SplitwiseModalProps {
  transaction: TellerTransaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SplitwiseModal({ transaction, open, onOpenChange }: SplitwiseModalProps) {
  const { mutate: createExpense, isPending } = useCreateExpense()
  const { data: friendsData, isLoading: loadingFriends } = useSplitwiseFriends()
  const { data: groupsData } = useSplitwiseGroups()
  const { isPhone } = useBreakpoints()

  // Required fields
  const [description, setDescription] = useState("")
  const [cost, setCost] = useState("")

  // Optional fields
  const [notes, setNotes] = useState("")
  const [date, setDate] = useState<Date | null>(new Date())
  const [dateError, setDateError] = useState<any>(null)
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null)
  const [selectedGroupId, setSelectedGroupId] = useState<string>("none")

  // Split configuration
  const [splitMethod, setSplitMethod] = useState<SplitMethod>("equally")
  const [paidByUserId, setPaidByUserId] = useState<number | null>(null)
  const [participants, setParticipants] = useState<ExpenseParticipant[]>([])

  // For unequal/shares/percentage splits
  const [customValues, setCustomValues] = useState<Record<number, string>>({})

  // Get current user ID from friends list (assuming first friend or we can fetch separately)
  const currentUserId = 42939478 // From the summary - Zaid's user ID

  // Pre-fill form when transaction changes
  useEffect(() => {
    if (transaction) {
      setDescription(transaction.description)
      const amount = Math.abs(parseFloat(transaction.amount))
      setCost(amount.toFixed(2))
      // Set the date to match the transaction date
      setDate(new Date(transaction.date))
    }
  }, [transaction])

  // Initialize participants with current user when modal opens
  useEffect(() => {
    if (open && friendsData?.friends) {
      // Add current user as first participant
      const currentUserParticipant: ExpenseParticipant = {
        user_id: currentUserId,
        first_name: "You",
      }
      setParticipants([currentUserParticipant])
      setPaidByUserId(currentUserId) // Default: you paid
    }
  }, [open, friendsData, currentUserId])

  // Handle adding/removing participants
  const toggleParticipant = (friendId: number) => {
    const friend = friendsData?.friends.find((f) => f.id === friendId)
    if (!friend) return

    const isSelected = participants.some((p) => p.user_id === friendId)

    if (isSelected) {
      // Remove participant (but never remove current user if only 2 people)
      if (participants.length > 2 || friendId === currentUserId) {
        setParticipants(participants.filter((p) => p.user_id !== friendId))
        // Remove custom value for this participant
        const newCustomValues = { ...customValues }
        delete newCustomValues[friendId]
        setCustomValues(newCustomValues)
      }
    } else {
      // Add participant
      const newParticipant: ExpenseParticipant = {
        user_id: friendId,
        first_name: friend.first_name || "",
        last_name: friend.last_name,
        picture: friend.picture,
      }
      setParticipants([...participants, newParticipant])
    }
  }

  // Handle receipt file selection
  const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setReceiptFile(file)
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setReceiptPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeReceipt = () => {
    setReceiptFile(null)
    setReceiptPreview(null)
  }

  // Calculate split shares based on method
  const calculateShares = useMemo(() => {
    if (!cost || participants.length === 0) {
      return { shares: {}, errors: [], isValid: false }
    }

    const totalCost = parseFloat(cost)
    const shares: Record<number, { paid: string; owed: string }> = {}
    const errors: string[] = []

    switch (splitMethod) {
      case "equally": {
        // Use cents to avoid floating-point errors
        const totalCents = Math.round(totalCost * 100)
        const numPeople = participants.length
        const baseCents = Math.floor(totalCents / numPeople)
        const remainder = totalCents - (baseCents * numPeople)

        // Distribute the remainder (give extra cents to first N people)
        participants.forEach((p, index) => {
          const owedCents = baseCents + (index < remainder ? 1 : 0)
          shares[p.user_id] = {
            paid: p.user_id === paidByUserId ? cost : "0.00",
            owed: (owedCents / 100).toFixed(2),
          }
        })
        return { shares, errors: [], isValid: true }
      }

      case "unequally": {
        let totalOwed = 0
        participants.forEach((p) => {
          const owedAmount = parseFloat(customValues[p.user_id] || "0")
          totalOwed += owedAmount
          shares[p.user_id] = {
            paid: p.user_id === paidByUserId ? cost : "0.00",
            owed: owedAmount.toFixed(2),
          }
        })

        if (Math.abs(totalOwed - totalCost) > 0.01) {
          errors.push(`Amounts must sum to $${totalCost.toFixed(2)} (currently $${totalOwed.toFixed(2)})`)
          return { shares, errors, isValid: false }
        }

        return { shares, errors: [], isValid: true }
      }

      case "by_shares": {
        let totalShares = 0
        participants.forEach((p) => {
          const shareCount = parseFloat(customValues[p.user_id] || "1")
          totalShares += shareCount
        })

        if (totalShares === 0) {
          errors.push("Total shares must be greater than 0")
          return { shares, errors, isValid: false }
        }

        participants.forEach((p) => {
          const shareCount = parseFloat(customValues[p.user_id] || "1")
          const owedAmount = ((shareCount / totalShares) * totalCost).toFixed(2)
          shares[p.user_id] = {
            paid: p.user_id === paidByUserId ? cost : "0.00",
            owed: owedAmount,
          }
        })

        return { shares, errors: [], isValid: true }
      }

      case "by_percentage": {
        let totalPercentage = 0
        participants.forEach((p) => {
          const percentage = parseFloat(customValues[p.user_id] || "0")
          totalPercentage += percentage
        })

        if (Math.abs(totalPercentage - 100) > 0.01) {
          errors.push(`Percentages must sum to 100% (currently ${totalPercentage.toFixed(1)}%)`)
          return { shares, errors, isValid: false }
        }

        participants.forEach((p) => {
          const percentage = parseFloat(customValues[p.user_id] || "0")
          const owedAmount = ((percentage / 100) * totalCost).toFixed(2)
          shares[p.user_id] = {
            paid: p.user_id === paidByUserId ? cost : "0.00",
            owed: owedAmount,
          }
        })

        return { shares, errors: [], isValid: true }
      }

      case "reimbursement": {
        // User paid everything but owes nothing - others split the full cost
        const otherParticipants = participants.filter(p => p.user_id !== paidByUserId)

        if (otherParticipants.length === 0) {
          errors.push("You need at least one other person to reimburse you")
          return { shares, errors, isValid: false }
        }

        const totalCents = Math.round(totalCost * 100)
        const numPeople = otherParticipants.length
        const baseCents = Math.floor(totalCents / numPeople)
        const remainder = totalCents - (baseCents * numPeople)

        // Current user paid but owes nothing
        shares[paidByUserId!] = {
          paid: cost,
          owed: "0.00",
        }

        // Others split the full amount
        otherParticipants.forEach((p, index) => {
          const owedCents = baseCents + (index < remainder ? 1 : 0)
          shares[p.user_id] = {
            paid: "0.00",
            owed: (owedCents / 100).toFixed(2),
          }
        })

        return { shares, errors: [], isValid: true }
      }

      default:
        return { shares, errors: [], isValid: false }
    }
  }, [cost, participants, splitMethod, paidByUserId, customValues])

  // Calculate who owes whom (settlement summary)
  const settlementSummary = useMemo(() => {
    const { shares, isValid } = calculateShares
    if (!isValid) return null

    const balances: Record<number, number> = {}

    // Calculate net balance for each participant
    participants.forEach((p) => {
      const share = shares[p.user_id]
      if (share) {
        const paid = parseFloat(share.paid)
        const owed = parseFloat(share.owed)
        balances[p.user_id] = paid - owed
      }
    })

    // Find who owes the current user
    const currentUserBalance = balances[currentUserId] || 0
    const settlements: Array<{ name: string; amount: number; direction: "owes_you" | "you_owe" }> = []

    participants.forEach((p) => {
      if (p.user_id !== currentUserId) {
        const balance = balances[p.user_id] || 0
        if (Math.abs(balance) > 0.01) {
          settlements.push({
            name: p.first_name,
            amount: Math.abs(balance),
            direction: balance < 0 ? "owes_you" : "you_owe",
          })
        }
      }
    })

    return { currentUserBalance, settlements }
  }, [calculateShares, participants, currentUserId])

  const handleSubmit = () => {
    if (!calculateShares.isValid || !description || !cost || !paidByUserId) return

    // Prepare users array for API
    const users = participants.map((p) => {
      const share = calculateShares.shares[p.user_id]
      return {
        user_id: p.user_id,
        paid_share: share.paid,
        owed_share: share.owed,
      }
    })

    // Format date in local timezone to avoid timezone conversion issues
    const formattedDate = date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      : undefined

    createExpense(
      {
        cost,
        description,
        details: notes || undefined,
        currency_code: "USD",
        date: formattedDate,
        group_id: selectedGroupId !== "none" ? parseInt(selectedGroupId) : undefined,
        split_method: splitMethod,
        paid_by_user_id: paidByUserId,
        participants,
        receipt_image: receiptPreview || undefined,
        users, // For API compatibility
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          resetForm()
        },
      }
    )
  }

  const resetForm = () => {
    setDescription("")
    setCost("")
    setNotes("")
    setDate(new Date())
    setReceiptFile(null)
    setReceiptPreview(null)
    setSelectedGroupId("none")
    setSplitMethod("equally")
    setPaidByUserId(currentUserId)
    setParticipants([])
    setCustomValues({})
  }

  const canSubmit = description.trim() && cost && parseFloat(cost) > 0 && paidByUserId && participants.length >= 2 && calculateShares.isValid

  if (!open) return null

  return (
    <Tray
      pin={isPhone ? 'bottom' : 'right'}
      showHandleBar={isPhone}
      onCloseComplete={() => onOpenChange(false)}
      title="Add an expense"
      styles={{
        header: {
          paddingTop: 'var(--space-3)',
          paddingBottom: 'var(--space-3)',
        },
        content: {
          paddingBottom: 'var(--space-3)',
        },
      }}
      footer={({ handleClose }) => (
        <PageFooter
          borderedTop
          action={
            <HStack gap={2} width="100%">
              <Button
                variant="secondary"
                onClick={handleClose}
                disabled={isPending}
                style={{ flex: 1 }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={!canSubmit || isPending}
                loading={isPending}
                style={{ flex: 1 }}
              >
                Save expense
              </Button>
            </HStack>
          }
        />
      )}
    >
      <VStack gap={4}>
          {/* Required Fields */}
          <VStack gap={3}>
            <TextInput
              label="Description *"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What was this for?"
              autoFocus
              width="100%"
            />

            <TextInput
              label="Amount *"
              type="number"
              step="0.01"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="0.00"
              start={<Text paddingX={2}>$</Text>}
              width="100%"
            />
          </VStack>

          <Divider />

          {/* Optional Fields */}
          <VStack gap={3}>
            <Text font="headline">Optional details</Text>

            <VStack gap={0.5} width="100%">
              <Text font="label1" color="fg">Notes</Text>
              <Box
                as="textarea"
                rows={3}
                value={notes}
                onChange={(e: any) => setNotes(e.target.value)}
                placeholder="Add any additional details..."
                width="100%"
                padding={2}
                borderRadius={200}
                bordered
                borderColor="bgLine"
                background="bg"
                color="fg"
                style={{
                  resize: 'vertical',
                  fontFamily: 'inherit',
                  fontSize: 'inherit',
                  outline: 'none',
                  border: '1px solid var(--color-bgLine)',
                }}
              />
            </VStack>

            <DatePicker
              date={date}
              error={dateError}
              onChangeDate={setDate}
              onErrorDate={setDateError}
              label="Date"
              invalidDateError="Please enter a valid date"
              width="100%"
            />

            <VStack gap={0.5} width="100%">
              <Text font="label1" color="fg">Receipt (optional)</Text>
              {receiptPreview ? (
                <Box position="relative" borderRadius={200} overflow="hidden" width="100%">
                  <Box
                    as="img"
                    src={receiptPreview}
                    alt="Receipt preview"
                    width="100%"
                    height="128px"
                    style={{ objectFit: 'cover' }}
                  />
                  <Box position="absolute" top={1} right={1}>
                    <IconButton
                      name="close"
                      variant="negative"
                      compact
                      onClick={removeReceipt}
                      accessibilityLabel="Remove receipt"
                    />
                  </Box>
                </Box>
              ) : (
                <Box
                  borderRadius={200}
                  padding={4}
                  background="bg"
                  width="100%"
                  display="flex"
                  justifyContent="center"
                  alignItems="center"
                  style={{
                    border: '1px solid var(--color-bgLine)',
                  }}
                >
                  <input
                    id="receipt"
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleReceiptChange}
                    style={{ display: 'none' }}
                  />
                  <Box
                    as="label"
                    htmlFor="receipt"
                    display="flex"
                    flexDirection="column"
                    alignItems="center"
                    gap={1}
                    style={{ cursor: 'pointer' }}
                  >
                    <Icon name="upload" size="l" color="fgMuted" />
                    <Text font="caption" color="fgMuted">Click to upload receipt</Text>
                  </Box>
                </Box>
              )}
            </VStack>

            <Select
              label="Group (optional)"
              placeholder="No group (personal)"
              value={selectedGroupId}
              onChange={(value: string) => setSelectedGroupId(value)}
            >
              <SelectOption value="none" title="No group (personal)" />
              {groupsData?.groups && groupsData.groups.map((group) => (
                <SelectOption
                  key={group.id}
                  value={group.id.toString()}
                  title={group.name}
                />
              ))}
            </Select>
          </VStack>

          <Divider />

          {/* Paid by */}
          <Select
            label="Paid by *"
            placeholder="Who paid?"
            value={paidByUserId?.toString() || ""}
            onChange={(value: string) => setPaidByUserId(parseInt(value))}
          >
            {participants.map((p) => {
              // Show "You" for current user, otherwise show their name
              const displayName = p.user_id === currentUserId ? "You" : p.first_name
              return (
                <SelectOption
                  key={p.user_id}
                  value={p.user_id.toString()}
                  title={displayName}
                />
              )
            })}
          </Select>

          {/* Split between */}
          <VStack gap={2}>
            <Text font="label1">Split between *</Text>
            {loadingFriends ? (
              <HStack gap={2} alignItems="center">
                <Spinner size={2} />
                <Text font="caption" color="fgMuted">Loading friends...</Text>
              </HStack>
            ) : (
              <Box bordered borderRadius={200} padding={2} maxHeight="160px" overflow="auto">
                <VStack gap={2}>
                  {/* Current user - always checked */}
                  <HStack gap={2} alignItems="center">
                    <Checkbox checked={true} disabled value="you">
                      You
                    </Checkbox>
                  </HStack>

                  {/* Friends list */}
                  {friendsData?.friends && friendsData.friends.map((friend) => {
                    const isSelected = participants.some((p) => p.user_id === friend.id)
                    return (
                      <HStack key={friend.id} gap={2} alignItems="center">
                        <Checkbox
                          checked={isSelected}
                          onChange={(e) => toggleParticipant(friend.id)}
                          value={friend.id.toString()}
                        >
                          <HStack gap={1} alignItems="center">
                            {friend.picture?.small && (
                              <img src={friend.picture.small} alt={friend.first_name} style={{ width: '24px', height: '24px', borderRadius: '50%' }} />
                            )}
                            <Text font="body">{friend.first_name} {friend.last_name}</Text>
                          </HStack>
                        </Checkbox>
                      </HStack>
                    )
                  })}
                </VStack>
              </Box>
            )}
            <Text font="legal" color="fgMuted">
              {participants.length} {participants.length === 1 ? "person" : "people"} selected
            </Text>
          </VStack>

          <Divider />

          {/* Split method */}
          <VStack gap={2}>
            <Text font="label1">Split method *</Text>
            <VStack gap={2}>
              <Radio
                value="equally"
                checked={splitMethod === "equally"}
                onChange={(e) => setSplitMethod(e.target.value as SplitMethod)}
                name="splitMethod"
              >
                Split equally
              </Radio>
              <Radio
                value="reimbursement"
                checked={splitMethod === "reimbursement"}
                onChange={(e) => setSplitMethod(e.target.value as SplitMethod)}
                name="splitMethod"
              >
                I paid for them (they owe 100%)
              </Radio>
              <Radio
                value="unequally"
                checked={splitMethod === "unequally"}
                onChange={(e) => setSplitMethod(e.target.value as SplitMethod)}
                name="splitMethod"
              >
                Split unequally (exact amounts)
              </Radio>
              <Radio
                value="by_shares"
                checked={splitMethod === "by_shares"}
                onChange={(e) => setSplitMethod(e.target.value as SplitMethod)}
                name="splitMethod"
              >
                Split by shares
              </Radio>
              <Radio
                value="by_percentage"
                checked={splitMethod === "by_percentage"}
                onChange={(e) => setSplitMethod(e.target.value as SplitMethod)}
                name="splitMethod"
              >
                Split by percentages
              </Radio>
            </VStack>

            {/* Custom inputs for non-equal splits */}
            {splitMethod !== "equally" && splitMethod !== "reimbursement" && participants.length > 0 && (
              <Box bordered borderRadius={200} padding={2}>
                <VStack gap={2}>
                  <Text font="label2">
                    {splitMethod === "unequally" && "Enter amount for each person"}
                    {splitMethod === "by_shares" && "Enter shares for each person"}
                    {splitMethod === "by_percentage" && "Enter percentage for each person"}
                  </Text>
                  {participants.map((p) => (
                    <HStack key={p.user_id} gap={2} alignItems="center">
                      <Text font="body" minWidth="100px">{p.first_name}</Text>
                      <Box flexGrow={1}>
                        {splitMethod === "unequally" && (
                          <TextInput
                            type="number"
                            step="0.01"
                            value={customValues[p.user_id] || ""}
                            onChange={(e) => setCustomValues({ ...customValues, [p.user_id]: e.target.value })}
                            placeholder="0.00"
                            start={<Text paddingX={1}>$</Text>}
                            width="100%"
                          />
                        )}
                        {splitMethod === "by_shares" && (
                          <TextInput
                            type="number"
                            step="1"
                            value={customValues[p.user_id] || "1"}
                            onChange={(e) => setCustomValues({ ...customValues, [p.user_id]: e.target.value })}
                            placeholder="1"
                            width="100%"
                          />
                        )}
                        {splitMethod === "by_percentage" && (
                          <TextInput
                            type="number"
                            step="0.1"
                            value={customValues[p.user_id] || ""}
                            onChange={(e) => setCustomValues({ ...customValues, [p.user_id]: e.target.value })}
                            placeholder="0"
                            suffix="%"
                            width="100%"
                          />
                        )}
                      </Box>
                    </HStack>
                  ))}
                </VStack>
              </Box>
            )}
          </VStack>
        </VStack>
    </Tray>
  )
}
