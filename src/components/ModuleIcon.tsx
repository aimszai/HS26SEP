"use client";

import { CalendarDays, Car, Clock, ShoppingBag } from "lucide-react";
import type { ModuleIconName } from "@/modules/types";

interface ModuleIconProps {
  name: ModuleIconName;
  className?: string;
}

export function ModuleIcon({ name, className = "h-4 w-4" }: ModuleIconProps) {
  switch (name) {
    case "calendar":
      return <CalendarDays className={className} />;
    case "clock":
      return <Clock className={className} />;
    case "car":
      return <Car className={className} />;
    case "shopping-bag":
      return <ShoppingBag className={className} />;
  }
}
