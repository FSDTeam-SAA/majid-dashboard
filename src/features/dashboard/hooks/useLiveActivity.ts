"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getLiveActivity,
  LiveActivityCategory,
} from "../api/dashboard.api";

interface UseLiveActivityOptions {
  category?: LiveActivityCategory;
  limit?: number;
  paused?: boolean;
  shopkeeperId?: string;
}

export function useLiveActivity({
  category = "all",
  limit = 6,
  paused = false,
  shopkeeperId,
}: UseLiveActivityOptions = {}) {
  return useQuery({
    queryKey: ["dashboard-live-activity", category, limit, shopkeeperId ?? null],
    queryFn: () => getLiveActivity({ category, limit, shopkeeperId }),
    refetchInterval: paused ? false : 10_000,
    placeholderData: keepPreviousData,
  });
}
