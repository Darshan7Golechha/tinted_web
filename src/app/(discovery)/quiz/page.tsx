"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  User, 
  Sparkles, 
  Gift, 
  Heart, 
  IndianRupee, 
  ChevronRight, 
  ChevronLeft, 
  Smile, 
  Flame, 
  TreePine, 
  Gem, 
  Briefcase 
} from "lucide-react";

interface StepConfig {
  title: string;
  subtitle: string;
  field: "recipient" | "occasion" | "budget" | "preference";
  options: { label: string; description: string; icon: any }[];
}

const STEPS: StepConfig[] = [
  {
    title: "Who is this gift for?",
    subtitle: "Help us narrow down the taste and style of your recipient.",
    field: "recipient",
    options: [
      { label: "Her", description: "Wife, girlfriend, mother, sister, or friend", icon: Heart },
      { label: "Him", description: "Husband, boyfriend, father, brother, or friend", icon: User },
      { label: "Couple", description: "For weddings, anniversaries, or housewarmings", icon: Smile },
      { label: "Parents", description: "Thoughtful gifts for mothers and fathers", icon: Heart },
      { label: "Colleague", description: "Professional yet warm gifts for coworkers", icon: Briefcase },
      { label: "Kid", description: "Fun, creative, and playful items for children", icon: Sparkles },
      { label: "Anyone", description: "Versatile crowd-pleasers for any recipient", icon: Gift },
    ],
  },
  {
    title: "What is the occasion?",
    subtitle: "We'll tailor recommendations to match the celebration's vibe.",
    field: "occasion",
    options: [
      { label: "Birthday", description: "Celebrate another year in style", icon: Sparkles },
      { label: "Anniversary", description: "Romantic milestones and memories", icon: Heart },
      { label: "Wedding", description: "Elegant tokens for their special day", icon: Gift },
      { label: "Thank You", description: "Express gratitude with a handcrafted touch", icon: Smile },
      { label: "Diwali", description: "Festive lights, sweets, and decor updates", icon: Flame },
      { label: "Just Because", description: "Surprise them for no reason at all", icon: Smile },
      { label: "Corporate", description: "Elegant gifts for clients and partners", icon: Briefcase },
    ],
  },
  {
    title: "What is your budget?",
    subtitle: "We'll find the best quality options within your target price.",
    field: "budget",
    options: [
      { label: "Under ₹500", description: "Pocket-friendly handmade treats", icon: IndianRupee },
      { label: "₹500–₹2000", description: "Great artisan choices & custom items", icon: IndianRupee },
      { label: "₹2000–₹5000", description: "Premium handcrafted gift sets", icon: IndianRupee },
      { label: "Above ₹5000", description: "Ultra-premium statement pieces", icon: IndianRupee },
    ],
  },
  {
    title: "Any gifting preferences?",
    subtitle: "Select a theme that speaks to the recipient's values.",
    field: "preference",
    options: [
      { label: "Personalised", description: "Custom names, monograms, or messages", icon: Sparkles },
      { label: "Eco-Friendly", description: "Sustainable, organic, or green products", icon: TreePine },
      { label: "Handmade", description: "100% crafted by local artisans", icon: Heart },
      { label: "Luxury", description: "High-end materials and packaging", icon: Gem },
      { label: "Surprise Me", description: "A curation of Tinted's best-selling products", icon: Gift },
    ],
  },
];

export default function GiftQuizPage() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({
    recipient: "",
    occasion: "",
    budget: "",
    preference: "",
  });

  const currentStep = STEPS[stepIndex] || STEPS[STEPS.length - 1];

  const handleSelectOption = (value: string) => {
    setAnswers((prev) => {
      const updated = { ...prev, [currentStep.field]: value };
      
      setTimeout(() => {
        if (stepIndex < STEPS.length - 1) {
          setStepIndex((idx) => Math.min(idx + 1, STEPS.length - 1));
        } else {
          const params = new URLSearchParams(updated);
          router.push(`/quiz/results?${params.toString()}`);
        }
      }, 350);

      return updated;
    });
  };

  const handleNext = () => {
    if (stepIndex < STEPS.length - 1) {
      setStepIndex((prev) => Math.min(prev + 1, STEPS.length - 1));
    } else {
      const params = new URLSearchParams(answers);
      router.push(`/quiz/results?${params.toString()}`);
    }
  };

  const handleBack = () => {
    if (stepIndex > 0) {
      setStepIndex((prev) => Math.max(prev - 1, 0));
    }
  };

  const isCurrentStepAnswered = !!answers[currentStep.field];
  const progressPercent = ((stepIndex + 1) / STEPS.length) * 100;

  return (
    <div className="py-16 px-4 bg-gradient-to-b from-primary/5 via-transparent to-transparent min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-2xl bg-white border border-gray-100 rounded-3xl shadow-xl p-8 md:p-12 relative overflow-hidden transition-all duration-300">
        {/* Animated Gradient Accent at Top */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary/80 to-purple-600" />

        {/* Step Counter & Progress bar */}
        <div className="flex items-center justify-between mb-6 text-sm text-gray-500">
          <span className="font-semibold text-primary">
            Step {stepIndex + 1} of {STEPS.length}
          </span>
          <span className="font-medium text-gray-400">
            {STEPS[stepIndex].field.toUpperCase()}
          </span>
        </div>

        {/* Progress Bar Container */}
        <div className="w-full h-1.5 bg-gray-100 rounded-full mb-8 overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-primary to-purple-600 transition-all duration-300 ease-out" 
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-2 font-outfit">
            {currentStep.title}
          </h1>
          <p className="text-gray-600 text-sm md:text-base leading-relaxed">
            {currentStep.subtitle}
          </p>
        </div>

        {/* Options Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10 max-h-[40vh] overflow-y-auto pr-1">
          {currentStep.options.map((option) => {
            const Icon = option.icon;
            const isSelected = answers[currentStep.field] === option.label;

            return (
              <button
                type="button"
                key={option.label}
                onClick={() => handleSelectOption(option.label)}
                className={`cursor-pointer flex items-start text-left p-5 rounded-2xl border transition-all duration-200 group relative ${
                  isSelected
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-md"
                    : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 hover:shadow-sm"
                }`}
              >
                <div className={`p-3 rounded-xl mr-4 transition-colors ${
                  isSelected ? "bg-primary text-white" : "bg-gray-100 text-gray-500 group-hover:bg-primary/10 group-hover:text-primary"
                }`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <span className={`block font-bold text-base transition-colors ${
                    isSelected ? "text-primary" : "text-gray-900"
                  }`}>
                    {option.label}
                  </span>
                  <span className="block text-gray-500 text-xs mt-1 leading-snug">
                    {option.description}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-between border-t border-gray-100 pt-6">
          <button
            onClick={handleBack}
            disabled={stepIndex === 0}
            className={`flex items-center px-5 py-3 rounded-xl border text-sm font-bold transition-all ${
              stepIndex === 0
                ? "border-gray-100 text-gray-300 cursor-not-allowed"
                : "border-gray-200 text-gray-700 hover:bg-gray-50 active:scale-95"
            }`}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back
          </button>

          <button
            onClick={handleNext}
            disabled={!isCurrentStepAnswered}
            className={`flex items-center px-6 py-3 rounded-xl text-sm font-bold text-white transition-all shadow-md active:scale-95 ${
              isCurrentStepAnswered
                ? "bg-gradient-to-r from-primary to-purple-600 hover:opacity-90 shadow-primary/20"
                : "bg-gray-300 text-gray-500 cursor-not-allowed shadow-none"
            }`}
          >
            {stepIndex === STEPS.length - 1 ? "Generate Gift Guide" : "Continue"}
            <ChevronRight className="w-4 h-4 ml-2" />
          </button>
        </div>
      </div>
    </div>
  );
}
