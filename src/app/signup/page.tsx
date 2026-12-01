import Image from "next/image";
import Link from "next/link";
import { SignupForm } from "@/presentation/components/auth/signup-form";
import { handleSignup } from "./actions";
import { handleGoogleSignIn } from "../login/actions";
import { Button } from "@/presentation/components/ui/button";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-background">
      {/* Left Column - Hero Visual (Desktop Only) */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between bg-primary p-12 text-white overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&q=80&w=1200"
            alt="Artisan crafting"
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
            Where every gift tells a story.
          </h1>
          <p className="text-lg text-white/80 leading-relaxed">
            Join India&apos;s most curated community of thoughtful gifters.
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
        <div className="mx-auto w-full max-w-[440px] space-y-8">
          <div className="space-y-2">
            <Link href="/" className="lg:hidden block mb-8 font-display text-2xl font-bold tracking-tighter text-primary">
              TINTED
            </Link>
            <h2 className="text-3xl font-display font-bold text-foreground">Create your account</h2>
            <p className="text-muted-foreground">
              Join the Tinted community today. Already have an account?{" "}
              <Link href="/login" className="text-primary font-medium hover:underline underline-offset-4">
                Log in
              </Link>
            </p>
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

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or sign up with email</span>
            </div>
          </div>

          <SignupForm onSubmit={handleSignup} />

          <p className="text-center text-xs text-muted-foreground">
            By clicking &quot;Create Account&quot;, you agree to our{" "}
            <Link href="/terms" className="underline underline-offset-4 hover:text-primary">Terms of Service</Link> and{" "}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-primary">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
