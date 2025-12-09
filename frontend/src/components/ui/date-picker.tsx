"use client"

import * as React from "react"
import { format, subYears, startOfDay } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface DatePickerProps {
  value?: string // ISO date string (YYYY-MM-DD)
  onChange: (date: string) => void
  placeholder?: string
  minDate?: Date
  maxDate?: Date
  minAge?: number // Minimum age in years
  disabled?: boolean
  className?: string
  required?: boolean
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  minDate,
  maxDate,
  minAge,
  disabled = false,
  className,
  required = false,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [error, setError] = React.useState<string>("")
  
  const selectedDate = value ? new Date(value) : undefined

  // Calculate maxDate based on minAge if provided
  const calculatedMaxDate = React.useMemo(() => {
    if (minAge !== undefined) {
      const today = startOfDay(new Date())
      return subYears(today, minAge)
    }
    return maxDate
  }, [minAge, maxDate])

  const handleSelect = (date: Date | undefined) => {
    if (date) {
      // Validate minimum age if specified
      if (minAge !== undefined) {
        const today = startOfDay(new Date())
        const selected = startOfDay(date)
        const age = today.getFullYear() - selected.getFullYear()
        const monthDiff = today.getMonth() - selected.getMonth()
        const dayDiff = today.getDate() - selected.getDate()
        
        const actualAge = monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) 
          ? age - 1 
          : age

        if (actualAge < minAge) {
          setError(`You must be at least ${minAge} years old`)
          return
        }
      }

      // Format as YYYY-MM-DD
      const formattedDate = format(date, "yyyy-MM-dd")
      setError("")
      onChange(formattedDate)
      setOpen(false)
    }
  }

  return (
    <div className="w-full">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !selectedDate && "text-muted-foreground",
              error && "border-red-500",
              className
            )}
            disabled={disabled}
            type="button"
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {selectedDate ? format(selectedDate, "PPP") : <span>{placeholder}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={handleSelect}
            disabled={(date) => {
              if (minDate && date < minDate) return true
              if (calculatedMaxDate && date > calculatedMaxDate) return true
              return false
            }}
            captionLayout="dropdown"
            fromYear={minAge ? new Date().getFullYear() - 120 : undefined}
            toYear={new Date().getFullYear()}
            initialFocus
            required={required}
          />
        </PopoverContent>
      </Popover>
      {error && (
        <p className="text-sm text-red-500 mt-1">{error}</p>
      )}
    </div>
  )
}

