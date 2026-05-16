"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema, type SignupInput } from "@/application/auth/use-cases/signup-use-case";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/presentation/components/ui/radio-group";
import { User, Store, Building2, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/presentation/components/ui/utils";

interface SignupFormProps {
  onSubmit: (data: SignupInput) => Promise<{ error?: string; success?: boolean }>;
}

export function SignupForm({ onSubmit }: SignupFormProps) {
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: "buyer",
    },
  });

  const selectedRole = watch("role");

  const onFormSubmit = async (data: SignupInput) => {
    setIsPending(true);
    setError(null);
    try {
      const result = await onSubmit(data);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(true);
      }
    } catch (e) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsPending(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center space-y-4 py-10 text-center animate-in fade-in zoom-in duration-500">
        <div className="rounded-full bg-green-50 p-3 text-green-600">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Check your email</h2>
        <p className="text-muted-foreground max-w-sm">
          We&apos;ve sent a confirmation link to your email address. Please click the link to verify your account.
        </p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Back to Signup
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="fullName">Full Name</Label>
          <Input
            id="fullName"
            placeholder="John Doe"
            {...register("fullName")}
            className={errors.fullName ? "border-destructive focus-visible:ring-destructive/20" : ""}
          />
          {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="john@example.com"
            {...register("email")}
            className={errors.email ? "border-destructive focus-visible:ring-destructive/20" : ""}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            {...register("password")}
            className={errors.password ? "border-destructive focus-visible:ring-destructive/20" : ""}
          />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
      </div>

      <div className="space-y-3">
        <Label>I want to join as a...</Label>
        <RadioGroup
          value={selectedRole}
          onValueChange={(val: any) => setValue("role", val)}
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          <RoleCard
            value="buyer"
            title="Buyer"
            description="Shop unique gifts"
            icon={<User className="h-5 w-5" />}
            isSelected={selectedRole === "buyer"}
          />
          <RoleCard
            value="seller"
            title="Artisan"
            description="Sell your creations"
            icon={<Store className="h-5 w-5" />}
            isSelected={selectedRole === "seller"}
          />
          <RoleCard
            value="corporate"
            title="Corporate"
            description="Bulk orders & gifting"
            icon={<Building2 className="h-5 w-5" />}
            isSelected={selectedRole === "corporate"}
          />
        </RadioGroup>
        {errors.role && <p className="text-xs text-destructive">{errors.role.message}</p>}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive animate-in fade-in duration-300">
          <AlertCircle className="h-4 w-4" />
          <p>{error}</p>
        </div>
      )}

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Creating Account...
          </>
        ) : (
          "Create Account"
        )}
      </Button>
    </form>
  );
}

function RoleCard({
  value,
  title,
  description,
  icon,
  isSelected,
}: {
  value: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  isSelected: boolean;
}) {
  return (
    <Label
      htmlFor={value}
      className={cn(
        "relative flex flex-col items-center justify-center rounded-xl border-2 bg-background p-4 text-center cursor-pointer transition-all hover:bg-accent/50",
        isSelected ? "border-primary bg-primary/[0.03] ring-1 ring-primary/20" : "border-muted"
      )}
    >
      <RadioGroupItem value={value} id={value} className="sr-only" />
      <div className={cn("mb-2 rounded-full p-2", isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
        {icon}
      </div>
      <p className="font-bold">{title}</p>
      <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{description}</p>
    </Label>
  );
}
