import { AddressRepository } from "@/domain/cart/repositories/address-repository";
import { Address, AddressInput, AddressInputSchema } from "@/domain/cart/entities/address";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";

export class ManageAddresses {
  constructor(private readonly addressRepository: AddressRepository) {}

  async list(userId: string): Promise<Address[]> {
    return await this.addressRepository.getAddresses(userId);
  }

  async create(userId: string, input: AddressInput): Promise<Address> {
    const parsed = AddressInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Invalid address details", parsed.error.flatten().fieldErrors);
    }
    return await this.addressRepository.createAddress(userId, parsed.data);
  }

  async update(userId: string, addressId: string, input: AddressInput): Promise<Address> {
    const parsed = AddressInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Invalid address details", parsed.error.flatten().fieldErrors);
    }

    const existing = await this.addressRepository.getAddressById(userId, addressId);
    if (!existing) {
      throw new NotFoundError("Address not found");
    }

    return await this.addressRepository.updateAddress(userId, addressId, parsed.data);
  }

  async delete(userId: string, addressId: string): Promise<void> {
    const existing = await this.addressRepository.getAddressById(userId, addressId);
    if (!existing) {
      throw new NotFoundError("Address not found");
    }

    await this.addressRepository.deleteAddress(userId, addressId);
  }
}
