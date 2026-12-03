import { api } from "@/lib/api";

export type LiveActivityCategory =
  | "all"
  | "sales"
  | "purchases"
  | "repairs"
  | "money";

export interface LiveActivityItem {
  id: string;
  category: Exclude<LiveActivityCategory, "all">;
  typeLabel: string;
  title: string;
  reference: string;
  paymentMethod: string;
  actorName: string;
  direction: "in" | "out";
  amount: number;
  currency: string;
  createdAt: string;
}

export interface LiveActivityResponse {
  success: boolean;
  message: string;
  data: {
    summary: {
      totalIn: number;
      totalOut: number;
      totalActivities: number;
      currency: string;
    };
    activities: LiveActivityItem[];
  };
}

export const getChartData = async (filter?: string) => {
  const response = await api.get("/dashboard/chart", {
    params: { filter },
  });
  return response.data;
};

export const getLiveActivity = async (params?: {
  category?: LiveActivityCategory;
  limit?: number;
  shopkeeperId?: string;
}): Promise<LiveActivityResponse> => {
  const response = await api.get<LiveActivityResponse>(
    "/dashboard/live-activity",
    { params },
  );
  return response.data;
};
