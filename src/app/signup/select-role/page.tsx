"use client";

import * as React from "react";
import { Button } from "@/presentation/components/ui/button";
import { Label } from "@/presentation/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/presentation/components/ui/radio-group";
import { User, Store, Building2, Loader2 } from "lucide-react";
import { cn } from "@/presentation/components/ui/utils";
import { selectOAuthRole } from "./actions";
import Link from "next/link";

export default function SelectRolePage() {
  const [selectedRole, setSelectedRole] = React.useState<"buyer" | "seller" | "corporate">("buyer");
  const [isPending, setIsPending] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    try {
      await selectOAuthRole(selectedRole);
    } catch (error) {
      // Ignore NEXT_REDIRECT errors
      setIsPending(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-12">
      <div className="mx-auto w-full max-w-[440px] space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block mb-4 font-display text-2xl font-bold tracking-tighter text-primary">
            TINTED
          </Link>
          <h2 className="text-3xl font-display font-bold text-foreground">Welcome to Tinted!</h2>
          <p className="text-muted-foreground">
            How would you like to use Tinted?
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <RadioGroup
            value={selectedRole}
            onValueChange={(val: any) => setSelectedRole(val)}
            className="grid grid-cols-1 gap-4"
          >
            <RoleCard
              value="buyer"
              title="Buyer"
              description="Shop unique handmade gifts"
              icon={<User className="h-6 w-6" />}
              isSelected={selectedRole === "buyer"}
            />
            <RoleCard
              value="seller"
              title="Artisan"
              description="Sell your creations"
              icon={<Store className="h-6 w-6" />}
              isSelected={selectedRole === "seller"}
            />
            <RoleCard
              value="corporate"
              title="Corporate"
              description="Bulk orders & gifting"
              icon={<Building2 className="h-6 w-6" />}
              isSelected={selectedRole === "corporate"}
            />
          </RadioGroup>

          <Button type="submit" className="w-full h-12 text-lg" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Saving...
              </>
            ) : (
              "Continue"
            )}
          </Button>
        </form>
      </div>
    </div>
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
        "relative flex items-center gap-4 rounded-xl border-2 bg-background p-4 cursor-pointer transition-all hover:bg-accent/50",
        isSelected ? "border-primary bg-primary/[0.03] ring-1 ring-primary/20" : "border-muted"
      )}
    >
      <RadioGroupItem value={value} id={value} className="sr-only" />
      <div className={cn("rounded-full p-3 flex-shrink-0", isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
        {icon}
      </div>
      <div>
        <p className="font-bold text-lg">{title}</p>
        <p className="text-sm text-muted-foreground mt-0.5 leading-tight">{description}</p>
      </div>
    </Label>
  );
}
