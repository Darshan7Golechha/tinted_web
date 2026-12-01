"use client";

import * as React from "react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Loader2, Copy, Check } from "lucide-react";
import { createAdminInvite } from "./actions";

export default function AdminInvitePage() {
  const [email, setEmail] = React.useState("");
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [inviteLink, setInviteLink] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    setError(null);
    setInviteLink(null);

    try {
      const link = await createAdminInvite(email);
      setInviteLink(link);
      setEmail("");
    } catch (err: any) {
      setError(err.message || "Failed to create invite.");
    } finally {
      setIsPending(false);
    }
  };

  const copyToClipboard = () => {
    if (inviteLink && typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(inviteLink).catch((err) => {
        console.warn("Failed to copy invite link:", err);
      });
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="p-8 max-w-xl">
      <h1 className="text-3xl font-display font-bold mb-2">Invite Admin</h1>
      <p className="text-muted-foreground mb-8">
        Generate a unique invite link for a new admin. The link is valid for 48 hours.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Admin Email</Label>
          <Input 
            id="email" 
            type="email" 
            placeholder="admin@tinted.in" 
            required 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" disabled={isPending || !email}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            "Generate Link"
          )}
        </Button>
      </form>

      {inviteLink && (
        <div className="mt-8 p-4 border rounded-lg bg-muted/50 space-y-3 animate-in fade-in zoom-in-95">
          <Label>Invite Link</Label>
          <div className="flex items-center gap-2">
            <Input readOnly value={inviteLink} className="bg-background" />
            <Button variant="secondary" onClick={copyToClipboard} className="shrink-0">
              {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Share this link securely. It expires in 48 hours.</p>
        </div>
      )}
    </div>
  );
}
