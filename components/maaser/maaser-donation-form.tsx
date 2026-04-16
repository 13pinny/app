"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import type { MaaserDonation } from "@/lib/types"

interface MaaserDonationFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  donation: MaaserDonation | null
  onSubmit: (donation: Omit<MaaserDonation, "id" | "createdAt">) => void
  defaultMonth: string
}

export function MaaserDonationForm({ open, onOpenChange, donation, onSubmit, defaultMonth }: MaaserDonationFormProps) {
  const [formData, setFormData] = useState({
    amount: "",
    recipient: "",
    date: "",
    taxDeductible: false,
    notes: "",
  })

  useEffect(() => {
    if (donation) {
      setFormData({
        amount: donation.amount.toString(),
        recipient: donation.recipient,
        date: donation.date,
        taxDeductible: donation.taxDeductible,
        notes: donation.notes || "",
      })
    } else {
      // Default to first day of selected month
      const defaultDate = `${defaultMonth}-01`
      setFormData({
        amount: "",
        recipient: "",
        date: defaultDate,
        taxDeductible: false,
        notes: "",
      })
    }
  }, [donation, open, defaultMonth])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      amount: Number.parseFloat(formData.amount),
      recipient: formData.recipient,
      date: formData.date,
      taxDeductible: formData.taxDeductible,
      notes: formData.notes,
    })
    setFormData({
      amount: "",
      recipient: "",
      date: `${defaultMonth}-01`,
      taxDeductible: false,
      notes: "",
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{donation ? "Edit Donation" : "Add Donation"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount ($)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              placeholder="100.00"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="recipient">Recipient</Label>
            <Input
              id="recipient"
              value={formData.recipient}
              onChange={(e) => setFormData({ ...formData, recipient: e.target.value })}
              placeholder="Organization or person"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="taxDeductible"
              checked={formData.taxDeductible}
              onCheckedChange={(checked) => setFormData({ ...formData, taxDeductible: checked === true })}
            />
            <Label htmlFor="taxDeductible" className="cursor-pointer">
              Tax Deductible
            </Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Additional details..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{donation ? "Save Changes" : "Add Donation"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
