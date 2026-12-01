import GiftLoader from "@/presentation/components/common/gift-loader";

export default function RootLoading() {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-stone-900/10 backdrop-blur-sm">
      <GiftLoader size="lg" text="Unwrapping Tinted..." />
    </div>
  );
}
