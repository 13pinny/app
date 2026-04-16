"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Pencil, Trash2 } from "lucide-react"
import type { MaaserDonation } from "@/lib/types"

interface MaaserTableProps {
  donations: MaaserDonation[]
  onEdit: (donation: MaaserDonation) => void
  onDelete: (id: string) => void
}

export function MaaserTable({ donations, onEdit, onDelete }: MaaserTableProps) {
  if (donations.length === 0) {
    return (
      <div className="border rounded-lg p-8 text-center text-muted-foreground">
        No donations recorded for this month. Click "Add Donation" to get started.
      </div>
    )
  }

  const sortedDonations = [...donations].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Recipient</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead>Tax Deductible</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedDonations.map((donation) => (
            <TableRow key={donation.id}>
              <TableCell>{new Date(donation.date).toLocaleDateString()}</TableCell>
              <TableCell className="font-medium">{donation.recipient}</TableCell>
              <TableCell className="text-right font-mono">${donation.amount.toFixed(2)}</TableCell>
              <TableCell>
                {donation.taxDeductible ? (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    Yes
                  </Badge>
                ) : (
                  <Badge variant="outline">No</Badge>
                )}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                {donation.notes || "-"}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => onEdit(donation)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm("Delete this donation?")) {
                        onDelete(donation.id)
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
