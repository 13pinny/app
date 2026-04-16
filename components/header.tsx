"use client"

import { Button } from "@/components/ui/button"
import { useTheme } from "next-themes"
import { Moon, Sun, Plus, Upload, BarChart3, DollarSign, Heart, LayoutGrid, Receipt, Mail, Bell } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface HeaderProps {
  onAddTicket: () => void
  onImport: () => void
  onRecordSale: () => void
  showDashboard: boolean
  onToggleDashboard: () => void
  currentView: "inventory" | "maaser" | "cashback" | "master" | "expenses" | "pending" | "alerts"
  onViewChange: (view: "inventory" | "maaser" | "cashback" | "master" | "expenses" | "pending" | "alerts") => void
  pendingCount?: number
  alertCount?: number
}

export function Header({
  onAddTicket,
  onImport,
  onRecordSale,
  showDashboard,
  onToggleDashboard,
  currentView,
  onViewChange,
  pendingCount = 0,
  alertCount = 0,
}: HeaderProps) {
  const { theme, setTheme } = useTheme()

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">JJ</span>
          </div>
          <h1 className="text-xl font-bold">JeruJam</h1>
          <span className="text-xs text-muted-foreground hidden sm:inline">Ticket Inventory</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={currentView === "inventory" ? "default" : "outline"}
            size="sm"
            onClick={() => onViewChange("inventory")}
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            Inventory
          </Button>
          <Button
            variant={currentView === "maaser" ? "default" : "outline"}
            size="sm"
            onClick={() => onViewChange("maaser")}
          >
            <Heart className="h-4 w-4 mr-2" />
            Maaser
          </Button>
          <Button
            variant={currentView === "cashback" ? "default" : "outline"}
            size="sm"
            onClick={() => onViewChange("cashback")}
          >
            <DollarSign className="h-4 w-4 mr-2" />
            Cash Back
          </Button>
          <Button
            variant={currentView === "master" ? "default" : "outline"}
            size="sm"
            onClick={() => onViewChange("master")}
          >
            <LayoutGrid className="h-4 w-4 mr-2" />
            Master
          </Button>
          <Button
            variant={currentView === "expenses" ? "default" : "outline"}
            size="sm"
            onClick={() => onViewChange("expenses")}
          >
            <Receipt className="h-4 w-4 mr-2" />
            Expenses
          </Button>
          <Button
            variant={currentView === "alerts" ? "default" : "outline"}
            size="sm"
            onClick={() => onViewChange("alerts")}
            className="relative"
          >
            <Bell className="h-4 w-4 mr-2" />
            Alerts
            {alertCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
              >
                {alertCount}
              </Badge>
            )}
          </Button>
          <Button
            variant={currentView === "pending" ? "default" : "outline"}
            size="sm"
            onClick={() => onViewChange("pending")}
            className="relative"
          >
            <Mail className="h-4 w-4 mr-2" />
            Pending
            {pendingCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
              >
                {pendingCount}
              </Badge>
            )}
          </Button>

          {currentView === "inventory" && (
            <>
              <Button variant={showDashboard ? "secondary" : "outline"} size="sm" onClick={onToggleDashboard}>
                <BarChart3 className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
              <Button variant="outline" size="sm" onClick={onImport}>
                <Upload className="h-4 w-4 mr-2" />
                Import
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onRecordSale}
                className="bg-green-500/10 border-green-500/50 text-green-600 hover:bg-green-500/20 dark:text-green-400"
              >
                <DollarSign className="h-4 w-4 mr-2" />
                Record Sale
              </Button>
              <Button size="sm" onClick={onAddTicket}>
                <Plus className="h-4 w-4 mr-2" />
                Add Ticket
              </Button>
            </>
          )}

          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
