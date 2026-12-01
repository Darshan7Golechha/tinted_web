import React from "react";
import GiftLoader, { GiftLoaderProps } from "@/presentation/components/common/gift-loader";

export default function LoadingSpinner(props: GiftLoaderProps) {
  return <GiftLoader size="md" {...props} />;
}

export { GiftLoader };
