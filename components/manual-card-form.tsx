"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Modal } from "@coinbase/cds-web/overlays/modal/Modal"
import { ModalHeader } from "@coinbase/cds-web/overlays/modal/ModalHeader"
import { ModalBody } from "@coinbase/cds-web/overlays/modal/ModalBody"
import { ModalFooter } from "@coinbase/cds-web/overlays/modal/ModalFooter"
import { Button } from "@coinbase/cds-web/buttons/Button"
import { VStack } from "@coinbase/cds-web/layout/VStack"
import { TextInput } from "@coinbase/cds-web/controls/TextInput"
import { toast } from "sonner"

interface ManualCardFormProps {
  visible: boolean
  onRequestClose: () => void
  editingCard?: any
  onCardUpdated?: () => void
}

export function ManualCardForm({ visible, onRequestClose, editingCard, onCardUpdated }: ManualCardFormProps) {
  const router = useRouter()
  const [cardName, setCardName] = useState("")
  const [cardNumber, setCardNumber] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Load editing card data when modal opens
  useEffect(() => {
    if (editingCard) {
      setCardName(editingCard.name || "")
      setCardNumber(editingCard.cardNumber || "")
    } else {
      setCardName("")
      setCardNumber("")
    }
  }, [editingCard])

  const handleSubmit = () => {
    if (!cardName.trim()) {
      toast.error("Please enter a card name")
      return
    }

    setIsSubmitting(true)

    if (editingCard) {
      // Update existing card
      const existingCards = localStorage.getItem("manual_cards")
      const cardsArray = existingCards ? JSON.parse(existingCards) : []
      const cardIndex = cardsArray.findIndex((c: any) => c.id === editingCard.id)

      if (cardIndex >= 0) {
        cardsArray[cardIndex] = {
          ...cardsArray[cardIndex],
          name: cardName.trim(),
          cardNumber: cardNumber.trim() || undefined,
        }
        localStorage.setItem("manual_cards", JSON.stringify(cardsArray))
        toast.success(`${cardName} updated successfully`)

        if (onCardUpdated) {
          onCardUpdated()
        }
      }
    } else {
      // Create a new manual card entry in localStorage
      const manualCard = {
        id: `manual_${Date.now()}`,
        name: cardName.trim(),
        cardNumber: cardNumber.trim() || undefined,
        institution: { name: "Manual Entry" },
        type: "credit",
        balance: { available: "0", ledger: "0" },
        currency: "USD",
        _source: "manual",
        createdAt: new Date().toISOString(),
      }

      // Get existing manual cards
      const existingCards = localStorage.getItem("manual_cards")
      const cardsArray = existingCards ? JSON.parse(existingCards) : []
      cardsArray.push(manualCard)
      localStorage.setItem("manual_cards", JSON.stringify(cardsArray))

      toast.success(`${cardName} added successfully`)

      // Navigate to the transactions page for this card
      router.push(`/transactions/${manualCard.id}`)
    }

    // Reset form
    setCardName("")
    setCardNumber("")
    setIsSubmitting(false)
    onRequestClose()
  }

  return (
    <Modal visible={visible} onRequestClose={onRequestClose}>
      <ModalHeader title={editingCard ? "Edit Card" : "Add Card Manually"} closeAccessibilityLabel="Close" />
      <ModalBody tabIndex={0}>
        <VStack gap={4} width="100%">
          <TextInput
            label="Card name"
            placeholder="Chase Sapphire Reserve"
            value={cardName}
            onChange={(e) => setCardName(e.currentTarget.value)}
            disabled={isSubmitting}
            helperText="Give your card a name you'll recognize"
          />
          <TextInput
            label="Last 4 digits (optional)"
            placeholder="1234"
            value={cardNumber}
            onChange={(e) => setCardNumber(e.currentTarget.value)}
            disabled={isSubmitting}
            maxLength={4}
            helperText="Help identify this card in your wallet"
          />
        </VStack>
      </ModalBody>
      <ModalFooter
        primaryAction={
          <Button onClick={handleSubmit} disabled={isSubmitting || !cardName.trim()}>
            {isSubmitting
              ? (editingCard ? "Updating..." : "Adding...")
              : (editingCard ? "Update Card" : "Add Card")}
          </Button>
        }
        secondaryAction={
          <Button onClick={onRequestClose} variant="secondary" disabled={isSubmitting}>
            Cancel
          </Button>
        }
      />
    </Modal>
  )
}
