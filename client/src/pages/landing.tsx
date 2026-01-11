import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Zap, Loader2, Check, Building2, ExternalLink, AlertCircle } from "lucide-react";

export default function Landing() {
  const [, setLocation] = useLocation();
  const [isConnecting, setIsConnecting] = useState(false);
  const [onboardingLink, setOnboardingLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // Poll for customer status after onboarding link is opened
  useEffect(() => {
    if (!isPolling) return;

    const pollInterval = setInterval(async () => {
      try {
        console.log("[Polling] Checking customer status...");
        const response = await fetch("/api/bayou/customer-status");
        const data = await response.json();
        console.log("[Polling] Status response:", data);

        if (data.success && data.status === "active") {
          // Customer has successfully connected!
          console.log("[Polling] Customer is active! Redirecting to dashboard...");
          clearInterval(pollInterval);
          setIsPolling(false);
          setLocation("/dashboard");
        } else {
          console.log(`[Polling] Status is '${data.status}', continuing to poll...`);
        }
      } catch (err) {
        console.error("Error polling customer status:", err);
      }
    }, 5000); // Poll every 5 seconds

    // Stop polling after 5 minutes
    const timeout = setTimeout(() => {
      clearInterval(pollInterval);
      setIsPolling(false);
      setError("Connection timeout. Please try again or check if you completed the onboarding.");
    }, 5 * 60 * 1000);

    return () => {
      clearInterval(pollInterval);
      clearTimeout(timeout);
    };
  }, [isPolling, setLocation]);

  const handleConnect = async () => {
    setIsConnecting(true);
    setError(null);

    try {
      // Create Bayou customer and get onboarding link
      const response = await fetch("/api/bayou/create-customer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to create Bayou customer");
      }

      // Store onboarding link and show it to user
      setOnboardingLink(data.onboardingLink);
      setIsConnecting(false);

      // Open onboarding link in new tab
      window.open(data.onboardingLink, "_blank");

      // Start polling for completion
      setIsPolling(true);
    } catch (err: any) {
      console.error("Connection error:", err);
      setError(err.message || "Failed to connect. Please check your BAYOU_API_KEY.");
      setIsConnecting(false);
    }
  };

  const handleReopenLink = () => {
    if (onboardingLink) {
      window.open(onboardingLink, "_blank");
    }
  };

  const handleCheckStatus = async () => {
    try {
      const response = await fetch("/api/bayou/customer-status");
      const data = await response.json();

      if (data.success && data.status === "active") {
        setLocation("/dashboard");
      } else if (data.status === "pending") {
        setError("Still waiting for Bayou to scrape your data. This usually takes about 60 seconds after you enter your credentials.");
      } else if (data.status === "failed") {
        setError("Connection failed. Please check your utility credentials and try again.");
      } else {
        setError("Please complete the onboarding process by clicking the link above.");
      }
    } catch (err) {
      console.error("Status check error:", err);
      setError("Failed to check connection status.");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      {/* Background gradient effect */}
      <div className="fixed inset-0 bg-gradient-to-b from-emerald-950/20 via-transparent to-transparent pointer-events-none" />

      {/* Logo and branding */}
      <div className="flex items-center gap-3 mb-8 relative z-10">
        <div className="w-12 h-12 rounded-lg bg-emerald-500 flex items-center justify-center">
          <Zap className="w-7 h-7 text-black" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">NYC Power View</h1>
          <p className="text-sm text-zinc-500">Home Energy Dashboard</p>
        </div>
      </div>

      {/* Connect Utility Card */}
      <Card className="w-full max-w-md bg-zinc-900 border-zinc-800 relative z-10" data-testid="card-connect-utility">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
            <Building2 className="w-8 h-8 text-zinc-400" />
          </div>
          <CardTitle className="text-xl text-white">Connect Your Utility</CardTitle>
          <CardDescription className="text-zinc-400">
            Link your ConEd account to visualize your home energy usage in real-time
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="bg-red-950/50 border-red-900">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Onboarding Link Display */}
          {onboardingLink && (
            <Alert className="bg-emerald-950/30 border-emerald-800">
              <ExternalLink className="h-4 w-4" />
              <AlertDescription className="text-sm">
                {isPolling ? (
                  <>
                    <Loader2 className="w-4 h-4 inline mr-2 animate-spin" />
                    Waiting for you to complete onboarding...
                  </>
                ) : (
                  "Onboarding link opened in new tab. Complete the process to continue."
                )}
              </AlertDescription>
            </Alert>
          )}

          <div className="bg-zinc-800/50 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm text-zinc-300">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>15-minute interval usage data</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-zinc-300">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Real-time cost estimates</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-zinc-300">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Carbon impact tracking</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-zinc-300">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Peak pricing alerts</span>
            </div>
          </div>

          {!onboardingLink ? (
            <Button
              className="w-full h-12 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold"
              onClick={handleConnect}
              disabled={isConnecting}
              data-testid="button-connect-utility"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Creating Connection...
                </>
              ) : (
                "Connect to ConEd"
              )}
            </Button>
          ) : (
            <div className="space-y-2">
              <Button
                className="w-full h-12 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold"
                onClick={handleReopenLink}
                data-testid="button-reopen-link"
              >
                <ExternalLink className="w-5 h-5 mr-2" />
                Reopen Onboarding Link
              </Button>
              <Button
                variant="outline"
                className="w-full h-10 bg-zinc-800 hover:bg-zinc-700 text-white border-zinc-700"
                onClick={handleCheckStatus}
                data-testid="button-check-status"
              >
                Check Connection Status
              </Button>
            </div>
          )}

          <p className="text-xs text-center text-zinc-500">
            Powered by Bayou Energy API. Your data is encrypted and secure.
          </p>
        </CardContent>
      </Card>

      {/* Footer text */}
      <p className="mt-8 text-sm text-zinc-600 relative z-10">
        {onboardingLink ? (
          "After completing onboarding, data will be available in about 60 seconds"
        ) : (
          "Secure connection via OAuth 2.0"
        )}
      </p>
    </div>
  );
}
