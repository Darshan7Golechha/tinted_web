import Link from "next/link";
import { LoginForm } from "@/presentation/components/auth/login-form";
import { handleSellerLogin, handleGoogleSignIn } from "@/app/login/actions";
import { Button } from "@/presentation/components/ui/button";
import { Suspense } from "react";

export const metadata = {
  title: "Seller Login | Tinted",
};

export default function SellerLoginPage() {
  return (
    <div className="flex min-h-[calc(105vh-64px)] flex-col lg:flex-row bg-background">
      {/* Left Column - Hero Visual (Desktop Only) */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between bg-primary p-12 text-white overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=1200"
            alt="Artisan workspace"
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
            Turn Your Craft Into a Thriving Business.
          </h1>
          <p className="text-lg text-white/80 leading-relaxed">
            Access your custom artisan dashboard, fulfill pending customer orders, and manage payouts.
          </p>
        </div>

        <div className="relative z-10 flex gap-8">
          <div>
            <p className="text-2xl font-bold">1%</p>
            <p className="text-xs text-white/60 uppercase tracking-widest">Platform Fees</p>
          </div>
          <div>
            <p className="text-2xl font-bold">Weekly</p>
            <p className="text-xs text-white/60 uppercase tracking-widest">Direct Payouts</p>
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
            <h2 className="text-3xl font-display font-bold text-foreground">Welcome back, Artisan</h2>
            <p className="text-muted-foreground text-sm">
              New here?{" "}
              <Link href="/store/signup" className="text-primary font-semibold hover:underline underline-offset-4">
                Apply to sell
              </Link>
            </p>
          </div>

          <Suspense fallback={<div>Loading...</div>}>
            <LoginForm onSubmit={handleSellerLogin} />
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

          <div className="text-center mt-6 pt-4 border-t border-gray-150">
            <Link
              href="/"
              className="text-xs font-semibold text-gray-500 hover:text-primary transition-colors"
            >
              Shopping instead? Visit marketplace
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
