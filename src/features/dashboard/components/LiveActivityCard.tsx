"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Wallet,
  Wrench,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  LiveActivityCategory,
  LiveActivityItem,
} from "../api/dashboard.api";
import { useLiveActivity } from "../hooks/useLiveActivity";

const CATEGORIES: { value: LiveActivityCategory; label: string }[] = [
  { value: "all", label: "All" },
  { value: "sales", label: "Sales" },
  { value: "purchases", label: "Purchases" },
  { value: "repairs", label: "Repairs" },
  { value: "money", label: "Money" },
];

const CURRENCY_OPTIONS = [
  { code: "GBP", label: "£ GBP" },
  { code: "USD", label: "$ USD" },
  { code: "EUR", label: "€ EUR" },
  { code: "BDT", label: "৳ BDT" },
];

function formatMoney(amount: number, currencyCode = "GBP"): string {
  const safeCode = currencyCode && currencyCode.length === 3 ? currencyCode : "GBP";
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: safeCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `£${amount.toFixed(2)}`;
  }
}

function formatRelativeTime(isoDate: string, nowMs: number): string {
  const createdMs = new Date(isoDate).getTime();
  if (!Number.isFinite(createdMs)) return "Just now";
  const diffSec = Math.max(0, Math.floor((nowMs - createdMs) / 1000));
  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

function isRecentItem(isoDate: string, nowMs: number): boolean {
  const createdMs = new Date(isoDate).getTime();
  if (!Number.isFinite(createdMs)) return false;
  return nowMs - createdMs < 120_000;
}

function ActivityIcon({ item }: { item: LiveActivityItem }) {
  const isOut = item.direction === "out";
  if (item.category === "sales") {
    if (isOut) {
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
          <RotateCcw className="h-4 w-4" />
        </div>
      );
    }
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e6f3d8] text-[#2e7d1e] dark:bg-[#84c225]/20 dark:text-[#9bd83d]">
        <ShoppingCart className="h-4 w-4" />
      </div>
    );
  }
  if (item.category === "purchases") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
        <ShoppingBag className="h-4 w-4" />
      </div>
    );
  }
  if (item.category === "repairs") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400">
        <Wrench className="h-4 w-4" />
      </div>
    );
  }
  return (
    <div
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
        isOut
          ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
      )}
    >
      <Wallet className="h-4 w-4" />
    </div>
  );
}

function ActivityRow({
  item,
  nowMs,
  selectedCurrency,
}: {
  item: LiveActivityItem;
  nowMs: number;
  selectedCurrency: string;
}) {
  const isOut = item.direction === "out";
  const highlighted = isRecentItem(item.createdAt, nowMs) && !isOut;
  const currency = item.currency || selectedCurrency;
  const formattedAmount = `${isOut ? "-" : "+"}${formatMoney(item.amount, currency)}`;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 transition-colors",
        highlighted
          ? "bg-[#eef5e3] dark:bg-[#84c225]/15"
          : "bg-card border border-border/50",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <ActivityIcon item={item} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {item.typeLabel} · {item.title}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {item.reference} · {item.paymentMethod} · {item.actorName}
          </p>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p
          className={cn(
            "text-sm font-bold tabular-nums",
            isOut
              ? "text-red-600 dark:text-red-400"
              : "text-[#1e7e34] dark:text-[#7ed348]",
          )}
        >
          {formattedAmount}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {formatRelativeTime(item.createdAt, nowMs)}
        </p>
      </div>
    </div>
  );
}

export function LiveActivityCard() {
  const [category, setCategory] = useState<LiveActivityCategory>("all");
  const [isPaused, setIsPaused] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currency, setCurrency] = useState("GBP");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const { data, isLoading, isError } = useLiveActivity({
    category,
    limit: 5,
    paused: isPaused,
  });

  const {
    data: modalData,
    isLoading: isModalLoading,
  } = useLiveActivity({
    category,
    limit: 50,
    paused: isPaused || !isModalOpen,
  });

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => setNowMs(Date.now()), 5_000);
    return () => clearInterval(timer);
  }, [isPaused]);

  const summary = data?.data?.summary;
  const activities = data?.data?.activities ?? [];
  const modalActivities = modalData?.data?.activities ?? activities;
  const summaryCurrency = currency || summary?.currency || "GBP";

  return (
    <>
      <Card className="border-none shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CardTitle className="text-lg font-bold">Live Activity</CardTitle>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase",
                  isPaused
                    ? "bg-muted text-muted-foreground"
                    : "bg-[#e9f5db] text-[#1e7e34] dark:bg-[#84c225]/20 dark:text-[#9bd83d]",
                )}
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    isPaused
                      ? "bg-muted-foreground"
                      : "animate-pulse bg-[#22c55e]",
                  )}
                />
                {isPaused ? "Paused" : "LIVE"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Display currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-[#84c225]/40"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsPaused((prev) => !prev)}
                className="h-8 rounded-lg px-3 text-xs font-semibold"
              >
                {isPaused ? (
                  <>
                    <Play className="mr-1.5 h-3.5 w-3.5" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="mr-1.5 h-3.5 w-3.5" />
                    Pause
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
            <span className="text-muted-foreground">Today</span>
            <span>
              <span className="text-muted-foreground">In </span>
              <span className="font-bold text-[#1e7e34] dark:text-[#7ed348]">
                {isLoading
                  ? "..."
                  : formatMoney(summary?.totalIn ?? 0, summaryCurrency)}
              </span>
            </span>
            <span>
              <span className="text-muted-foreground">Out </span>
              <span className="font-bold text-red-600 dark:text-red-400">
                {isLoading
                  ? "..."
                  : formatMoney(summary?.totalOut ?? 0, summaryCurrency)}
              </span>
            </span>
            <span>
              <span className="font-bold text-foreground">
                {isLoading ? "..." : (summary?.totalActivities ?? 0)}
              </span>{" "}
              <span className="text-muted-foreground">activities</span>
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={cn(
                    "rounded-full px-3.5 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "bg-[#84c225] text-white shadow-xs"
                      : "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 pt-1">
          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-6 text-center text-xs text-muted-foreground">
              Unable to load live activity right now.
            </div>
          ) : activities.length === 0 ? (
            <div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-6 text-center text-xs text-muted-foreground">
              No activity found for this category yet.
            </div>
          ) : (
            <div className="space-y-2">
              {activities.map((item) => (
                <ActivityRow
                  key={item.id}
                  item={item}
                  nowMs={nowMs}
                  selectedCurrency={summaryCurrency}
                />
              ))}
            </div>
          )}

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1e7e34] underline-offset-4 hover:underline dark:text-[#9bd83d]"
            >
              View all activity
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>Live Activity</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                  isPaused
                    ? "bg-muted text-muted-foreground"
                    : "bg-[#e9f5db] text-[#1e7e34]",
                )}
              >
                {isPaused ? "Paused" : "LIVE"}
              </span>
            </DialogTitle>
            <DialogDescription>
              Today: In {formatMoney(summary?.totalIn ?? 0, summaryCurrency)} ·
              Out {formatMoney(summary?.totalOut ?? 0, summaryCurrency)} ·{" "}
              {summary?.totalActivities ?? 0} activities
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center gap-2 py-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "bg-[#84c225] text-white"
                      : "border border-border bg-background text-muted-foreground hover:bg-muted",
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {isModalLoading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-14 w-full rounded-xl" />
              ))
            ) : modalActivities.length === 0 ? (
              <div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-8 text-center text-sm text-muted-foreground">
                No activity found for this category.
              </div>
            ) : (
              modalActivities.map((item) => (
                <ActivityRow
                  key={item.id}
                  item={item}
                  nowMs={nowMs}
                  selectedCurrency={summaryCurrency}
                />
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
