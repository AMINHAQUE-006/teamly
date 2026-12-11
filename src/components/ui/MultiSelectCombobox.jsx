"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandList,
  CommandItem,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"


export function MultiSelectCombobox({
  options,
  placeholder = "Select options...",
  onChange,
  defaultValue = [],
  isError,
  isPending,
}) {
  const [open, setOpen] = React.useState(false)
  const [selected, setSelected] = React.useState(defaultValue)

  const toggleSelection = (value) => {
    let updated
    if (selected.includes(value)) {
      updated = selected.filter((v) => v !== value)
    } else {
      updated = [...selected, value]
    }
    setSelected(updated)
    onChange?.(updated)
  }

  const selectedLabels = options
    .filter((opt) => selected.includes(opt.value))
    .map((opt) => opt.label)
    .join(", ")

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {selectedLabels || placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="p-0 w-(--radix-popover-trigger-width)">
  <Command>
    <CommandInput placeholder="Search..." />

    <CommandList>
    {isPending ? (
      <CommandEmpty>Loading...</CommandEmpty>
    ) : isError ? (
      <CommandEmpty>Something went wrong.</CommandEmpty>
    ) : options.length === 0 ? (
      <CommandEmpty>No option found.</CommandEmpty>
    ) : (
      <CommandGroup>
        {options.map((opt) => (
          <CommandItem
            key={opt.value}
            onSelect={() => toggleSelection(opt.value)}
            className="flex items-center justify-between"
          >
            <div className="flex items-center space-x-2">
              <span aria-hidden="true" className={cn("flex size-4 items-center justify-center rounded-sm border", selected.includes(opt.value) && "bg-primary text-primary-foreground")}>{selected.includes(opt.value) && <Check className="size-3" />}</span>
              <span>{opt.label}</span>
            </div>
            {selected.includes(opt.value) && (
              <Check className="h-4 w-4 text-primary" />
            )}
          </CommandItem>
        ))}
      </CommandGroup>
    )}
    </CommandList>
  </Command>
</PopoverContent>

    </Popover>
  )
}
