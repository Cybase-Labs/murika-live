// src/components/marketplace/profile/MyProductsTab.tsx

"use client";

import { API_FILE_URL } from "@/config/api";
import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Edit3,
  Eye,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createMarketplaceProduct,
  deleteMarketplaceProduct,
  formatMarketplaceMoney,
  getMarketplaceCategories,
  getMarketplaceColors,
  getMarketplaceSizes,
  getMyMarketplaceProducts,
  getProductStock,
  MarketplaceCategory,
  MarketplaceColor,
  MarketplaceProduct,
  MarketplaceSize,
  MarketplaceVariant,
  updateMarketplaceProduct,
} from "@/services/marketplace";
import { uploadFile } from "@/services/profile";

type Props = {
  locale: string;
  profile?: any;
};

type GalleryInput = {
  id: string;
  imageId: string;
  imageUrl: string;
  colorId: string;
  colorName: string;
  colorHex: string;
  sizeId: string;
  size: string;
  price: string;
  quantity: string;
  isUploading: boolean;
};

type ProductForm = {
  title: string;
  description: string;
  tags: string;
  categoryIds: string[];
  material: string;
  deliveryInfo: string;
  isActive: boolean;
};

const FALLBACK_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "One Size"];

const FILES_API_BASE_URL =
  process.env.NEXT_PUBLIC_FILES_API_BASE_URL ||
  API_FILE_URL;

const emptyForm: ProductForm = {
  title: "",
  description: "",
  tags: "",
  categoryIds: [],
  material: "",
  deliveryInfo: "",
  isActive: true,
};

function normalizeApiArray<T = any>(value: any): T[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.data?.data)) return value.data.data;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data?.items)) return value.data.items;
  if (Array.isArray(value?.results)) return value.results;
  if (Array.isArray(value?.data?.results)) return value.data.results;
  return [];
}

function getFileStreamUrl(fileId?: string) {
  if (!fileId) return "";

  const cleanBase = FILES_API_BASE_URL.replace(/\/$/, "");

  return `${cleanBase}/v1/files/stream/id/${fileId}`;
}

function ProductStreamImage({
  fileId,
  alt,
  className = "",
  priority = false,
}: {
  fileId?: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const src = getFileStreamUrl(fileId);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F9FAFB] text-sm font-black text-[#98A2B3] ${className}`}
      >
        No image
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={(event) => {
        console.error("Image stream failed:", { fileId, src });
        event.currentTarget.style.display = "none";
      }}
    />
  );
}

function splitCommaValues(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getCreativeProfileId(profile?: any) {
  return (
    profile?.creativeProfileId ||
    profile?.creative_profile_id ||
    profile?.id ||
    profile?.profile?.id ||
    profile?.creativeProfile?.id ||
    ""
  );
}

function createGalleryItem(): GalleryInput {
  return {
    id: `gallery-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    imageId: "",
    imageUrl: "",
    colorId: "",
    colorName: "",
    colorHex: "#f71849",
    sizeId: "",
    size: "One Size",
    price: "",
    quantity: "1",
    isUploading: false,
  };
}

function getColorPreview(name?: string) {
  const value = String(name || "").trim().toLowerCase();

  if (!value) return "#f71849";
  if (value.includes("black")) return "#111827";
  if (value.includes("white")) return "#ffffff";
  if (value.includes("blue")) return "#2563eb";
  if (value.includes("red")) return "#f71849";
  if (value.includes("green")) return "#16a34a";
  if (value.includes("yellow")) return "#fed41e";
  if (value.includes("purple")) return "#9867f6";
  if (value.includes("orange")) return "#f98d21";
  if (value.includes("pink")) return "#ec4899";
  if (value.includes("brown")) return "#92400e";
  if (value.includes("gray") || value.includes("grey")) return "#606060";
  if (value.includes("lime")) return "#aee50b";
  if (value.includes("gold")) return "#d4af37";

  return "#f71849";
}

function normalizeColorHex(color?: MarketplaceColor | null) {
  if (!color) return "#f71849";

  return color.hexCode || getColorPreview(color.name);
}

function getVariantSizeName(variant?: MarketplaceVariant) {
  if (!variant) return "One Size";

  if (typeof variant.size === "string") return variant.size;

  if (variant.size && typeof variant.size === "object") {
    return variant.size.name || "One Size";
  }

  return variant.sizeId || "One Size";
}

function getVariantSizeId(variant?: MarketplaceVariant) {
  if (!variant) return "";

  if (variant.size && typeof variant.size === "object") {
    return variant.size.id || "";
  }

  return variant.sizeId || "";
}

function getVariantColorName(variant?: MarketplaceVariant) {
  if (!variant) return "";

  if (typeof variant.color === "string") return variant.color;

  if (variant.color && typeof variant.color === "object") {
    return variant.color.name || "";
  }

  return variant.colorName || "";
}

function getVariantColorId(variant?: MarketplaceVariant) {
  if (!variant) return "";

  if (variant.color && typeof variant.color === "object") {
    return variant.color.id || "";
  }

  return variant.colorId || "";
}

function getVariantColorHex(variant?: MarketplaceVariant) {
  if (!variant) return "#f71849";

  if (
    variant.color &&
    typeof variant.color === "object" &&
    variant.color.hexCode
  ) {
    return variant.color.hexCode;
  }

  return variant.colorHex || getColorPreview(getVariantColorName(variant));
}

function getFileIdFromUpload(result: any) {
  return (
    result?.id ||
    result?.fileId ||
    result?.data?.id ||
    result?.data?.fileId ||
    result?.data?.imageId ||
    result?.data?.file?.id ||
    ""
  );
}

function getProductCoverImageId(product?: MarketplaceProduct) {
  return product?.gallery?.[0]?.imageId || product?.variants?.[0]?.imageId || "";
}

function ColorSwatch({
  color,
  selected,
  onClick,
}: {
  color: MarketplaceColor;
  selected: boolean;
  onClick: () => void;
}) {
  const hex = normalizeColorHex(color);
  const isWhite = hex.toLowerCase() === "#ffffff";
  const isLight =
    hex.toLowerCase() === "#ffffff" ||
    hex.toLowerCase() === "#fed41e" ||
    hex.toLowerCase() === "#aee50b";

  return (
    <button
      type="button"
      onClick={onClick}
      title={color.name}
      className={`group flex flex-col items-center gap-2 rounded-2xl p-2 transition ${selected ? "bg-[#fff1f5]" : "hover:bg-[#F9FAFB]"
        }`}
    >
      <div
        className={`relative flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-sm transition ${selected
          ? "border-[#f71849] ring-4 ring-[#f71849]/10"
          : isWhite
            ? "border-[#D0D5DD]"
            : "border-white"
          }`}
        style={{ backgroundColor: hex }}
      >
        {selected && (
          <span
            className={`absolute inset-0 flex items-center justify-center rounded-full ${isLight ? "text-[#111827]" : "text-white"
              }`}
          >
            <Check className="h-4 w-4" />
          </span>
        )}
      </div>

      <span
        className={`max-w-[72px] truncate text-center text-xs font-extrabold ${selected ? "text-[#f71849]" : "text-[#606060]"
          }`}
      >
        {color.name}
      </span>
    </button>
  );
}

export default function MyProductsTab({ locale, profile }: Props) {
  const queryClient = useQueryClient();
  const creativeProfileId = getCreativeProfileId(profile);

  const [query, setQuery] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<MarketplaceProduct | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<MarketplaceProduct | null>(null);

  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [gallery, setGallery] = useState<GalleryInput[]>([
    createGalleryItem(),
  ]);

  const productsQuery = useQuery({
    queryKey: ["my-marketplace-products"],
    queryFn: getMyMarketplaceProducts,
    staleTime: 1000 * 60,
  });

  const categoriesQuery = useQuery({
    queryKey: ["marketplace-categories"],
    queryFn: getMarketplaceCategories,
    staleTime: 1000 * 60 * 10,
  });

  const sizesQuery = useQuery({
    queryKey: ["marketplace-sizes"],
    queryFn: () => getMarketplaceSizes(),
    staleTime: 1000 * 60 * 10,
  });

  const colorsQuery = useQuery({
    queryKey: ["marketplace-colors"],
    queryFn: () => getMarketplaceColors(),
    staleTime: 1000 * 60 * 10,
  });

  const products = normalizeApiArray<MarketplaceProduct>(productsQuery.data);
  const categories = normalizeApiArray<MarketplaceCategory>(categoriesQuery.data);
  const apiSizes = normalizeApiArray<MarketplaceSize>(sizesQuery.data);
  const apiColors = normalizeApiArray<MarketplaceColor>(colorsQuery.data);

  const sizeOptions = useMemo(() => {
    const apiNames = normalizeApiArray<MarketplaceSize>(apiSizes)
      .map((size) => size?.name)
      .filter(Boolean);

    return Array.from(new Set([...apiNames, ...FALLBACK_SIZES]));
  }, [apiSizes]);

  const filteredProducts = useMemo(() => {
    const searchValue = query.trim().toLowerCase();

    return products.filter((product) => {
      const categoryIds =
        product.categoryIds ||
        product.categories?.map((category) => category.id) ||
        [];

      const matchesSearch =
        !searchValue ||
        product.title?.toLowerCase().includes(searchValue) ||
        product.description?.toLowerCase().includes(searchValue) ||
        product.tags?.some((tag) => tag.toLowerCase().includes(searchValue));

      const matchesCategory =
        !activeCategoryId || categoryIds.includes(activeCategoryId);

      return matchesSearch && matchesCategory;
    });
  }, [products, query, activeCategoryId]);

  const totalProducts = products.length;

  const totalStock = products.reduce(
    (sum, product) => sum + getProductStock(product),
    0
  );

  const inventoryValue = products.reduce(
    (sum, product) =>
      sum + getProductStock(product) * Number(product.price || 0),
    0
  );

  const updateGallery = (id: string, updates: Partial<GalleryInput>) => {
    setGallery((current) =>
      current.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const addGalleryItem = () => {
    setGallery((current) => [...current, createGalleryItem()]);
  };

  const removeGalleryItem = (id: string) => {
    setGallery((current) => {
      if (current.length === 1) return [createGalleryItem()];

      return current.filter((item) => item.id !== id);
    });
  };

  const uploadGalleryImage = async (id: string, file?: File) => {
    if (!file) return;

    updateGallery(id, { isUploading: true });

    try {
      const result: any = await uploadFile(
        file,
        "other" as any,
        "Marketplace product image" as any
      );

      const fileId = getFileIdFromUpload(result);

      if (!fileId) {
        throw new Error("Upload completed but no file ID was returned.");
      }

      updateGallery(id, {
        imageId: fileId,
        imageUrl: "",
        isUploading: false,
      });
    } catch (error: any) {
      updateGallery(id, { isUploading: false });

      alert(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to upload image."
      );
    }
  };

  const createMutation = useMutation({
    mutationFn: createMarketplaceProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-marketplace-products"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-products"] });
      closeModal();
    },
    onError: (error: any) => {
      alert(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to create product."
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      productId,
      payload,
    }: {
      productId: string;
      payload: any;
    }) => updateMarketplaceProduct(productId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["my-marketplace-products"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-products"] });
      queryClient.invalidateQueries({
        queryKey: ["marketplace-product", variables.productId],
      });
      closeModal();
    },
    onError: (error: any) => {
      alert(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update product."
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMarketplaceProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-marketplace-products"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-products"] });
      setDeleteTarget(null);
    },
    onError: (error: any) => {
      alert(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to delete product."
      );
    },
  });

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setGallery([createGalleryItem()]);
    setShowModal(true);
  };

  const openEditModal = (product: MarketplaceProduct) => {
    const productGallery = product.gallery || [];
    const variants = product.variants || [];

    const mappedGallery =
      productGallery.length > 0
        ? productGallery.map((item, index) => {
          const variant = variants[index];

          return {
            id: `gallery-${product.id}-${index}`,
            imageId: item.imageId || "",
            imageUrl: "",
            colorId: getVariantColorId(variant),
            colorName: getVariantColorName(variant),
            colorHex: getVariantColorHex(variant),
            sizeId: getVariantSizeId(variant),
            size: getVariantSizeName(variant),
            price: String(variant?.price ?? product.price ?? ""),
            quantity: String(
              variant?.variant_quantity ??
              variant?.quantity ??
              product.quantity ??
              1
            ),
            isUploading: false,
          };
        })
        : [createGalleryItem()];

    setEditingProduct(product);

    setForm({
      title: product.title || "",
      description: product.description || "",
      tags: product.tags?.join(", ") || "",
      categoryIds:
        product.categoryIds ||
        product.categories?.map((category) => category.id) ||
        [],
      material: product.material || "",
      deliveryInfo: product.deliveryInfo || "",
      isActive: product.isActive !== false,
    });

    setGallery(mappedGallery);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setGallery([createGalleryItem()]);
  };

  const buildPayload = () => {
    const uploadedGallery = gallery.filter((item) => item.imageId.trim());

    if (!creativeProfileId) throw new Error("Creative profile is missing.");
    if (!form.title.trim()) throw new Error("Product title is required.");
    if (!form.description.trim()) {
      throw new Error("Product description is required.");
    }
    if (!form.categoryIds.length) throw new Error("Select at least one category.");
    if (!uploadedGallery.length) throw new Error("Upload at least one product image.");

    const firstPrice = Number(uploadedGallery[0].price || 0);

    if (firstPrice <= 0) {
      throw new Error("The first product option must have a valid price.");
    }

    const totalQuantity = uploadedGallery.reduce(
      (sum, item) => sum + Number(item.quantity || 0),
      0
    );

    const variants = uploadedGallery.map((item) => {
      const selectedSize = apiSizes.find((size) => size.name === item.size);

      return {
        sizeId: item.sizeId || selectedSize?.id || undefined,
        colorId: item.colorId || undefined,
        colorName: item.colorName || undefined,
        colorHex: item.colorHex || undefined,
        size: item.size,
        price: Number(item.price || firstPrice),
        variant_quantity: Number(item.quantity || 0),
        imageId: item.imageId,
        imageUrl: getFileStreamUrl(item.imageId),
      };
    });

    return {
      title: form.title.trim(),
      description: form.description.trim(),
      quantity: totalQuantity,
      price: firstPrice,
      gallery: uploadedGallery.map((item) => ({
        imageId: item.imageId,
        imageUrl: getFileStreamUrl(item.imageId),
      })),
      tags: splitCommaValues(form.tags),
      categoryIds: form.categoryIds,
      creativeProfileId,
      colors: Array.from(
        new Set(uploadedGallery.map((item) => item.colorName).filter(Boolean))
      ),
      sizes: Array.from(
        new Set(uploadedGallery.map((item) => item.size).filter(Boolean))
      ),
      material: form.material.trim() || undefined,
      deliveryInfo: form.deliveryInfo.trim() || undefined,
      variants,
    };
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      const payload = buildPayload();

      if (editingProduct) {
        updateMutation.mutate({
          productId: editingProduct.id,
          payload: {
            ...payload,
            isActive: form.isActive,
          },
        });
      } else {
        createMutation.mutate(payload);
      }
    } catch (error: any) {
      alert(error?.message || "Please check product details.");
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const coverPreviewId = gallery.find((item) => item.imageId)?.imageId || "";

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] border border-[#EAECF0] bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#98A2B3]" />

            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search your products..."
              className="h-12 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] pl-12 pr-4 text-sm font-bold text-[#3B424E] outline-none transition placeholder:text-[#98A2B3] focus:border-[#f71849] focus:bg-white focus:ring-4 focus:ring-[#f71849]/10"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setActiveCategoryId("")}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-black transition ${!activeCategoryId
                ? "bg-[#f71849] text-white"
                : "bg-[#F9FAFB] text-[#606060] hover:bg-[#EEF0F3]"
                }`}
            >
              All
            </button>

            {categories.map((category: MarketplaceCategory) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategoryId(category.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-black transition ${activeCategoryId === category.id
                  ? "bg-[#f71849] text-white"
                  : "bg-[#F9FAFB] text-[#606060] hover:bg-[#EEF0F3]"
                  }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <Package className="h-5 w-5 text-[#f71849]" />
          <p className="mt-2 text-xs font-black uppercase tracking-wide text-[#98A2B3]">
            Products
          </p>
          <p className="mt-1 text-3xl font-black text-[#3B424E]">
            {totalProducts}
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <ShoppingBag className="h-5 w-5 text-[#9867f6]" />
          <p className="mt-2 text-xs font-black uppercase tracking-wide text-[#98A2B3]">
            Total stock
          </p>
          <p className="mt-1 text-3xl font-black text-[#3B424E]">
            {totalStock}
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <Star className="h-5 w-5 text-[#f98d21]" />
          <p className="mt-2 text-xs font-black uppercase tracking-wide text-[#98A2B3]">
            Inventory value
          </p>
          <p className="mt-1 text-xl font-black text-[#3B424E]">
            {formatMarketplaceMoney(inventoryValue)}
          </p>
        </div>
      </div>

      {productsQuery.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-[380px] animate-pulse rounded-[28px] bg-[#F9FAFB]"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-[#EAECF0] bg-white p-12 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-[#f71849]" />

          <h3 className="mt-4 text-2xl font-black uppercase text-[#3B424E]">
            No products yet
          </h3>

          <p className="mx-auto mt-2 max-w-xl text-sm font-semibold text-[#606060]/70">
            Add your first product to start selling in the marketplace.
          </p>

          <button
            type="button"
            onClick={openCreateModal}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#f71849] px-6 py-3 text-sm font-black text-white"
          >
            <Plus className="h-4 w-4" />
            Add first product
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="group overflow-hidden rounded-[28px] border border-[#EAECF0] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#F9FAFB]">
                <ProductStreamImage
                  fileId={getProductCoverImageId(product)}
                  alt={product.title}
                  priority
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />

                <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[11px] font-black uppercase text-[#f71849] shadow-sm">
                  Cover
                </span>
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="line-clamp-1 text-lg font-black text-[#3B424E]">
                    {product.title}
                  </h3>

                  <p className="shrink-0 text-base font-black text-[#f71849]">
                    {formatMarketplaceMoney(product.price)}
                  </p>
                </div>

                <p className="mt-2 line-clamp-2 text-sm font-medium leading-6 text-[#606060]">
                  {product.description}
                </p>

                <p className="mt-3 text-xs font-black uppercase tracking-wide text-[#98A2B3]">
                  Stock: {getProductStock(product)}
                </p>

                <div className="mt-5 grid grid-cols-[1fr_auto_auto] gap-2">
                  <Link
                    href={`/${locale}/marketplace/${product.id}`}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[#EAECF0] px-4 py-3 text-sm font-black text-[#3B424E] transition hover:bg-[#F9FAFB]"
                  >
                    <Eye className="h-4 w-4" />
                    View
                  </Link>

                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#EAECF0] text-[#606060] transition hover:bg-[#F9FAFB] hover:text-[#f71849]"
                    title="Edit product"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(product)}
                    className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 transition hover:bg-red-100"
                    title="Delete product"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-[1600] flex items-center justify-center bg-black/45 p-4">
          <div className="max-h-[94vh] w-full max-w-7xl overflow-y-auto rounded-[28px] bg-white shadow-2xl">
            <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#EAECF0] bg-white px-6 py-5">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
                  Marketplace product
                </p>

                <h3 className="mt-1 text-2xl font-black uppercase text-[#3B424E]">
                  {editingProduct ? "Edit product" : "Upload product"}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F5F6] text-[#606060] transition hover:bg-[#ECECEE]"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid lg:grid-cols-[1fr_440px]">
              <div className="space-y-6 p-6">
                <div className="grid gap-5 md:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-black text-[#3B424E]">
                      Product title
                    </span>

                    <input
                      value={form.title}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          title: event.target.value,
                        }))
                      }
                      placeholder="Premium T-Shirt"
                      className="mt-2 h-12 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 text-sm font-bold text-[#3B424E] outline-none transition focus:border-[#f71849] focus:bg-white focus:ring-4 focus:ring-[#f71849]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm font-black text-[#3B424E]">
                      Material
                    </span>

                    <input
                      value={form.material}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          material: event.target.value,
                        }))
                      }
                      placeholder="100% Cotton"
                      className="mt-2 h-12 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 text-sm font-bold text-[#3B424E] outline-none transition focus:border-[#f71849] focus:bg-white focus:ring-4 focus:ring-[#f71849]/10"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-sm font-black text-[#3B424E]">
                    Description
                  </span>

                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        description: event.target.value,
                      }))
                    }
                    rows={4}
                    placeholder="Describe your product"
                    className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-3 text-sm font-bold text-[#3B424E] outline-none transition focus:border-[#f71849] focus:bg-white focus:ring-4 focus:ring-[#f71849]/10"
                  />
                </label>

                <div>
                  <p className="text-sm font-black text-[#3B424E]">Categories</p>

                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {categories.map((category: MarketplaceCategory) => {
                      const selected = form.categoryIds.includes(category.id);

                      return (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              categoryIds: selected
                                ? prev.categoryIds.filter((id) => id !== category.id)
                                : [...prev.categoryIds, category.id],
                            }))
                          }
                          className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-black transition ${selected
                            ? "bg-[#f71849] text-white"
                            : "bg-[#F9FAFB] text-[#606060] hover:bg-[#EEF0F3]"
                            }`}
                        >
                          {category.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[32px] border border-[#EAECF0] bg-[#FCFCFD] p-5">
                  <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <h4 className="text-[34px] font-black leading-none tracking-tight text-[#3B424E]">
                        Gallery and options
                      </h4>

                      <p className="mt-3 max-w-2xl text-sm font-extrabold leading-7 text-[#7A7A7A]">
                        The first uploaded image is always the product cover.
                        Images are displayed from the stream API using their file
                        ID.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addGalleryItem}
                      className="flex items-center gap-2 rounded-lg border border-[#DADDE3] bg-white px-5 py-3 text-sm font-black text-[#3B424E] transition hover:bg-[#F9FAFB]"
                    >
                      <Plus className="h-4 w-4" />
                      <span className="truncate">Add image</span>
                    </button>
                  </div>

                  <div className="space-y-5">
                    {gallery.map((item, index) => (
                      <div
                        key={item.id}
                        className="rounded-[28px] border border-[#E6E8EC] bg-white p-5"
                      >
                        <div className="grid gap-5 xl:grid-cols-[320px_1fr_56px]">
                          <div>
                            <label className="relative flex h-[320px] cursor-pointer items-center justify-center overflow-hidden rounded-[28px] border-2 border-dashed border-[#E4E7EC] bg-[#F9FAFB] transition hover:border-[#f71849]/40">
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(event) =>
                                  uploadGalleryImage(
                                    item.id,
                                    event.target.files?.[0]
                                  )
                                }
                              />

                              {item.imageId ? (
                                <ProductStreamImage
                                  fileId={item.imageId}
                                  alt="Product"
                                  priority={index === 0}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="px-4 text-center">
                                  <UploadCloud className="mx-auto h-10 w-10 text-[#f71849]" />

                                  <p className="mt-3 text-sm font-black text-[#3B424E]">
                                    Upload product image
                                  </p>

                                  <p className="mt-1 text-xs font-semibold text-[#98A2B3]">
                                    Upload using file type Other
                                  </p>
                                </div>
                              )}

                              {item.isUploading && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                                  <Loader2 className="h-7 w-7 animate-spin text-white" />
                                </div>
                              )}

                              {index === 0 && (
                                <span className="absolute left-4 top-4 rounded-full bg-[#f71849] px-4 py-2 text-sm font-black uppercase text-white shadow-sm">
                                  Cover
                                </span>
                              )}
                            </label>
                          </div>

                          <div className="space-y-5">
                            <div>
                              <div className="flex items-center justify-between gap-3">
                                <p className="text-lg font-black text-[#3B424E]">
                                  Color
                                </p>

                                {item.colorName && (
                                  <div className="inline-flex items-center gap-2 rounded-full bg-[#F9FAFB] px-3 py-2 text-sm font-black text-[#3B424E]">
                                    <span
                                      className="h-4 w-4 rounded-full border border-[#D0D5DD]"
                                      style={{ backgroundColor: item.colorHex }}
                                    />
                                    {item.colorName}
                                  </div>
                                )}
                              </div>

                              <div className="mt-3 flex flex-wrap gap-2">
                                {apiColors.map((color: MarketplaceColor) => {
                                  const selected = item.colorId === color.id;

                                  return (
                                    <ColorSwatch
                                      key={color.id}
                                      color={color}
                                      selected={selected}
                                      onClick={() =>
                                        updateGallery(item.id, {
                                          colorId: color.id,
                                          colorName: color.name,
                                          colorHex: normalizeColorHex(color),
                                        })
                                      }
                                    />
                                  );
                                })}

                                {colorsQuery.isLoading && (
                                  <div className="flex h-16 items-center gap-2 rounded-2xl bg-[#F9FAFB] px-4 text-sm font-black text-[#606060]">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Loading colors
                                  </div>
                                )}

                                {!colorsQuery.isLoading && apiColors.length === 0 && (
                                  <div className="rounded-2xl border border-dashed border-[#EAECF0] bg-[#F9FAFB] px-4 py-3 text-sm font-bold text-[#606060]">
                                    No colors found from API.
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="grid gap-4 md:grid-cols-2">
                              <label>
                                <span className="text-sm font-black text-[#3B424E]">
                                  Size
                                </span>

                                <select
                                  value={item.size}
                                  onChange={(event) => {
                                    const sizeName = event.target.value;
                                    const selectedSize = apiSizes.find(
                                      (size) => size.name === sizeName
                                    );

                                    updateGallery(item.id, {
                                      size: sizeName,
                                      sizeId: selectedSize?.id || "",
                                    });
                                  }}
                                  className="mt-2 h-14 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 text-lg font-black text-[#3B424E] outline-none focus:border-[#f71849] focus:bg-white"
                                >
                                  {sizeOptions.map((size) => (
                                    <option key={size} value={size}>
                                      {size}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label>
                                <span className="text-sm font-black text-[#3B424E]">
                                  Price
                                </span>

                                <input
                                  type="number"
                                  value={item.price}
                                  onChange={(event) =>
                                    updateGallery(item.id, {
                                      price: event.target.value,
                                    })
                                  }
                                  placeholder="1500"
                                  className="mt-2 h-14 w-full rounded-2xl border border-[#f71849] bg-white px-4 text-lg font-black text-[#3B424E] outline-none ring-4 ring-[#f71849]/5"
                                />
                              </label>

                              <label>
                                <span className="text-sm font-black text-[#3B424E]">
                                  Quantity
                                </span>

                                <input
                                  type="number"
                                  value={item.quantity}
                                  min={0}
                                  onChange={(event) =>
                                    updateGallery(item.id, {
                                      quantity: event.target.value,
                                    })
                                  }
                                  className="mt-2 h-14 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 text-lg font-black text-[#3B424E] outline-none focus:border-[#f71849] focus:bg-white"
                                />
                              </label>
                            </div>
                          </div>

                          <div className="flex xl:justify-end">
                            <button
                              type="button"
                              onClick={() => removeGalleryItem(item.id)}
                              className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF1F3] text-[#f71849] transition hover:bg-[#FFE4E8]"
                              title="Remove option"
                            >
                              <Trash2 className="h-5 w-5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <label>
                    <span className="text-sm font-black text-[#3B424E]">
                      Tags
                    </span>

                    <input
                      value={form.tags}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          tags: event.target.value,
                        }))
                      }
                      placeholder="fashion, handmade, premium"
                      className="mt-2 h-12 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 text-sm font-bold text-[#3B424E] outline-none focus:border-[#f71849] focus:bg-white"
                    />
                  </label>

                  <label>
                    <span className="text-sm font-black text-[#3B424E]">
                      Delivery information
                    </span>

                    <input
                      value={form.deliveryInfo}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          deliveryInfo: event.target.value,
                        }))
                      }
                      placeholder="Delivery in 2–3 working days"
                      className="mt-2 h-12 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 text-sm font-bold text-[#3B424E] outline-none focus:border-[#f71849] focus:bg-white"
                    />
                  </label>
                </div>

                {editingProduct && (
                  <label className="flex items-center justify-between rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                    <div>
                      <p className="text-sm font-black text-[#3B424E]">
                        Product active
                      </p>
                      <p className="text-xs font-semibold text-[#606060]/65">
                        Turn off to hide the product from the marketplace.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          isActive: event.target.checked,
                        }))
                      }
                      className="h-5 w-5 accent-[#f71849]"
                    />
                  </label>
                )}
              </div>

              <aside className="border-l border-[#EAECF0] bg-[#FCFCFD] p-6">
                <div className="sticky top-24">
                  <p className="text-sm font-black uppercase tracking-[0.24em] text-[#f71849]">
                    Live preview
                  </p>

                  <div className="mt-4 overflow-hidden rounded-[32px] border border-[#E7E7E9] bg-white shadow-sm">
                    <div className="relative aspect-[4/3] bg-[#F4F4F5]">
                      {coverPreviewId ? (
                        <ProductStreamImage
                          fileId={coverPreviewId}
                          alt="Cover"
                          priority
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center">
                          <ImagePlus className="h-12 w-12 text-[#98A2B3]" />
                          <p className="mt-2 text-sm font-black text-[#98A2B3]">
                            Cover preview
                          </p>
                        </div>
                      )}

                      <span className="absolute left-4 top-4 rounded-full bg-[#f71849] px-4 py-2 text-sm font-black uppercase text-white">
                        Cover
                      </span>
                    </div>

                    <div className="space-y-4 p-6">
                      <div>
                        <h4 className="text-[22px] font-black uppercase leading-tight text-[#3B424E]">
                          {form.title || "Product title"}
                        </h4>

                        <p className="mt-3 text-base font-semibold leading-7 text-[#606060]">
                          {form.description || "Product description"}
                        </p>
                      </div>

                      <p className="text-[18px] font-black text-[#f71849]">
                        {gallery[0]?.price
                          ? formatMarketplaceMoney(gallery[0].price)
                          : "RF 0"}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {gallery[0]?.colorName && (
                          <span className="inline-flex items-center gap-2 rounded-full bg-[#F7F7F8] px-3 py-2 text-sm font-black text-[#3B424E]">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[#D0D5DD]"
                              style={{ backgroundColor: gallery[0].colorHex }}
                            />
                            {gallery[0].colorName}
                          </span>
                        )}

                        {gallery[0]?.size && (
                          <span className="rounded-full bg-[#FFF1F5] px-3 py-2 text-sm font-black text-[#f71849]">
                            {gallery[0].size}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-4 text-base font-black text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#df1743] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingProduct ? "Save changes" : "Publish product"}
                  </button>

                  <button
                    type="button"
                    onClick={closeModal}
                    className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-[#EAECF0] bg-white px-5 py-4 text-base font-black text-[#606060] transition hover:bg-[#F9FAFB]"
                  >
                    Cancel
                  </button>
                </div>
              </aside>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[1700] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="h-8 w-8" />
            </div>

            <h3 className="mt-5 text-2xl font-black text-[#3B424E]">
              Delete product?
            </h3>

            <p className="mt-2 text-sm font-medium leading-6 text-[#606060]">
              This will remove{" "}
              <span className="font-black text-[#3B424E]">
                {deleteTarget.title}
              </span>{" "}
              from your marketplace products.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-[#EAECF0] px-5 py-3 text-sm font-black text-[#606060] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-3 text-sm font-black text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleteMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
