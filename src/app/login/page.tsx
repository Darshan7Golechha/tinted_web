import Image from "next/image";
import Link from "next/link";
import { LoginForm } from "@/presentation/components/auth/login-form";
import { handleBuyerLogin, handleGoogleSignIn } from "./actions";
import { Suspense } from "react";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-background">
      {/* Left Column - Hero Visual (Desktop Only) */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between bg-primary p-12 text-white overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&q=80&w=1200"
            alt="Handcrafted gifts"
            className="w-full h-full object-cover opacity-45 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/80 to-transparent" />
        </div>

        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2">
            <span className="font-display text-3xl font-bold tracking-tighter">TINTED</span>
          </Link>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <h1 className="font-display text-5xl font-bold leading-tight">
            Handmade with heart and soul.
          </h1>
          <p className="text-lg text-white/80 leading-relaxed">
            Discover unique treasures and support local artisans from across India.
          </p>
        </div>

        <div className="relative z-10 flex gap-8">
          <div>
            <p className="text-2xl font-bold">100%</p>
            <p className="text-xs text-white/60 uppercase tracking-widest">Authentic</p>
          </div>
          <div>
            <p className="text-2xl font-bold">Direct</p>
            <p className="text-xs text-white/60 uppercase tracking-widest">From Artisan</p>
          </div>
        </div>
      </div>

      {/* Right Column - Form */}
      <div className="flex flex-col flex-1 px-6 py-12 lg:px-20 justify-center">
        <div className="mx-auto w-full max-w-[400px] space-y-8">
          <div className="space-y-2">
            <Link href="/" className="lg:hidden block mb-8 font-display text-2xl font-bold tracking-tighter text-primary">
              TINTED
            </Link>
            <h2 className="text-3xl font-display font-bold text-foreground">Welcome back</h2>
            <p className="text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="text-primary font-medium hover:underline underline-offset-4">
                Sign up
              </Link>
            </p>
          </div>

          <Suspense fallback={<div>Loading...</div>}>
            <LoginForm onSubmit={handleBuyerLogin} />
          </Suspense>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <form action={async () => {
              "use server";
              await handleGoogleSignIn();
            }} className="col-span-2 sm:col-span-1">
              <Button variant="outline" className="w-full">
                Google
              </Button>
            </form>
            <Button variant="outline" className="w-full col-span-2 sm:col-span-1">
              Apple
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Minimal Button for the Social Login grid to avoid import loops or extra files
function Button({ children, variant, className }: any) {
  return (
    <button className={cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] h-11 px-6 border border-input bg-background hover:bg-accent hover:text-accent-foreground",
      className
    )}>
      {children}
    </button>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(" ");
}
