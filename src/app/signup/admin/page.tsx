"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Loader2, AlertCircle } from "lucide-react";
import { acceptAdminInvite } from "./actions";
import Link from "next/link";

function AdminSignupForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!token) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h1 className="text-2xl font-bold mb-2">Invalid Link</h1>
        <p className="text-muted-foreground mb-6">This invite link is invalid or missing the token.</p>
        <Button asChild><Link href="/">Go to Homepage</Link></Button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsPending(true);
    setError(null);
    
    const formData = new FormData(e.currentTarget);
    formData.append("token", token);

    try {
      const result = await acceptAdminInvite(formData);
      if (result?.error) {
        setError(result.error);
        setIsPending(false);
      }
    } catch (err: any) {
      if (err.message === "NEXT_REDIRECT") return; // Handled by Next.js
      setError("An unexpected error occurred.");
      setIsPending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-[400px] space-y-8 animate-in fade-in zoom-in-95 duration-500">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block mb-4 font-display text-2xl font-bold tracking-tighter text-primary">
            TINTED
          </Link>
          <h1 className="text-3xl font-display font-bold">Admin Setup</h1>
          <p className="text-muted-foreground">Welcome to the team! Set up your account below.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name</Label>
            <Input id="fullName" name="fullName" required placeholder="Jane Doe" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required placeholder="••••••••" minLength={8} />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              <p>{error}</p>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Setting up...</> : "Create Account"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function AdminSignupPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    }>
      <AdminSignupForm />
    </Suspense>
  );
}
