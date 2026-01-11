import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AreaChart, BarChart } from "@tremor/react";
import { Zap, DollarSign, Leaf, Clock, RefreshCw, LogOut, FileText, AlertCircle, ExternalLink } from "lucide-react";
import { useLocation } from "wouter";
import type { UsageResponse } from "@shared/schema";

function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  accentColor,
  isLoading,
  testId,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  accentColor: string;
  isLoading?: boolean;
  testId: string;
}) {
  return (
    <Card className="bg-zinc-900 border-zinc-800" data-testid={testId}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-zinc-500">{title}</p>
            {isLoading ? (
              <Skeleton className="h-9 w-24 bg-zinc-800" />
            ) : (
              <p className="text-3xl font-bold text-white tabular-nums">{value}</p>
            )}
            <p className="text-sm text-zinc-400">{subtitle}</p>
          </div>
          <div className={`p-3 rounded-lg ${accentColor}`}>
            <Icon className="w-5 h-5 text-black" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function UsageAreaChart({ data, isLoading }: { data?: UsageResponse; isLoading: boolean }) {
  const chartData = data?.data.map((point) => ({
    time: new Date(point.timestamp).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }),
    "Usage (kWh)": point.kWh,
  })) || [];

  return (
    <Card className="bg-zinc-900 border-zinc-800" data-testid="card-usage-chart">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-lg text-white">24-Hour Usage</CardTitle>
          {data && (
            <span className="text-xs text-zinc-500">
              Last updated: {new Date(data.summary.lastUpdated).toLocaleTimeString()}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-64 md:h-80 flex items-center justify-center">
            <Skeleton className="w-full h-full bg-zinc-800" />
          </div>
        ) : (
          <AreaChart
            className="h-64 md:h-80"
            data={chartData}
            index="time"
            categories={["Usage (kWh)"]}
            colors={["emerald"]}
            showLegend={false}
            showGridLines={true}
            curveType="monotone"
            showAnimation={true}
            valueFormatter={(value) => `${value.toFixed(2)} kWh`}
            yAxisWidth={48}
          />
        )}
      </CardContent>
    </Card>
  );
}

function BillsCard({ data, isLoading }: { data?: UsageResponse; isLoading: boolean }) {
  if (isLoading) {
    return (
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg text-white flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Recent Bills
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full bg-zinc-800" />
        </CardContent>
      </Card>
    );
  }

  if (!data?.bills || data.bills.length === 0) {
    return null;
  }

  return (
    <Card className="bg-zinc-900 border-zinc-800" data-testid="card-bills">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg text-white flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Recent Bills
        </CardTitle>
      </CardHeader>
      <CardContent>
        {data.dataSource === "bills" && (
          <Alert className="mb-4 bg-amber-950/30 border-amber-800">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              Interval data is not yet available. Showing bill data instead.
            </AlertDescription>
          </Alert>
        )}
        <div className="space-y-3">
          {data.bills.map((bill) => (
            <div
              key={bill.id}
              className="flex items-center justify-between p-4 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors"
            >
              <div className="space-y-1">
                <p className="text-sm font-medium text-white">
                  {new Date(bill.periodStart).toLocaleDateString("en-US", { month: "short", year: "numeric" })} -{" "}
                  {new Date(bill.periodEnd).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                </p>
                <p className="text-xs text-zinc-400">
                  Statement Date: {new Date(bill.statementDate).toLocaleDateString()}
                </p>
                {bill.totalKwh && (
                  <p className="text-xs text-zinc-500">{bill.totalKwh.toFixed(1)} kWh</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <p className="text-lg font-semibold text-emerald-400">
                  ${bill.totalCost.toFixed(2)}
                </p>
                {bill.billFileUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(bill.billFileUrl, "_blank")}
                    className="text-zinc-400 hover:text-white"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function CostHeatmapChart({ data, isLoading }: { data?: UsageResponse; isLoading: boolean }) {
  // Aggregate data by hour and mark peak hours (4pm-9pm)
  const hourlyData: Record<number, { totalKwh: number; totalCost: number; count: number }> = {};
  
  data?.data.forEach((point) => {
    const hour = new Date(point.timestamp).getHours();
    if (!hourlyData[hour]) {
      hourlyData[hour] = { totalKwh: 0, totalCost: 0, count: 0 };
    }
    hourlyData[hour].totalKwh += point.kWh;
    hourlyData[hour].totalCost += point.cost;
    hourlyData[hour].count += 1;
  });

  // Split data into two series: Peak (emerald) and Off-Peak (zinc)
  const chartData = Array.from({ length: 24 }, (_, hour) => {
    const hourData = hourlyData[hour] || { totalKwh: 0, totalCost: 0, count: 1 };
    const isPeak = hour >= 16 && hour <= 21; // 4pm to 9pm
    const displayHour = hour === 0 ? "12a" : hour === 12 ? "12p" : hour < 12 ? `${hour}a` : `${hour - 12}p`;
    const cost = Number((hourData.totalCost / hourData.count || 0).toFixed(2));
    
    return {
      hour: displayHour,
      "Peak Hours": isPeak ? cost : null,
      "Off-Peak": !isPeak ? cost : null,
    };
  });

  return (
    <Card className="bg-zinc-900 border-zinc-800" data-testid="card-cost-heatmap">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-lg text-white">Hourly Cost Distribution</CardTitle>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-zinc-500" />
              <span className="text-zinc-400">Off-Peak</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-emerald-500" />
              <span className="text-zinc-400">Peak (4-9pm)</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-48 md:h-64 flex items-center justify-center">
            <Skeleton className="w-full h-full bg-zinc-800" />
          </div>
        ) : (
          <BarChart
            className="h-48 md:h-64"
            data={chartData}
            index="hour"
            categories={["Off-Peak", "Peak Hours"]}
            colors={["zinc", "emerald"]}
            showLegend={false}
            showGridLines={true}
            showAnimation={true}
            valueFormatter={(value) => `$${value.toFixed(2)}`}
            yAxisWidth={48}
            stack={false}
          />
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  
  const { data, isLoading, refetch, isFetching } = useQuery<UsageResponse>({
    queryKey: ["/api/fetch-usage"],
    refetchInterval: 60000, // Refetch every minute
  });

  const handleDisconnect = () => {
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-emerald-500 flex items-center justify-center">
              <Zap className="w-5 h-5 text-black" />
            </div>
            <span className="font-semibold text-white">NYC Power View</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => refetch()}
              disabled={isFetching}
              className="text-zinc-400 hover:text-white"
              data-testid="button-refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDisconnect}
              className="text-zinc-400 hover:text-white"
              data-testid="button-disconnect"
            >
              <LogOut className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Disconnect</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-6">
        {/* Connection Status */}
        <div className="flex items-center gap-2 text-sm">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-zinc-400">Connected to ConEd</span>
          <span className="text-zinc-600">|</span>
          <Clock className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-zinc-500">
            {data ? `Updated ${new Date(data.summary.lastUpdated).toLocaleTimeString()}` : "Loading..."}
          </span>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <KPICard
            title="Current Usage"
            value={data ? `${data.summary.totalKwh.toFixed(1)} kWh` : "-- kWh"}
            subtitle="Last 24 hours"
            icon={Zap}
            accentColor="bg-emerald-500"
            isLoading={isLoading}
            testId="card-kpi-usage"
          />
          <KPICard
            title="Est. Cost"
            value={data ? `$${data.summary.estimatedCost.toFixed(2)}` : "$--"}
            subtitle="Based on current rates"
            icon={DollarSign}
            accentColor="bg-emerald-400"
            isLoading={isLoading}
            testId="card-kpi-cost"
          />
          <KPICard
            title="Carbon Impact"
            value={data ? `${data.summary.carbonImpact.toFixed(1)} kg` : "-- kg"}
            subtitle="CO₂ equivalent"
            icon={Leaf}
            accentColor="bg-emerald-300"
            isLoading={isLoading}
            testId="card-kpi-carbon"
          />
        </div>

        {/* Charts - Only show if we have interval data */}
        {(!data || data.data.length > 0) && (
          <>
            <UsageAreaChart data={data} isLoading={isLoading} />
            <CostHeatmapChart data={data} isLoading={isLoading} />
          </>
        )}

        {/* Bills Card */}
        <BillsCard data={data} isLoading={isLoading} />

        {/* Footer Info */}
        <div className="text-center py-4 text-xs text-zinc-600">
          <p>Data provided by Bayou Energy API.{" "}
            {data?.dataSource === "intervals" || data?.dataSource === "both"
              ? "Updates every 15 minutes."
              : "Bill data available."}
          </p>
          {(data?.dataSource === "intervals" || data?.dataSource === "both") && (
            <p className="mt-1">Peak hours (4pm-9pm) have higher electricity rates.</p>
          )}
        </div>
      </main>
    </div>
  );
}
