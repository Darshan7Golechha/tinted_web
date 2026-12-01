"use client";

import { Printer } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

export default function PrintInvoiceButton() {
  return (
    <Button
      onClick={() => window.print()}
      className="bg-indigo-900 hover:bg-indigo-950 text-white rounded-xl text-xs font-bold py-2 px-5 flex items-center gap-2 shadow-md transition-all"
    >
      <Printer className="w-4 h-4" /> Print Tax Invoice
    </Button>
  );
}
