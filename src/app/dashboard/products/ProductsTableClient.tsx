"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Plus, Edit, Eye, Trash2, Package, ArrowUpDown, Search, Filter, X } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { archiveProductAction } from "./actions";

export interface Product {
  id: string;
  title: string;
  category: string;
  price: number;
  product_type: string;
  is_published: boolean;
  thumbnail_url?: string | null;
  created_at?: string | Date;
}

interface Props {
  initialProducts: Product[];
}

type SortField = "sno" | "title" | "category" | "price" | "status";
type SortOrder = "asc" | "desc";

export default function ProductsTableClient({ initialProducts }: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortField, setSortField] = useState<SortField>("sno");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  // Extract unique categories from seller's product catalog
  const categories = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [initialProducts]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  // Add original index for serial number (S.No.)
  const indexedProducts = initialProducts.map((p, idx) => ({
    ...p,
    sno: idx + 1,
  }));

  // Multi-field Filter (Text Search + Category Filter + Status Filter)
  const filteredProducts = indexedProducts.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.product_type.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === "all" ||
      p.category.toLowerCase() === selectedCategory.toLowerCase();

    const matchesStatus =
      selectedStatus === "all" ||
      (selectedStatus === "published" && p.is_published) ||
      (selectedStatus === "draft" && !p.is_published);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Sort
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let aVal: any;
    let bVal: any;

    if (sortField === "status") {
      aVal = a.is_published ? 1 : 0;
      bVal = b.is_published ? 1 : 0;
    } else {
      aVal = a[sortField as keyof typeof a];
      bVal = b[sortField as keyof typeof b];
    }

    if (typeof aVal === "string") {
      return sortOrder === "asc"
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    }

    return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
  });

  const hasActiveFilters = searchQuery !== "" || selectedCategory !== "all" || selectedStatus !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedStatus("all");
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls Bar */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 bg-white p-4 rounded-2xl border border-gray-150 shadow-2xs">
        {/* Search & Category Filter Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-3 flex-1">
          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-white transition-all"
            />
          </div>

          {/* Category Dropdown Filter */}
          <div className="relative w-full sm:w-52">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full pl-3 pr-8 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-white transition-all appearance-none cursor-pointer"
            >
              <option value="all">All Categories ({initialProducts.length})</option>
              {categories.map((cat) => {
                const count = initialProducts.filter((p) => p.category === cat).length;
                return (
                  <option key={cat} value={cat}>
                    {cat} ({count})
                  </option>
                );
              })}
            </select>
            <Filter className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Status Filter Dropdown */}
          <div className="relative w-full sm:w-40">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full pl-3 pr-8 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-white transition-all appearance-none cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft / Hidden</option>
            </select>
            <Filter className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Clear Filters button */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-xs text-gray-500 hover:text-gray-900 rounded-xl flex items-center gap-1.5 py-2 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              Reset Filters
            </Button>
          )}
        </div>

        {/* Add Product Button */}
        <Link href="/dashboard/products/new" className="shrink-0">
          <Button className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl text-xs sm:text-sm shadow-xs font-bold py-2.5">
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </Link>
      </div>

      {/* Category Pills Quick Filter */}
      {categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-gray-400 font-bold uppercase tracking-wider text-[10px] shrink-0 mr-1">Quick Browse:</span>
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-3 py-1 rounded-full font-medium transition-colors shrink-0 ${
              selectedCategory === "all"
                ? "bg-primary text-white font-bold"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All Products
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-full font-medium transition-colors shrink-0 ${
                selectedCategory.toLowerCase() === cat.toLowerCase()
                  ? "bg-primary text-white font-bold"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Products Table */}
      {sortedProducts.length > 0 ? (
        <div className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-gray-50/80 border-b border-gray-200">
                <tr>
                  <th
                    onClick={() => handleSort("sno")}
                    className="px-4 py-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-100/60 transition-colors w-16"
                  >
                    <div className="flex items-center gap-1">
                      <span>#</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("title")}
                    className="px-6 py-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-100/60 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      <span>Product</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("category")}
                    className="px-6 py-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-100/60 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      <span>Category</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("price")}
                    className="px-6 py-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-100/60 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      <span>Price</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("status")}
                    className="px-6 py-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-100/60 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      <span>Status</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>
                  <th className="px-6 py-4 font-semibold text-gray-700 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sortedProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-4 py-4 font-bold text-gray-400 text-xs">
                      {product.sno}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-gray-100 flex-shrink-0 overflow-hidden border border-gray-200/80">
                          {product.thumbnail_url ? (
                            <img
                              src={product.thumbnail_url}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center">
                              <Package className="h-5 w-5 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 line-clamp-1">{product.title}</p>
                          <p className="text-xs text-gray-500 mt-0.5 capitalize">
                            {product.product_type ? product.product_type.replace("_", " ") : "Standard Item"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600 font-semibold">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs bg-gray-100 text-gray-800 border border-gray-200">
                        {product.category || "Uncategorized"}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-extrabold text-gray-900 font-display">₹{product.price}</td>
                    <td className="px-6 py-4">
                      {product.is_published ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-800 border border-green-200">
                          Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/products/${product.id}`} target="_blank">
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" title="View public page">
                            <Eye className="h-4 w-4 text-gray-600" />
                          </Button>
                        </Link>
                        <Link href={`/dashboard/products/${product.id}/edit`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" title="Edit product">
                            <Edit className="h-4 w-4 text-indigo-600" />
                          </Button>
                        </Link>
                        <form action={async () => { await archiveProductAction(product.id); }}>
                          <Button
                            type="submit"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50"
                            title="Archive product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-white border border-dashed border-gray-200 rounded-2xl p-8 space-y-4">
          <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
            <Package className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-bold text-gray-900">
            {hasActiveFilters ? "No matching products found" : "No products added yet"}
          </h3>
          <p className="text-gray-500 text-sm max-w-sm mx-auto">
            {hasActiveFilters
              ? "Try adjusting your search filters or selected category."
              : "You haven't added any products to your shop catalog yet."}
          </p>
          {hasActiveFilters ? (
            <Button onClick={clearFilters} variant="outline" className="rounded-xl text-xs font-semibold mt-2">
              Clear All Filters
            </Button>
          ) : (
            <Link href="/dashboard/products/new" className="inline-block mt-2">
              <Button className="rounded-xl font-bold text-xs sm:text-sm">Add Your First Product</Button>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

