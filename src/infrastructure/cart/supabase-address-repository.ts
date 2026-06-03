import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { AddressRepository } from "@/domain/cart/repositories/address-repository";
import { Address, AddressInput } from "@/domain/cart/entities/address";
import { NotFoundError, ValidationError } from "@/domain/shared/errors";

export class SupabaseAddressRepository implements AddressRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private mapToDomain(dbAddress: any): Address {
    return {
      id: dbAddress.id,
      userId: dbAddress.user_id,
      label: dbAddress.label,
      line1: dbAddress.line1,
      line2: dbAddress.line2,
      city: dbAddress.city,
      state: dbAddress.state,
      pincode: dbAddress.pincode,
      isDefault: dbAddress.is_default,
      createdAt: new Date(dbAddress.created_at),
      updatedAt: new Date(dbAddress.updated_at),
    };
  }

  async getAddresses(userId: string): Promise<Address[]> {
    const { data, error } = await this.supabase
      .from("addresses")
      .select("*")
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch addresses: ${error.message}`);
    }

    return (data || []).map((addr) => this.mapToDomain(addr));
  }

  async getAddressById(userId: string, addressId: string): Promise<Address | null> {
    const { data, error } = await this.supabase
      .from("addresses")
      .select("*")
      .eq("id", addressId)
      .eq("user_id", userId)
      .single();

    if (error || !data) return null;
    return this.mapToDomain(data);
  }

  async createAddress(userId: string, address: AddressInput): Promise<Address> {
    // 1. Enforce max 4 addresses limit
    const { count, error: countError } = await this.supabase
      .from("addresses")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);

    if (countError) {
      throw new Error(`Failed to verify address count: ${countError.message}`);
    }

    if ((count || 0) >= 4) {
      throw new ValidationError("Maximum address limit (4) reached.");
    }

    // 2. Insert address
    const { data, error } = await this.supabase
      .from("addresses")
      .insert({
        user_id: userId,
        label: address.label,
        line1: address.line1,
        line2: address.line2 || null,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        is_default: address.isDefault,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create address: ${error.message}`);
    }

    return this.mapToDomain(data);
  }

  async updateAddress(userId: string, addressId: string, address: AddressInput): Promise<Address> {
    const { data, error } = await this.supabase
      .from("addresses")
      .update({
        label: address.label,
        line1: address.line1,
        line2: address.line2 || null,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        is_default: address.isDefault,
        updated_at: new Date().toISOString(),
      })
      .eq("id", addressId)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update address: ${error.message}`);
    }

    if (!data) {
      throw new NotFoundError("Address not found");
    }

    return this.mapToDomain(data);
  }

  async deleteAddress(userId: string, addressId: string): Promise<void> {
    // Check if referenced by active orders
    const active = await this.hasActiveOrders(addressId);
    if (active) {
      throw new ValidationError("Cannot delete address referenced by active orders.");
    }

    const { error } = await this.supabase
      .from("addresses")
      .delete()
      .eq("id", addressId)
      .eq("user_id", userId);

    if (error) {
      throw new Error(`Failed to delete address: ${error.message}`);
    }
  }

  async hasActiveOrders(addressId: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabase
        .from("orders")
        .select("id")
        .eq("address_id", addressId)
        .in("status", ["pending", "paid", "processing", "shipped"])
        .limit(1);

      if (error) {
        // Table doesn't exist yet, safe to fail open
        return false;
      }

      return (data && data.length > 0) ?? false;
    } catch {
      return false;
    }
  }
}
