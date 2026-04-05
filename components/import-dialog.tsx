"use client"

import { useState, useRef } from "react"
import { Upload, FileText, AlertCircle, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { Modal } from "@coinbase/cds-web/overlays/modal/Modal"
import { ModalHeader } from "@coinbase/cds-web/overlays/modal/ModalHeader"
import { ModalBody } from "@coinbase/cds-web/overlays/modal/ModalBody"
import { ModalFooter } from "@coinbase/cds-web/overlays/modal/ModalFooter"
import { Button } from "@coinbase/cds-web/buttons/Button"
import { Card } from "@coinbase/cds-web/cards/Card"
import { Box, VStack, HStack, Divider } from "@coinbase/cds-web/layout"
import { Text } from "@coinbase/cds-web/typography/Text"
import { Tag } from "@coinbase/cds-web/tag/Tag"
import { Checkbox } from "@coinbase/cds-web/controls/Checkbox"
import { Icon } from "@coinbase/cds-web/icons/Icon"
import { Spinner } from "@coinbase/cds-web/loaders/Spinner"
import type { ImportPreview, ImportResult } from "@/types/import"

interface ImportDialogProps {
  onImportComplete?: () => void
}

export function ImportDialog({ onImportComplete }: ImportDialogProps) {
  const [visible, setVisible] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (file: File) => {
    if (!file) return

    // Check file type
    const fileName = file.name.toLowerCase()
    if (!fileName.endsWith(".ofx") && !fileName.endsWith(".qfx") && !fileName.endsWith(".csv")) {
      toast.error("Please upload an OFX, QFX, or CSV file")
      return
    }

    setIsLoading(true)
    setPreview(null)
    setImportResult(null)

    try {
      const fileContent = await file.text()

      const response = await fetch("/api/applecard/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fileContent }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to parse file")
      }

      const previewData: ImportPreview = await response.json()
      setPreview(previewData)
      toast.success(`Found ${previewData.totalTransactions} transactions`)
    } catch (error) {
      console.error("Import error:", error)
      toast.error(error instanceof Error ? error.message : "Failed to import file")
    } finally {
      setIsLoading(false)
    }
  }

  const handleImportConfirm = async () => {
    if (!preview) return

    setIsLoading(true)

    try {
      const response = await fetch("/api/applecard/import", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          account: preview.account,
          transactions: preview.transactions,
          skipDuplicates,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to import transactions")
      }

      const result: ImportResult = await response.json()
      setImportResult(result)
      toast.success(`Imported ${result.importedCount} transactions`)

      // Call callback after successful import
      if (onImportComplete) {
        setTimeout(onImportComplete, 1000)
      }
    } catch (error) {
      console.error("Import confirm error:", error)
      toast.error(error instanceof Error ? error.message : "Failed to import transactions")
    } finally {
      setIsLoading(false)
    }
  }

  const handleReset = () => {
    setPreview(null)
    setImportResult(null)
    setSkipDuplicates(true)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleClose = () => {
    handleReset()
    setVisible(false)
  }

  return (
    <>
      <Button variant="secondary" compact startIcon="upload" onClick={() => setVisible(true)}>
        Import
      </Button>

      <Modal visible={visible} onRequestClose={handleClose}>
        <ModalHeader
          title="Import Transactions"
          closeAccessibilityLabel="Close"
        />
        <ModalBody tabIndex={0}>
          <VStack gap={4} width="100%">
            <Text font="body" color="fgMuted">
              Upload an OFX, QFX, or CSV file from your financial institution
            </Text>
            {/* File Upload */}
            {!preview && !importResult && !isLoading && (
              <Box
                bordered
                borderRadius={200}
                padding={6}
                style={{
                  borderStyle: 'dashed',
                  cursor: 'pointer',
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <VStack gap={2} alignItems="center" width="100%">
                  <Icon name="upload" size="l" color="fgMuted" />
                  <Text font="label1" textAlign="center">Click to upload or drag and drop</Text>
                  <Text font="caption" color="fgMuted" textAlign="center">
                    OFX, QFX, or CSV files
                  </Text>
                </VStack>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".ofx,.qfx,.csv"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleFileSelect(file)
                  }}
                />
              </Box>
            )}

            {/* Loading State */}
            {isLoading && (
              <VStack gap={3} alignItems="center" paddingY={6}>
                <Spinner size={3} />
                <Text font="label2" color="fgMuted">
                  {importResult ? "Importing transactions..." : "Processing file..."}
                </Text>
              </VStack>
            )}

            {/* Preview */}
            {preview && !importResult && !isLoading && (
              <VStack gap={4} width="100%">
                <Card>
                  <Box padding={4}>
                    <VStack gap={3}>
                      <HStack justifyContent="space-between" alignItems="center">
                        <VStack gap={0.5}>
                          <Text font="label1">{preview.account.institutionName}</Text>
                          <Text font="caption" color="fgMuted">
                            {preview.account.accountType === "credit" ? "Credit Card" : "Account"} ending in {preview.account.accountId}
                          </Text>
                        </VStack>
                        <Tag colorScheme="blue">{preview.fileType.toUpperCase()}</Tag>
                      </HStack>

                      <Divider />

                      <HStack gap={4} justifyContent="space-around">
                        <VStack gap={0.5}>
                          <Text font="caption" color="fgMuted">Total Transactions</Text>
                          <Text font="label1">{preview.totalTransactions}</Text>
                        </VStack>
                        <VStack gap={0.5}>
                          <Text font="caption" color="fgMuted">Potential Duplicates</Text>
                          <Text font="label1">{preview.duplicates.length}</Text>
                        </VStack>
                      </HStack>

                      {preview.duplicates.length > 0 && (
                        <>
                          <Divider />
                          <HStack gap={2} alignItems="flex-start">
                            <Icon name="warning" size="s" color="fgWarning" />
                            <VStack gap={1} style={{ flex: 1 }}>
                              <Text font="label1">Duplicate Transactions Found</Text>
                              <Text font="caption" color="fgMuted">
                                {preview.duplicates.length} transaction{preview.duplicates.length !== 1 ? "s" : ""} may already exist in your account
                              </Text>
                              <HStack gap={2} alignItems="center" paddingTop={1}>
                                <Checkbox
                                  checked={skipDuplicates}
                                  onChange={(e: any) => setSkipDuplicates(e.target.checked)}
                                />
                                <Text font="caption" style={{ cursor: 'pointer' }} onClick={() => setSkipDuplicates(!skipDuplicates)}>
                                  Skip duplicate transactions
                                </Text>
                              </HStack>
                            </VStack>
                          </HStack>
                        </>
                      )}
                    </VStack>
                  </Box>
                </Card>
              </VStack>
            )}

            {/* Import Result */}
            {importResult && !isLoading && (
              <VStack gap={4} width="100%">
                <VStack gap={3} alignItems="center" paddingY={6}>
                  <Icon name="checkmark" size="l" color="fgPositive" />
                  <Text font="title3">Import Complete!</Text>
                  <Text font="label2" color="fgMuted">
                    Successfully imported {importResult.importedCount} transaction{importResult.importedCount !== 1 ? "s" : ""}
                  </Text>
                </VStack>

                <Card>
                  <Box padding={4}>
                    <VStack gap={2}>
                      <HStack justifyContent="space-between" alignItems="center">
                        <Text font="label2" color="fgMuted">Imported</Text>
                        <Text font="label1">{importResult.importedCount}</Text>
                      </HStack>
                      {importResult.duplicatesSkipped > 0 && (
                        <HStack justifyContent="space-between" alignItems="center">
                          <Text font="label2" color="fgMuted">Skipped (duplicates)</Text>
                          <Text font="label1">{importResult.duplicatesSkipped}</Text>
                        </HStack>
                      )}
                    </VStack>
                  </Box>
                </Card>
              </VStack>
            )}
          </VStack>
        </ModalBody>

        {/* Modal Footers */}
        {preview && !importResult && !isLoading && (
          <ModalFooter
            primaryAction={
              <Button onClick={handleImportConfirm} disabled={isLoading}>
                Import {skipDuplicates && preview.duplicates.length > 0
                  ? `${preview.totalTransactions - preview.duplicates.length} transactions`
                  : `${preview.totalTransactions} transactions`}
              </Button>
            }
            secondaryAction={
              <Button onClick={handleReset} variant="secondary">
                Cancel
              </Button>
            }
          />
        )}

        {importResult && !isLoading && (
          <ModalFooter
            primaryAction={
              <Button onClick={handleClose}>Done</Button>
            }
          />
        )}
      </Modal>
    </>
  )
}
