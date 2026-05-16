"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { corporateOnboardingSchema, type CorporateOnboardingInput } from "@/application/auth/use-cases/complete-corporate-onboarding-use-case";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Loader2, Building2 } from "lucide-react";

interface CorporateOnboardingFormProps {
  onSubmit: (data: CorporateOnboardingInput) => Promise<{ error?: string }>;
}

export function CorporateOnboardingForm({ onSubmit }: CorporateOnboardingFormProps) {
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CorporateOnboardingInput>({
    resolver: zodResolver(corporateOnboardingSchema),
  });

  const onFormSubmit = async (data: CorporateOnboardingInput) => {
    setIsPending(true);
    setError(null);
    try {
      const result = await onSubmit(data);
      if (result?.error) {
        setError(result.error);
      }
    } catch (e) {
      setError("An unexpected error occurred.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6 bg-card border rounded-2xl p-8 shadow-sm">
      <div className="flex items-center gap-3 pb-4 border-b">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <Building2 className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold">Company Information</h3>
          <p className="text-sm text-muted-foreground">Verification for corporate gifting & events</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="companyName">Company Name</Label>
          <Input id="companyName" placeholder="e.g. Acme Corp" {...register("companyName")} />
          {errors.companyName && <p className="text-xs text-destructive">{errors.companyName.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="industry">Industry</Label>
          <Input id="industry" placeholder="e.g. Technology" {...register("industry")} />
          {errors.industry && <p className="text-xs text-destructive">{errors.industry.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="companyRegNo">Registration Number</Label>
          <Input id="companyRegNo" placeholder="U12345DL2023PTC123456" {...register("companyRegNo")} />
          {errors.companyRegNo && <p className="text-xs text-destructive">{errors.companyRegNo.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="gstin">GSTIN</Label>
          <Input id="gstin" placeholder="07AAAAA0000A1Z5" {...register("gstin")} />
          {errors.gstin && <p className="text-xs text-destructive">{errors.gstin.message}</p>}
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">{error}</p>
      )}

      <Button type="submit" className="w-full h-12" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Submitting...
          </>
        ) : (
          "Complete Corporate Onboarding"
        )}
      </Button>
    </form>
  );
}
