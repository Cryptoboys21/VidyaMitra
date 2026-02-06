import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfDay, endOfDay, subDays } from "date-fns";

interface DateRangeFilterProps {
  dateFrom: Date;
  dateTo: Date;
  onDateFromChange: (date: Date) => void;
  onDateToChange: (date: Date) => void;
}

export const DateRangeFilter = ({ dateFrom, dateTo, onDateFromChange, onDateToChange }: DateRangeFilterProps) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-muted-foreground">From</span>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
            <CalendarIcon className="mr-2 h-4 w-4" />
            {format(dateFrom, "MMM d, yyyy")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={dateFrom}
            onSelect={(d) => d && onDateFromChange(startOfDay(d))}
            initialFocus
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>
      <span className="text-sm font-medium text-muted-foreground">to</span>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
            <CalendarIcon className="mr-2 h-4 w-4" />
            {format(dateTo, "MMM d, yyyy")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={dateTo}
            onSelect={(d) => d && onDateToChange(endOfDay(d))}
            initialFocus
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="sm" onClick={() => { onDateFromChange(startOfDay(new Date())); onDateToChange(endOfDay(new Date())); }}>
        Today
      </Button>
      <Button variant="ghost" size="sm" onClick={() => { onDateFromChange(startOfDay(subDays(new Date(), 7))); onDateToChange(endOfDay(new Date())); }}>
        7 days
      </Button>
      <Button variant="ghost" size="sm" onClick={() => { onDateFromChange(startOfDay(subDays(new Date(), 30))); onDateToChange(endOfDay(new Date())); }}>
        30 days
      </Button>
    </div>
  );
};
