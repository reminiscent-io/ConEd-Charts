import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, Loader2, Check, Building2 } from "lucide-react";

export default function Landing() {
  const [, setLocation] = useLocation();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    
    // Simulate connection process
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    setIsConnecting(false);
    setIsConnected(true);
    
    // Wait a moment to show success state, then navigate
    await new Promise((resolve) => setTimeout(resolve, 800));
    setLocation("/dashboard");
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

          <Button
            className="w-full h-12 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold"
            onClick={handleConnect}
            disabled={isConnecting || isConnected}
            data-testid="button-connect-utility"
          >
            {isConnecting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Connecting via Bayou Energy...
              </>
            ) : isConnected ? (
              <>
                <Check className="w-5 h-5 mr-2" />
                Connected Successfully
              </>
            ) : (
              "Connect to ConEd"
            )}
          </Button>

          <p className="text-xs text-center text-zinc-500">
            Powered by Bayou Energy API. Your data is encrypted and secure.
          </p>
        </CardContent>
      </Card>

      {/* Footer text */}
      <p className="mt-8 text-sm text-zinc-600 relative z-10">
        Secure connection via OAuth 2.0
      </p>
    </div>
  );
}
