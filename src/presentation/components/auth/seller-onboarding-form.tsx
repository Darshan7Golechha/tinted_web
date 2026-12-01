"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import { sellerOnboardingSchema, type SellerOnboardingInput } from "@/application/auth/use-cases/complete-seller-onboarding-use-case";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Check, ChevronRight, ChevronLeft, Loader2, Info } from "lucide-react";
import { cn } from "@/infrastructure/utils/cn";

interface SellerOnboardingFormProps {
  onSubmit: (data: SellerOnboardingInput) => Promise<{ error?: string }>;
}

const steps = [
  { id: "brand", title: "Brand Details", description: "Tell us about your craft" },
  { id: "verification", title: "Verification", description: "GST & Tax details" },
  { id: "payouts", title: "Payouts", description: "Where you'll get paid" },
];

export function SellerOnboardingForm({ onSubmit }: SellerOnboardingFormProps) {
  const [currentStep, setCurrentStep] = React.useState(0);
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<SellerOnboardingInput>({
    resolver: zodResolver(sellerOnboardingSchema),
    mode: "onBlur",
  });

  const nextStep = async () => {
    const fields = getFieldsForStep(currentStep);
    const isValid = await trigger(fields as (keyof SellerOnboardingInput)[]);
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    }
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const getFieldsForStep = (step: number) => {
    switch (step) {
      case 0: return ["legalName", "brandName"];
      case 1: return ["gstin", "pan"];
      case 2: return ["bankAccountNo", "bankIfsc", "bankName"];
      default: return [];
    }
  };

  const onFormSubmit = async (data: SellerOnboardingInput) => {
    setIsPending(true);
    setError(null);
    try {
      const result = await onSubmit(data);
      if (result?.error) {
        setError(result.error);
      }
    } catch (e) {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Stepper Header */}
      <div className="mb-12">
        <div className="flex justify-between items-start">
          {steps.map((step, idx) => (
            <div key={step.id} className="flex flex-col items-center flex-1 relative">
              <div
                className={cn(
                  "w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 z-10 bg-background",
                  idx <= currentStep ? "border-primary text-primary" : "border-muted text-muted-foreground",
                  idx < currentStep && "bg-primary text-white"
                )}
              >
                {idx < currentStep ? <Check className="w-5 h-5" /> : <span>{idx + 1}</span>}
              </div>
              <div className="mt-3 text-center">
                <p className={cn("text-xs font-bold uppercase tracking-wider", idx === currentStep ? "text-primary" : "text-muted-foreground")}>
                  {step.title}
                </p>
              </div>
              {idx < steps.length - 1 && (
                <div 
                  className={cn(
                    "absolute top-5 left-1/2 w-full h-[2px] bg-muted -z-0",
                    idx < currentStep && "bg-primary"
                  )} 
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit(onFormSubmit)} className="bg-card border rounded-2xl p-8 shadow-sm">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="space-y-1">
              <h3 className="text-xl font-bold font-display">{steps[currentStep].title}</h3>
              <p className="text-sm text-muted-foreground">{steps[currentStep].description}</p>
            </div>

            {currentStep === 0 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="brandName">Brand Name</Label>
                  <Input id="brandName" placeholder="e.g. Jaipur Potteries" {...register("brandName")} />
                  {errors.brandName && <p className="text-xs text-destructive">{errors.brandName.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="legalName">Legal Name (As per PAN)</Label>
                  <Input id="legalName" placeholder="e.g. Rajesh Kumar" {...register("legalName")} />
                  {errors.legalName && <p className="text-xs text-destructive">{errors.legalName.message}</p>}
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="gstin">GSTIN</Label>
                  <Input id="gstin" placeholder="22AAAAA0000A1Z5" {...register("gstin")} />
                  {errors.gstin && <p className="text-xs text-destructive">{errors.gstin.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pan">PAN Number</Label>
                  <Input id="pan" placeholder="ABCDE1234F" {...register("pan")} />
                  {errors.pan && <p className="text-xs text-destructive">{errors.pan.message}</p>}
                </div>
                <div className="bg-muted/50 p-4 rounded-lg flex gap-3">
                  <Info className="w-5 h-5 text-muted-foreground shrink-0" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    We need your tax details to verify your business and comply with Indian marketplace regulations. These will be kept strictly confidential.
                  </p>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="bankName">Bank Name</Label>
                  <Input id="bankName" placeholder="HDFC Bank" {...register("bankName")} />
                  {errors.bankName && <p className="text-xs text-destructive">{errors.bankName.message}</p>}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="bankAccountNo">Account Number</Label>
                    <Input id="bankAccountNo" placeholder="501000..." {...register("bankAccountNo")} />
                    {errors.bankAccountNo && <p className="text-xs text-destructive">{errors.bankAccountNo.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bankIfsc">IFSC Code</Label>
                    <Input id="bankIfsc" placeholder="HDFC0000123" {...register("bankIfsc")} />
                    {errors.bankIfsc && <p className="text-xs text-destructive">{errors.bankIfsc.message}</p>}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {error && (
          <p className="mt-6 text-sm text-destructive bg-destructive/10 p-3 rounded-lg">{error}</p>
        )}

        <div className="mt-10 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={prevStep}
            disabled={currentStep === 0 || isPending}
            className={cn(currentStep === 0 && "invisible")}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          {currentStep === steps.length - 1 ? (
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Complete Onboarding"}
            </Button>
          ) : (
            <Button type="button" onClick={nextStep}>
              Next Step
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
