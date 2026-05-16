"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/presentation/components/ui/button";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import { Suspense } from "react";

function AuthErrorContent() {
  const searchParams = useSearchParams();
  const message = searchParams.get("message") || "The verification link is invalid or has expired.";

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-card border rounded-2xl p-8 shadow-sm text-center space-y-6">
        <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
          <AlertCircle className="w-8 h-8" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-display font-bold">Authentication Error</h1>
          <p className="text-muted-foreground">
            {message}
          </p>
        </div>

        <div className="bg-muted/50 p-4 rounded-lg text-sm text-left space-y-2">
          <p className="font-bold">Why did this happen?</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1">
            <li>The link has already been used.</li>
            <li>The link expired (usually after 24 hours).</li>
            <li>Your email client pre-fetched the link.</li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <Button asChild className="w-full">
            <Link href="/signup">
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Signing Up Again
            </Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/login">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Login
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AuthCodeErrorPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AuthErrorContent />
    </Suspense>
  );
}
