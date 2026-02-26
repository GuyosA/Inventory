"use client";

import { Input } from "@/components/ui/input";
import { Calendar, Clock } from "lucide-react";

interface SchedulePickerProps {
  scheduledAt: string;
  onChange: (value: string) => void;
}

export function SchedulePicker({ scheduledAt, onChange }: SchedulePickerProps) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        <Calendar className="mr-1.5 inline h-4 w-4" />
        Schedule for later
      </label>
      <input
        type="datetime-local"
        value={scheduledAt}
        onChange={(e) => onChange(e.target.value)}
        min={new Date().toISOString().slice(0, 16)}
        className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
      />
      {scheduledAt && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="text-xs text-gray-500 hover:text-gray-700 underline"
        >
          Clear schedule (publish now instead)
        </button>
      )}
    </div>
  );
}
