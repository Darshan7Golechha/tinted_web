import { describe, it, expect, vi, beforeEach } from "vitest";
import { GenerateGSTInvoice } from "./GenerateGSTInvoice";
import { GetInvoiceDownloadUrl } from "./GetInvoiceDownloadUrl";

// Mock DB State
const mockDb: {
  order: Record<string, any> | null;
  orderItems: Record<string, any>[] | null;
  corporateProfile: Record<string, any> | null;
  sellerProfile: Record<string, any> | null;
  sellerKyc: Record<string, any> | null;
  profile: Record<string, any> | null;
} = {
  order: null,
  orderItems: null,
  corporateProfile: null,
  sellerProfile: null,
  sellerKyc: null,
  profile: null,
};

// Table-aware Supabase Client Mock
const mockSupabase = {
  from: vi.fn().mockImplementation((table: string) => {
    return {
      select: vi.fn().mockImplementation(() => {
        const queryChain = {
          eq: vi.fn().mockImplementation(() => {
            const chain = {
              single: vi.fn().mockImplementation(async () => {
                if (table === "orders") return { data: mockDb.order, error: null };
                if (table === "corporate_profiles") return { data: mockDb.corporateProfile, error: null };
                if (table === "seller_profiles") return { data: mockDb.sellerProfile, error: null };
                if (table === "seller_kyc") return { data: mockDb.sellerKyc, error: null };
                if (table === "profiles") return { data: mockDb.profile, error: null };
                return { data: null, error: null };
              }),
              then: (resolve: any) => {
                if (table === "order_items") {
                  resolve({ data: mockDb.orderItems, error: null });
                } else {
                  resolve({ data: null, error: null });
                }
              },
            };
            return chain;
          }),
        };
        return queryChain;
      }),
    };
  }),
};

vi.mock("@/infrastructure/supabase/client", () => ({
  createClient: () => mockSupabase,
}));

// Mock InvoiceService
const mockGenerateInvoicePdf = vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3]));
const mockUploadInvoice = vi.fn().mockResolvedValue("invoices/order-1/invoice.pdf");
const mockGetSignedDownloadUrl = vi.fn().mockResolvedValue("https://signed-url.com/invoice.pdf");

vi.mock("@/infrastructure/invoice/invoice-service", () => {
  return {
    InvoiceService: vi.fn().mockImplementation(() => {
      return {
        generateInvoicePdf: mockGenerateInvoicePdf,
        uploadInvoice: mockUploadInvoice,
        getSignedDownloadUrl: mockGetSignedDownloadUrl,
      };
    }),
  };
});

describe("Corporate Gifting Use Cases", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDb.order = null;
    mockDb.orderItems = null;
    mockDb.corporateProfile = null;
    mockDb.sellerProfile = null;
    mockDb.sellerKyc = null;
    mockDb.profile = null;
  });

  describe("GenerateGSTInvoice", () => {
    it("should successfully generate and upload invoice for a corporate order", async () => {
      mockDb.order = {
        id: "order-1",
        buyer_id: "buyer-1",
        seller_id: "seller-1",
        shipping_cost: 100,
        gift_wrap_cost: 0,
        created_at: "2026-06-10T00:00:00Z",
      };

      mockDb.orderItems = [
        {
          quantity: 2,
          unit_price: 500,
          products: {
            title: "Custom Mug",
            category: "Art & Craft",
          },
        },
      ];

      mockDb.corporateProfile = {
        id: "buyer-1",
        company_name: "Google",
        contact_person: "Larry Page",
        gst_number: "07AAAAA0000A1Z5",
        billing_address: { line1: "1600 Amphitheatre Pkwy" },
      };

      mockDb.sellerProfile = {
        store_name: "Artisan Co",
        city: "Jaipur",
        state: "Rajasthan",
      };

      mockDb.sellerKyc = {
        gst_number: "08BBBBB0000B1Z6",
      };

      const useCase = new GenerateGSTInvoice();
      await useCase.execute("order-1");

      expect(mockGenerateInvoicePdf).toHaveBeenCalled();
      expect(mockUploadInvoice).toHaveBeenCalledWith("order-1", expect.any(Uint8Array));
    });
  });

  describe("GetInvoiceDownloadUrl", () => {
    it("should allow buyer to get signed URL", async () => {
      mockDb.order = {
        buyer_id: "buyer-1",
        seller_id: "seller-1",
      };

      const useCase = new GetInvoiceDownloadUrl();
      const url = await useCase.execute("order-1", "buyer-1");

      expect(url).toBe("https://signed-url.com/invoice.pdf");
      expect(mockGetSignedDownloadUrl).toHaveBeenCalledWith("order-1");
    });

    it("should allow admin to get signed URL", async () => {
      mockDb.order = {
        buyer_id: "buyer-1",
        seller_id: "seller-1",
      };

      mockDb.profile = {
        role: "admin",
      };

      const useCase = new GetInvoiceDownloadUrl();
      const url = await useCase.execute("order-1", "admin-user-1");

      expect(url).toBe("https://signed-url.com/invoice.pdf");
    });

    it("should throw error if unauthorized user tries to access", async () => {
      mockDb.order = {
        buyer_id: "buyer-1",
        seller_id: "seller-1",
      };

      mockDb.profile = {
        role: "buyer",
      };

      const useCase = new GetInvoiceDownloadUrl();
      await expect(useCase.execute("order-1", "random-user-1")).rejects.toThrow("Unauthorized to access this invoice");
    });
  });
});
