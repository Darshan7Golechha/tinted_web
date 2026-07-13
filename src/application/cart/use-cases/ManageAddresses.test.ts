import { describe, it, expect, vi, beforeEach } from "vitest";
import { ManageAddresses } from "./ManageAddresses";
import { AddressRepository } from "@/domain/cart/repositories/address-repository";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";
import { Address } from "@/domain/cart/entities/address";

describe("ManageAddresses UseCase", () => {
  let useCase: ManageAddresses;
  let mockRepo: AddressRepository;

  const mockAddress: Address = {
    id: "addr-1",
    userId: "user-1",
    label: "Home",
    line1: "123 Main St",
    line2: null,
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockRepo = {
      getAddresses: vi.fn(),
      getAddressById: vi.fn(),
      createAddress: vi.fn(),
      updateAddress: vi.fn(),
      deleteAddress: vi.fn(),
      hasActiveOrders: vi.fn(),
    };
    useCase = new ManageAddresses(mockRepo);
  });

  it("should list addresses for a user", async () => {
    vi.mocked(mockRepo.getAddresses).mockResolvedValue([mockAddress]);

    const result = await useCase.list("user-1");

    expect(result).toEqual([mockAddress]);
    expect(mockRepo.getAddresses).toHaveBeenCalledWith("user-1");
  });

  it("should throw ValidationError if address details are invalid (e.g. invalid pincode)", async () => {
    const invalidInput = {
      label: "Home",
      line1: "123 Main St",
      line2: null,
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "123", // too short
      isDefault: false,
    };

    await expect(useCase.create("user-1", invalidInput)).rejects.toThrow(ValidationError);
  });

  it("should create address with valid input", async () => {
    const validInput = {
      label: "Home",
      line1: "123 Main St",
      line2: null,
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400001",
      isDefault: false,
    };

    vi.mocked(mockRepo.createAddress).mockResolvedValue({
      ...mockAddress,
      id: "addr-2",
      isDefault: false,
    });

    const result = await useCase.create("user-1", validInput);

    expect(result.id).toBe("addr-2");
    expect(mockRepo.createAddress).toHaveBeenCalledWith("user-1", validInput);
  });

  it("should prevent deletion of address if it has active orders", async () => {
    vi.mocked(mockRepo.getAddressById).mockResolvedValue(mockAddress);
    vi.mocked(mockRepo.deleteAddress).mockRejectedValue(
      new ValidationError("Cannot delete address referenced by active orders.")
    );

    await expect(useCase.delete("user-1", "addr-1")).rejects.toThrow(ValidationError);
  });
});
