"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@coinbase/cds-web/buttons/Button"
import { IconButton } from "@coinbase/cds-web/buttons/IconButton"
import { Box } from "@coinbase/cds-web/layout/Box"
import { VStack } from "@coinbase/cds-web/layout/VStack"
import { HStack } from "@coinbase/cds-web/layout/HStack"
import { Text } from "@coinbase/cds-web/typography/Text"
import { NavigationBar } from "@coinbase/cds-web/navigation/NavigationBar"
import { Tag } from "@coinbase/cds-web/tag/Tag"
import { DotCount } from "@coinbase/cds-web/dots/DotCount"
import { Modal } from "@coinbase/cds-web/overlays/modal/Modal"
import { ModalHeader } from "@coinbase/cds-web/overlays/modal/ModalHeader"
import { ModalBody } from "@coinbase/cds-web/overlays/modal/ModalBody"
import { toast } from "sonner"
import Script from "next/script"
import { ImportDialog } from "@/components/import-dialog"
import { ManualCardForm } from "@/components/manual-card-form"

declare global {
  interface Window {
    TellerConnect: {
      setup: (config: {
        applicationId: string
        environment: string
        products: string[]
        selectAccount: string
        onSuccess: (enrollment: {
          accessToken: string
          user: { id: string }
          enrollment: { id: string; institution: { name: string } }
          signatures?: string[]
        }) => void
        onInit?: () => void
        onExit?: () => void
      }) => {
        open: () => void
        destroy: () => void
      }
    }
  }
}

export default function EnrollPage() {
  const router = useRouter()
  const [tellerConnect, setTellerConnect] = useState<ReturnType<typeof window.TellerConnect.setup> | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [showAddMethodModal, setShowAddMethodModal] = useState(false)
  const [showManualCardForm, setShowManualCardForm] = useState(false)
  const [editingCard, setEditingCard] = useState<any>(null)
  const [enrollments, setEnrollments] = useState<Array<{
    accessToken: string
    institution: string
    enrollmentId: string
    userId: string
  }>>([])
  const [manualCards, setManualCards] = useState<Array<any>>([])
  const [enrollmentHealth, setEnrollmentHealth] = useState<Record<string, { healthy: boolean; error?: string }>>({})

  // Check health of all enrollments (with caching to prevent rate limiting)
  useEffect(() => {
    const HEALTH_CHECK_CACHE_KEY = "enrollment_health_cache"
    const CACHE_DURATION = 2 * 60 * 1000 // 2 minutes

    const checkEnrollmentHealth = async () => {
      // Check if we have a recent cached result
      if (typeof window !== "undefined") {
        const cached = localStorage.getItem(HEALTH_CHECK_CACHE_KEY)
        if (cached) {
          try {
            const { timestamp, data } = JSON.parse(cached)
            if (Date.now() - timestamp < CACHE_DURATION) {
              setEnrollmentHealth(data)
              return
            }
          } catch (e) {
            // Invalid cache, proceed with fresh check
          }
        }
      }

      const healthStatus: Record<string, { healthy: boolean; error?: string }> = {}

      for (const enrollment of enrollments) {
        try {
          const response = await fetch("/api/teller/accounts", {
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${enrollment.accessToken}`,
            },
          })

          if (response.ok) {
            healthStatus[enrollment.enrollmentId] = { healthy: true }
          } else {
            const errorData = await response.json()
            healthStatus[enrollment.enrollmentId] = {
              healthy: false,
              error: errorData.error?.message || "Connection issue"
            }
          }
        } catch (error) {
          healthStatus[enrollment.enrollmentId] = {
            healthy: false,
            error: "Failed to check status"
          }
        }
      }

      setEnrollmentHealth(healthStatus)

      // Cache the result
      if (typeof window !== "undefined") {
        localStorage.setItem(HEALTH_CHECK_CACHE_KEY, JSON.stringify({
          timestamp: Date.now(),
          data: healthStatus
        }))
      }
    }

    if (enrollments.length > 0) {
      checkEnrollmentHealth()
    }
  }, [enrollments])

  useEffect(() => {
    // Migrate old single-token storage to new multi-token storage
    const oldToken = localStorage.getItem("teller_access_token")
    const oldInfo = localStorage.getItem("teller_enrollment_info")

    if (oldToken && oldInfo) {
      const info = JSON.parse(oldInfo)
      const migratedEnrollment = {
        accessToken: oldToken,
        institution: info.institution,
        enrollmentId: info.enrollmentId,
        userId: info.userId,
      }

      // Save to new format
      localStorage.setItem("teller_enrollments", JSON.stringify([migratedEnrollment]))

      // Remove old keys
      localStorage.removeItem("teller_access_token")
      localStorage.removeItem("teller_enrollment_info")

      setEnrollments([migratedEnrollment])
    } else {
      // Load existing enrollments
      const existingEnrollments = localStorage.getItem("teller_enrollments")
      if (existingEnrollments) {
        setEnrollments(JSON.parse(existingEnrollments))
      }
    }

    // Load manual cards from localStorage
    const loadManualCards = () => {
      const cardsStr = localStorage.getItem("manual_cards")
      const cards = cardsStr ? JSON.parse(cardsStr) : []
      setManualCards(cards)
    }

    loadManualCards()
  }, [])

  const initTellerConnect = () => {
    if (typeof window === "undefined" || !window.TellerConnect) return null

    try {
      const tc = window.TellerConnect.setup({
        applicationId: process.env.NEXT_PUBLIC_TELLER_APPLICATION_ID || "",
        environment: process.env.NEXT_PUBLIC_TELLER_ENVIRONMENT || "sandbox",
        products: ["balance", "transactions"],
        selectAccount: "multiple",
        onInit: () => {
          console.log("Teller Connect initialized")
          setIsReady(true)
        },
        onSuccess: (enrollment) => {
          console.log("Enrollment successful:", enrollment)

          // Create new enrollment entry
          const newEnrollment = {
            accessToken: enrollment.accessToken,
            institution: enrollment.enrollment.institution.name,
            enrollmentId: enrollment.enrollment.id,
            userId: enrollment.user.id
          }

          // Get existing enrollments and add the new one
          const existingEnrollments = localStorage.getItem("teller_enrollments")
          const enrollmentsArray = existingEnrollments ? JSON.parse(existingEnrollments) : []

          // Check if this enrollment already exists (by enrollmentId)
          const existingIndex = enrollmentsArray.findIndex((e: any) => e.enrollmentId === newEnrollment.enrollmentId)
          if (existingIndex >= 0) {
            // Update existing enrollment
            enrollmentsArray[existingIndex] = newEnrollment
          } else {
            // Add new enrollment
            enrollmentsArray.push(newEnrollment)
          }

          // Save to localStorage
          localStorage.setItem("teller_enrollments", JSON.stringify(enrollmentsArray))

          // Clear health check cache so it refreshes with the new enrollment
          localStorage.removeItem("enrollment_health_cache")

          setEnrollments(enrollmentsArray)

          setIsEnrolling(false)
          toast.success(`Successfully connected to ${enrollment.enrollment.institution.name}!`)
        },
        onExit: () => {
          console.log("User closed Teller Connect")
          setIsEnrolling(false)
        }
      })

      setTellerConnect(tc)
      return tc
    } catch (error) {
      console.error("Error initializing Teller Connect:", error)
      toast.error("Failed to initialize Teller Connect. Please check your configuration.")
      return null
    }
  }

  const handleConnect = (enrollmentIdToRepair?: string) => {
    if (!process.env.NEXT_PUBLIC_TELLER_APPLICATION_ID) {
      toast.error("Teller Connect is not configured. Please add it to your .env.local file.")
      return
    }

    // If we're repairing an enrollment, create a new TellerConnect instance with that enrollment
    if (enrollmentIdToRepair) {
      // Destroy existing instance
      if (tellerConnect) {
        try {
          tellerConnect.destroy()
        } catch (e) {
          console.error("Error destroying TellerConnect:", e)
        }
      }

      // Create new instance with enrollment parameter to repair
      const setupConfig: any = {
        applicationId: process.env.NEXT_PUBLIC_TELLER_APPLICATION_ID || "",
        environment: process.env.NEXT_PUBLIC_TELLER_ENVIRONMENT || "sandbox",
        products: ["balance", "transactions"],
        selectAccount: "multiple",
        enrollment: enrollmentIdToRepair, // This tells Teller to repair this specific enrollment
        onSuccess: (enrollment: any) => {
          console.log("Enrollment repaired successfully:", enrollment)

          // Update the enrollment in localStorage with new token
          const existingEnrollments = localStorage.getItem("teller_enrollments")
          const enrollmentsArray = existingEnrollments ? JSON.parse(existingEnrollments) : []

          // Find and update the repaired enrollment
          const existingIndex = enrollmentsArray.findIndex((e: any) => e.enrollmentId === enrollmentIdToRepair)
          if (existingIndex >= 0) {
            enrollmentsArray[existingIndex] = {
              accessToken: enrollment.accessToken,
              institution: enrollment.enrollment.institution.name,
              enrollmentId: enrollment.enrollment.id,
              userId: enrollment.user.id
            }
          }

          localStorage.setItem("teller_enrollments", JSON.stringify(enrollmentsArray))

          // Clear health check cache so it refreshes with the new token
          localStorage.removeItem("enrollment_health_cache")

          setEnrollments(enrollmentsArray)

          setIsEnrolling(false)
          toast.success(`Successfully reconnected to ${enrollment.enrollment.institution.name}!`)
        },
        onExit: () => {
          console.log("User closed Teller Connect")
          setIsEnrolling(false)
        }
      }

      const tc = window.TellerConnect.setup(setupConfig)
      setIsEnrolling(true)
      tc.open()
      return
    }

    // Otherwise, use normal flow for new enrollments
    let tc = tellerConnect
    if (!tc && typeof window !== "undefined" && window.TellerConnect) {
      tc = initTellerConnect()
    }

    if (!tc) {
      toast.error("Teller Connect is not ready. Please refresh the page.")
      return
    }

    setIsEnrolling(true)
    tc.open()
  }

  const handleDisconnect = (enrollmentId: string, institution: string) => {
    const updatedEnrollments = enrollments.filter(e => e.enrollmentId !== enrollmentId)
    localStorage.setItem("teller_enrollments", JSON.stringify(updatedEnrollments))
    setEnrollments(updatedEnrollments)
    toast.success(`Disconnected from ${institution}`)
  }

  const handleDeleteManualCard = (cardId: string, cardName: string) => {
    const updatedCards = manualCards.filter(c => c.id !== cardId)
    localStorage.setItem("manual_cards", JSON.stringify(updatedCards))
    setManualCards(updatedCards)
    toast.success(`${cardName} removed`)
  }

  const handleCardUpdated = () => {
    // Reload manual cards after update
    const cardsStr = localStorage.getItem("manual_cards")
    if (cardsStr) {
      setManualCards(JSON.parse(cardsStr))
    }
    setEditingCard(null)
  }

  const handleViewAccounts = () => {
    router.push("/")
  }

  return (
    <>
      <Script
        src="https://cdn.teller.io/connect/connect.js"
        onLoad={initTellerConnect}
        strategy="lazyOnload"
      />

      <Box background="bg" minHeight="100vh" display="flex" flexDirection="column" width="100%">
        <NavigationBar
          position="sticky"
          top={0}
          borderedBottom
          start={
            <IconButton
              name="backArrow"
              accessibilityLabel="Back to Dashboard"
              onClick={() => router.push("/")}
              variant="secondary"
              transparent
            />
          }
        />

        <Box as="main" flexGrow={1} width="100%">
          <Box paddingY={8} paddingX={6} width="100%">
            <VStack gap={6} width="100%">
              <VStack gap={1}>
                <Text font="display2">Connect Your Bank Account</Text>
                <Text font="body" color="fgMuted">
                  Securely connect your bank account using Teller Connect
                </Text>
              </VStack>

          {(enrollments.length > 0 || manualCards.length > 0) ? (
            <>
              <Box bordered borderRadius={200} padding={5} background="bgAlternate" width="100%">
                <VStack gap={4} width="100%">
                  <HStack justifyContent="space-between" alignItems="center" width="100%">
                    <HStack gap={1.5} alignItems="center">
                      <Text font="title3">
                        Connected Accounts
                      </Text>
                      <DotCount
                        count={enrollments.length + manualCards.length}
                        styles={{
                          container: {
                            backgroundColor: 'var(--color-bgPrimary)',
                            borderColor: 'var(--color-fgPrimary)',
                          },
                        }}
                      />
                    </HStack>
                    <Button onClick={() => setShowAddMethodModal(true)} disabled={isEnrolling}>
                      {isEnrolling ? "Connecting..." : "Connect Another Account"}
                    </Button>
                  </HStack>
                  <VStack gap={3} width="100%">
                    {/* Teller Enrollments */}
                    {enrollments.map((enrollment) => {
                      const health = enrollmentHealth[enrollment.enrollmentId]
                      const isDisconnected = health && !health.healthy

                      return (
                        <Box
                          key={enrollment.enrollmentId}
                          bordered
                          borderRadius={200}
                          padding={3}
                          borderColor={isDisconnected ? "bgNegative" : "bgLine"}
                          background={isDisconnected ? "bgNegativeWash" : "bg"}
                          width="100%"
                        >
                          <HStack justifyContent="space-between" alignItems="center" width="100%">
                            <VStack gap={1.5}>
                              <HStack gap={1.5} alignItems="center" flexWrap="wrap">
                                <Text font="label1">Institution:</Text>
                                <Text font="body" color="fgMuted">{enrollment.institution}</Text>
                                {isDisconnected && (
                                  <Tag colorScheme="red">Disconnected</Tag>
                                )}
                                {health?.healthy && (
                                  <Tag colorScheme="green">Connected</Tag>
                                )}
                              </HStack>
                              {isDisconnected && health.error && (
                                <Text font="caption" color="fgNegative">
                                  {health.error}
                                </Text>
                              )}
                              <HStack gap={1}>
                                <Text font="label1">Enrollment ID:</Text>
                                <Text font="caption" color="fgMuted">{enrollment.enrollmentId}</Text>
                              </HStack>
                              <HStack gap={1}>
                                <Text font="label1">User ID:</Text>
                                <Text font="caption" color="fgMuted">{enrollment.userId}</Text>
                              </HStack>
                            </VStack>
                            <HStack gap={2}>
                              {isDisconnected && (
                                <Button
                                  variant="primary"
                                  compact
                                  onClick={() => {
                                    // Repair the existing enrollment instead of creating a new one
                                    handleConnect(enrollment.enrollmentId)
                                  }}
                                  disabled={!isReady || isEnrolling}
                                >
                                  Reconnect
                                </Button>
                              )}
                              <Button
                                variant="negative"
                                compact
                                onClick={() => handleDisconnect(enrollment.enrollmentId, enrollment.institution)}
                              >
                                Remove
                              </Button>
                            </HStack>
                          </HStack>
                        </Box>
                      )
                    })}

                    {/* Manual Cards */}
                    {manualCards.map((card) => (
                      <Box
                        key={card.id}
                        bordered
                        borderRadius={200}
                        padding={3}
                        borderColor="bgLine"
                        background="bg"
                        width="100%"
                      >
                        <HStack justifyContent="space-between" alignItems="center" width="100%">
                          <VStack gap={1.5}>
                            <HStack gap={1.5} alignItems="center" flexWrap="wrap">
                              <Text font="label1">Card:</Text>
                              <Text font="body" color="fgMuted">{card.name}</Text>
                              <Tag colorScheme="blue">Manual</Tag>
                            </HStack>
                            {card.cardNumber && (
                              <HStack gap={1}>
                                <Text font="label1">Last 4 digits:</Text>
                                <Text font="caption" color="fgMuted">••{card.cardNumber}</Text>
                              </HStack>
                            )}
                            <HStack gap={1}>
                              <Text font="label1">Added:</Text>
                              <Text font="caption" color="fgMuted">{new Date(card.createdAt).toLocaleDateString()}</Text>
                            </HStack>
                          </VStack>
                          <HStack gap={2}>
                            <Button
                              variant="secondary"
                              compact
                              onClick={() => setEditingCard(card)}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="negative"
                              compact
                              onClick={() => handleDeleteManualCard(card.id, card.name)}
                            >
                              Remove
                            </Button>
                          </HStack>
                        </HStack>
                      </Box>
                    ))}
                  </VStack>
                </VStack>
              </Box>
            </>
          ) : (
            <Box bordered borderRadius={200} padding={5} background="bgAlternate" width="100%">
              <VStack gap={4} width="100%">
                <VStack gap={1.5}>
                  <Text font="title3">Get Started</Text>
                  <Text font="body" color="fgMuted">
                    Click the button below to securely connect your bank account. You'll be able to:
                  </Text>
                  <VStack gap={0.5} paddingStart={2}>
                    <Text font="caption" color="fgMuted">• View your credit card accounts and balances</Text>
                    <Text font="caption" color="fgMuted">• See transaction history</Text>
                    <Text font="caption" color="fgMuted">• Create shared expenses with Splitwise</Text>
                  </VStack>
                </VStack>

                <Box background="accentSubtleBlue" bordered borderColor="accentBoldBlue" borderRadius={200} padding={3} width="100%">
                  <VStack gap={1}>
                    <Text font="label1" color="fgPrimary">
                      🔒 Secure Connection
                    </Text>
                    <Text font="caption" color="fg">
                      Teller Connect uses bank-level encryption. Your credentials are never stored on our servers.
                    </Text>
                  </VStack>
                </Box>

                {process.env.NEXT_PUBLIC_TELLER_ENVIRONMENT === "sandbox" && (
                  <Box background="accentSubtleYellow" bordered borderColor="accentBoldYellow" borderRadius={200} padding={3} width="100%">
                    <VStack gap={1.5}>
                      <Text font="label1" color="fg">
                        🧪 Sandbox Mode
                      </Text>
                      <Text font="caption" color="fg">
                        You're in sandbox mode. Use these credentials to test:
                      </Text>
                      <Box background="bgWarningWash" padding={2} borderRadius={100}>
                        <VStack gap={0.5}>
                          <Text font="caption">Username: <Text font="label1" as="span">username</Text></Text>
                          <Text font="caption">Password: <Text font="label1" as="span">password</Text></Text>
                        </VStack>
                      </Box>
                    </VStack>
                  </Box>
                )}

                <Box paddingTop={2} width="100%">
                  <Button
                    onClick={() => setShowAddMethodModal(true)}
                    disabled={isEnrolling}
                  >
                    {isEnrolling ? "Connecting..." : "Connect Bank Account"}
                  </Button>
                </Box>
              </VStack>
            </Box>
          )}
            </VStack>
          </Box>
        </Box>
      </Box>

      <Modal visible={showAddMethodModal} onRequestClose={() => setShowAddMethodModal(false)}>
        <ModalHeader title="How would you like to connect?" closeAccessibilityLabel="Close" />
        <ModalBody tabIndex={0}>
          <VStack gap={3} width="100%">
            <VStack gap={2} width="100%">
              <Box
                bordered
                borderRadius={200}
                padding={4}
                background="bg"
                width="100%"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setShowAddMethodModal(false)
                  handleConnect()
                }}
              >
                <VStack gap={0.5}>
                  <Text font="label1">Connect with your bank</Text>
                  <Text font="caption" color="fgMuted">
                    Securely link your account with bank-level encryption
                  </Text>
                </VStack>
              </Box>
              <Box
                bordered
                borderRadius={200}
                padding={4}
                background="bg"
                width="100%"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setShowAddMethodModal(false)
                  setShowManualCardForm(true)
                }}
              >
                <VStack gap={0.5}>
                  <Text font="label1">Add card manually</Text>
                  <Text font="caption" color="fgMuted">
                    Import transactions from a file later
                  </Text>
                </VStack>
              </Box>
            </VStack>
          </VStack>
        </ModalBody>
      </Modal>

      <ManualCardForm
        visible={showManualCardForm || !!editingCard}
        onRequestClose={() => {
          setShowManualCardForm(false)
          setEditingCard(null)
        }}
        editingCard={editingCard}
        onCardUpdated={handleCardUpdated}
      />
    </>
  )
}
