import { Address, AddressInput } from "../entities/address";

export interface AddressRepository {
  getAddresses(userId: string): Promise<Address[]>;
  getAddressById(userId: string, addressId: string): Promise<Address | null>;
  createAddress(userId: string, address: AddressInput): Promise<Address>;
  updateAddress(userId: string, addressId: string, address: AddressInput): Promise<Address>;
  deleteAddress(userId: string, addressId: string): Promise<void>;
  hasActiveOrders(addressId: string): Promise<boolean>;
}
