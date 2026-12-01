"use client";

import { useState } from "react";
import Link from "next/link";
import { handleSellerSignup } from "./actions";
import { Button } from "@/presentation/components/ui/button";
import { Loader2, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { PRODUCT_CATEGORIES } from "@/domain/shared/constants";

export default function SellerSignupPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [emailVerificationRequired, setEmailVerificationRequired] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    storeName: "",
    category: "",
    experience: "",
    bio: "",
    city: "",
    state: "",
    instagram: "",
    website: "",
  });

  const categories = PRODUCT_CATEGORIES;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateStep1 = () => {
    if (!formData.fullName.trim()) return "Full name is required.";
    if (!formData.email.trim() || !formData.email.includes("@")) return "Enter a valid email.";
    if (formData.password.length < 8) return "Password must be at least 8 characters.";
    if (!/[0-9]/.test(formData.password)) return "Password must contain at least one number.";
    if (!/[^a-zA-Z0-9]/.test(formData.password)) return "Password must contain at least one special character.";
    if (!formData.phone.trim()) return "Phone number is required.";
    return null;
  };

  const validateStep2 = () => {
    if (!formData.storeName.trim()) return "Store name is required.";
    if (!formData.category) return "Please select a category.";
    if (!formData.city.trim()) return "City is required.";
    if (!formData.state.trim()) return "State is required.";
    return null;
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      const err = validateStep1();
      if (err) {
        setError(err);
        return;
      }
      setStep(2);
    } else if (step === 2) {
      const err = validateStep2();
      if (err) {
        setError(err);
        return;
      }
      setStep(3);
    }
  };

  const handlePrev = () => {
    setError(null);
    setStep((prev) => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await handleSellerSignup(formData);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(true);
        setEmailVerificationRequired(result.emailVerificationRequired || false);
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-[calc(105vh-64px)] flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full text-center space-y-6 bg-white p-8 border rounded-2xl shadow-sm">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto text-green-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 font-display">Application Received!</h2>
          {emailVerificationRequired ? (
            <p className="text-sm text-gray-500 leading-relaxed">
              We have sent a verification link to <strong className="text-gray-900">{formData.email}</strong>. Please check your email to activate your seller account and access your dashboard.
            </p>
          ) : (
            <p className="text-sm text-gray-500 leading-relaxed">
              Your account has been created successfully. You can now log in to the seller dashboard.
            </p>
          )}
          <div className="pt-2">
            <Link href="/store/login">
              <Button className="w-full bg-primary text-white hover:bg-primary/95 py-2.5 font-bold rounded-xl shadow-sm">
                Proceed to Login
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(105vh-64px)] flex-col lg:flex-row bg-background">
      {/* Left Column - Hero Visual (Desktop Only) */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between bg-primary p-12 text-white overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&q=80&w=1200"
            alt="Artisan workspace"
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
            Turn Your Craft Into a Thriving Business.
          </h1>
          <p className="text-lg text-white/80 leading-relaxed">
            Register as a seller and join the community of verified Indian artisans.
          </p>
        </div>

        <div className="relative z-10 flex gap-8">
          <div>
            <p className="text-2xl font-bold">1%</p>
            <p className="text-xs text-white/60 uppercase tracking-widest">Platform Fees</p>
          </div>
          <div>
            <p className="text-2xl font-bold">Weekly</p>
            <p className="text-xs text-white/60 uppercase tracking-widest">Direct Payouts</p>
          </div>
        </div>
      </div>

      {/* Right Column - Form */}
      <div className="flex flex-col flex-1 px-6 py-12 lg:px-20 justify-center">
        <div className="mx-auto w-full max-w-[440px] space-y-8">
          {/* Progress Indicator */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase tracking-wider">
              <span>Step {step} of 3</span>
              <span>{step === 1 ? "Personal" : step === 2 ? "Craft" : "Setup"} Details</span>
            </div>
            <div className="flex gap-2">
              <div className={`h-1.5 flex-1 rounded-full ${step >= 1 ? "bg-primary" : "bg-gray-250"}`} />
              <div className={`h-1.5 flex-1 rounded-full ${step >= 2 ? "bg-primary" : "bg-gray-250"}`} />
              <div className={`h-1.5 flex-1 rounded-full ${step >= 3 ? "bg-primary" : "bg-gray-250"}`} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {step > 1 && (
                <button onClick={handlePrev} className="text-gray-500 hover:text-gray-900 transition-colors p-1 -ml-1">
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <h2 className="text-2xl md:text-3xl font-display font-bold text-gray-900">
                Apply to Sell
              </h2>
            </div>
            <p className="text-sm text-gray-500">
              Already have a seller account?{" "}
              <Link href="/store/login" className="text-primary font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2 animate-in fade-in duration-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Personal Details */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    name="fullName"
                    required
                    value={formData.fullName}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="john@example.com"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    name="password"
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="••••••••"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Must be at least 8 characters with a number and special character.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Enter 10-digit mobile number"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>

                <Button type="button" onClick={handleNext} className="w-full bg-primary text-white hover:bg-primary/95 py-2.5 font-bold rounded-xl shadow-sm mt-4">
                  Continue
                </Button>
              </div>
            )}

            {/* Step 2: Craft Details */}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Store / Brand Name</label>
                  <input
                    type="text"
                    name="storeName"
                    required
                    value={formData.storeName}
                    onChange={handleInputChange}
                    placeholder="e.g. Ramesh Pottery Collections"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Primary Craft Category</label>
                  <select
                    name="category"
                    required
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  >
                    <option value="">Select a category</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Years of Crafting Experience</label>
                  <input
                    type="number"
                    name="experience"
                    value={formData.experience}
                    onChange={handleInputChange}
                    placeholder="e.g. 5"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
                    <input
                      type="text"
                      name="city"
                      required
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="e.g. Jaipur"
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">State</label>
                    <input
                      type="text"
                      name="state"
                      required
                      value={formData.state}
                      onChange={handleInputChange}
                      placeholder="e.g. Rajasthan"
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Brief Bio (Max 300 chars)</label>
                  <textarea
                    name="bio"
                    maxLength={300}
                    value={formData.bio}
                    onChange={handleInputChange}
                    placeholder="Tell us briefly about your craft, materials, or methods..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all h-20 resize-none"
                  />
                </div>

                <Button type="button" onClick={handleNext} className="w-full bg-primary text-white hover:bg-primary/95 py-2.5 font-bold rounded-xl shadow-sm mt-4">
                  Continue
                </Button>
              </div>
            )}

            {/* Step 3: Account Setup */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="bg-stone-50 border rounded-xl p-4 text-xs text-gray-500 leading-relaxed">
                  Provide your online store links or social portfolios. These are optional but help our team verify your craft during the approval process.
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Instagram Link (Optional)</label>
                  <input
                    type="url"
                    name="instagram"
                    value={formData.instagram}
                    onChange={handleInputChange}
                    placeholder="https://instagram.com/yourbrand"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Website Link (Optional)</label>
                  <input
                    type="url"
                    name="website"
                    value={formData.website}
                    onChange={handleInputChange}
                    placeholder="https://yourbrand.com"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-white hover:bg-primary/95 py-2.5 font-bold rounded-xl shadow-sm mt-6 flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting Application...
                    </>
                  ) : (
                    "Create Seller Account"
                  )}
                </Button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
