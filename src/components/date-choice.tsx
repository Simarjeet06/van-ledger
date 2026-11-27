"use client";

import { useState } from "react";
import { inputClass } from "./ui";

// Drivers pick Today or Yesterday; admins get a full date picker.
export function DateChoice({
  name,
  today,
  yesterday,
  isAdmin,
  defaultValue,
}: {
  name: string;
  today: string;
  yesterday: string;
  isAdmin: boolean;
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? today);

  if (isAdmin) {
    return (
      <input
        type="date"
        name={name}
        required
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={inputClass}
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <input type="hidden" name={name} value={value} />
      {[
        { label: "Today", date: today },
        { label: "Yesterday", date: yesterday },
      ].map((option) => (
        <button
          key={option.date}
          type="button"
          onClick={() => setValue(option.date)}
          className={`rounded-lg border px-3 py-3 text-base font-medium ${
            value === option.date
              ? "border-accent bg-accent text-white"
              : "border-line-strong bg-surface text-fg"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
