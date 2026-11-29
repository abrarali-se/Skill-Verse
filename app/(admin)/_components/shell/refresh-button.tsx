"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { refreshAdminData } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const MIN_SPIN_MS = 600;

/** Reloads the current page's data without reloading the page. */
export function RefreshButton() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      router.refresh();
      await Promise.all([
        refreshAdminData(),
        new Promise<void>((resolve) => window.setTimeout(resolve, MIN_SPIN_MS)),
      ]);
    } catch (refreshError) {
      console.error("Failed to refresh admin data.", refreshError);
      toast.error("We couldn't refresh admin data. Please try again.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <Button
      aria-label={refreshing ? "Refreshing data" : "Refresh data"}
      disabled={refreshing}
      onClick={() => void refresh()}
      size="icon"
      title="Refresh data"
      type="button"
      variant="ghost"
    >
      <RefreshCw className={cn(refreshing && "animate-spin")} size={17} />
    </Button>
  );
}
