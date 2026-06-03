"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import Cropper from "react-easy-crop";
import {
  Boxes,
  Check,
  Edit3,
  Eye,
  ImagePlus,
  Package,
  Palette,
  Plus,
  Ruler,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { formatMoney } from "@/lib/marketplace-data";
import {
  createMarketplaceProduct,
  deleteMarketplaceProduct,
  getMarketplaceCategories,
  getMarketplaceColors,
  getMarketplaceSizes,
  getMyMarketplaceProducts,
  MarketplaceCategory,
  MarketplaceProduct,
  updateMarketplaceProduct,
} from "@/services/marketplace";
import { FileType, uploadFile } from "@/services/profile";
import { getStreamUrl } from "@/utils/fileStreaming";
import { API_BASE_URL } from "@/services/events";

type Props = {
  locale: string;
  profile?: any;
};

type VariantInput = {
  id: string;
  sizeId: string;
  colorId: string;
  price: string;
  quantity: string;
  image: string;
  imageId?: string;
  file?: File;
};

type ProductImageInput = {
  id: string;
  image: string;
  imageId?: string;
  file?: File;
};

type CropTarget =
  | { kind: "featured" }
  | { kind: "gallery"; galleryId?: string }
  | { kind: "variant"; variantId: string };

type PendingCrop = {
  file: File;
  imageSrc: string;
  target: CropTarget;
};

type CropArea = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type MarketplaceColorOption = {
  id: string;
  name: string;
  hexCode?: string;
  hex?: string;
  colorCode?: string;
  value?: string;
};

type MarketplaceSizeOption = {
  id: string;
  name: string;
};

const emptyVariant = (index = 0): VariantInput => ({
  id: `variant-${Date.now()}-${index}`,
  sizeId: "",
  colorId: "",
  price: "",
  quantity: "1",
  image: "",
});

const defaultForm = {
  title: "",
  categoryIds: [] as string[],
  description: "",
  price: "",
  currency: "RWF",
  stock: "1",
  material: "",
  deliveryInfo: "",
  dimension: "",
  tagsInput: "",
};

const COMMON_CURRENCIES = [
  { code: "RWF", name: "Rwandan Franc" },
  { code: "USD", name: "US Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "KES", name: "Kenyan Shilling" },
  { code: "UGX", name: "Ugandan Shilling" },
  { code: "TZS", name: "Tanzanian Shilling" },
  { code: "BIF", name: "Burundian Franc" },
  { code: "CDF", name: "Congolese Franc" },
  { code: "NGN", name: "Nigerian Naira" },
  { code: "ZAR", name: "South African Rand" },
  { code: "XOF", name: "West African CFA Franc" },
  { code: "XAF", name: "Central African CFA Franc" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "AUD", name: "Australian Dollar" },
];

const PRODUCT_IMAGE_CROP_ENABLED = false;

const inputClass =
  "h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#f71849] focus:ring-4 focus:ring-[#f71849]/10";

const textareaClass =
  "min-h-32 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#f71849] focus:ring-4 focus:ring-[#f71849]/10";

const labelClass =
  "mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function getUploadFileId(response: any) {
  return response?.data?.id || response?.id || response?.fileId || "";
}

function getUploadFileUrl(response: any, fileId: string) {
  return (
    response?.data?.file_url ||
    response?.data?.url ||
    response?.url ||
    getStreamUrl(fileId) ||
    ""
  );
}

async function uploadProductImage(file: File) {
  const response = await uploadFile(
    file,
    FileType.OTHER,
    "Marketplace product image",
  );
  const imageId = getUploadFileId(response);
  const imageUrl = getUploadFileUrl(response, imageId);

  if (!imageId || !imageUrl) {
    throw new Error("Image upload did not return a usable file.");
  }

  return { imageId, imageUrl };
}

function cropTitleForTarget(target: CropTarget) {
  if (target.kind === "featured") return "Crop featured image";
  if (target.kind === "gallery") return "Crop gallery image";
  return "Crop variant image";
}

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", reject);
    image.src = url;
  });
}

async function getCroppedImageFile(
  imageSrc: string,
  pixelCrop: CropArea,
  sourceFile: File,
) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not prepare image crop.");
  }

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  context.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height,
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (nextBlob) => {
        if (!nextBlob) {
          reject(new Error("Could not crop image."));
          return;
        }

        resolve(nextBlob);
      },
      "image/jpeg",
      0.95,
    );
  });

  const baseName = sourceFile.name.replace(/\.[^.]+$/, "") || "product-image";

  return new File([blob], `${baseName}-cropped.jpg`, {
    type: "image/jpeg",
  });
}

function ProductImageCropModal({
  pendingCrop,
  onClose,
  onUseOriginal,
  onCrop,
}: {
  pendingCrop: PendingCrop;
  onClose: () => void;
  onUseOriginal: () => void;
  onCrop: (file: File) => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropArea | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [imageAspect, setImageAspect] = useState(4 / 3);

  useEffect(() => {
    let active = true;
    const image = new window.Image();

    image.onload = () => {
      if (!active || !image.naturalWidth || !image.naturalHeight) return;
      setImageAspect(image.naturalWidth / image.naturalHeight);
    };

    image.src = pendingCrop.imageSrc;

    return () => {
      active = false;
    };
  }, [pendingCrop.imageSrc]);

  const handleCrop = async () => {
    if (!croppedAreaPixels) {
      setErrorMessage("Move the image once, then crop.");
      return;
    }

    setIsProcessing(true);
    setErrorMessage("");

    try {
      const croppedFile = await getCroppedImageFile(
        pendingCrop.imageSrc,
        croppedAreaPixels,
        pendingCrop.file,
      );
      onCrop(croppedFile);
    } catch (error: any) {
      setErrorMessage(error?.message || "Could not crop this image.");
    } finally {
      setIsProcessing(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 p-3">
      <div className="w-full max-w-3xl overflow-hidden rounded-[2rem] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h3 className="text-lg font-semibold uppercase text-gray-950">
              {cropTitleForTarget(pendingCrop.target)}
            </h3>
            <p className="mt-1 text-sm font-medium text-gray-500">
              Adjust the crop, or keep the full original image.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200 hover:text-gray-900"
            aria-label="Close image crop"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative h-[420px] bg-gray-950">
          <Cropper
            image={pendingCrop.imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={imageAspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, nextPixels) => setCroppedAreaPixels(nextPixels)}
            cropShape="rect"
            showGrid
            restrictPosition={false}
          />
        </div>

        {errorMessage ? (
          <div className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">
            {errorMessage}
          </div>
        ) : null}

        <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">
          <div className="mb-4 flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-600">Zoom</span>
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="h-2 flex-1 cursor-pointer accent-[#f71849]"
            />
            <span className="w-10 text-right text-sm font-semibold text-gray-500">
              {zoom.toFixed(1)}x
            </span>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={onUseOriginal}
              disabled={isProcessing}
              className="rounded-full border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-60"
            >
              Use original
            </button>
            <button
              type="button"
              onClick={handleCrop}
              disabled={isProcessing}
              className="rounded-full bg-[#f71849] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742] disabled:opacity-60"
            >
              {isProcessing ? "Cropping..." : "Crop image"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function categoryName(
  product: MarketplaceProduct,
  categories: MarketplaceCategory[],
) {
  return (
    product.categories?.[0]?.name ||
    product.category ||
    categories.find((item) => item.id === product.categoryIds?.[0])?.name ||
    "Artwork"
  );
}

function categoryIdsFromProduct(
  product: MarketplaceProduct,
  categories: MarketplaceCategory[],
) {
  const directIds = Array.isArray(product.categoryIds)
    ? product.categoryIds.filter(Boolean)
    : [];

  const nestedIds = Array.isArray(product.categories)
    ? product.categories.map((item: any) => item.id).filter(Boolean)
    : [];

  const nameMatch = product.category
    ? categories.find((item) => item.name === product.category)?.id
    : "";

  return Array.from(new Set([...directIds, ...nestedIds, nameMatch].filter(Boolean)));
}

function resolveFileImage(imageUrl?: string, imageId?: string) {
  if (imageId) return getStreamUrl(imageId) || `/api/v1/files/stream/id/${imageId}`;
  return imageUrl || "";
}

function productImages(product: MarketplaceProduct) {
  const featuredImage = resolveFileImage(
    product.featuredImageUrl,
    product.featuredImageId,
  );

  const galleryImages = (product.gallery || [])
    .map((item) => resolveFileImage(item.imageUrl, item.imageId))
    .filter(Boolean);

  const variantImages = (product.variants || [])
    .map((item: any) => resolveFileImage(item.imageUrl, item.imageId))
    .filter(Boolean);

  return Array.from(
    new Set(
      [
        featuredImage,
        ...galleryImages,
        ...variantImages,
        ...(product.images || []),
      ].filter(Boolean),
    ),
  );
}

function productStock(product: MarketplaceProduct) {
  if (typeof product.quantity === "number") return product.quantity;
  if (typeof product.stock === "number") return product.stock;

  return (product.variants || []).reduce(
    (sum, variant: any) =>
      sum + Number(variant.variant_quantity ?? variant.quantity ?? 0),
    0,
  );
}

function guessColorHex(name?: string) {
  const value = String(name || "").toLowerCase();

  if (value.includes("black")) return "#111827";
  if (value.includes("white")) return "#ffffff";
  if (value.includes("blue")) return "#2563eb";
  if (value.includes("green")) return "#16a34a";
  if (value.includes("yellow")) return "#fed41e";
  if (value.includes("orange")) return "#f98d21";
  if (value.includes("purple")) return "#9867f6";
  if (value.includes("pink")) return "#ec4899";
  if (value.includes("red")) return "#f71849";
  if (value.includes("gray") || value.includes("grey")) return "#6b7280";
  if (value.includes("brown")) return "#92400e";

  return "#f71849";
}

function getColorHex(color?: MarketplaceColorOption | null) {
  return (
    color?.hexCode ||
    color?.hex ||
    color?.colorCode ||
    color?.value ||
    guessColorHex(color?.name)
  );
}

function isLightHexColor(hex: string) {
  const normalized = hex.replace("#", "");
  const fullHex =
    normalized.length === 3
      ? normalized
        .split("")
        .map((char) => char + char)
        .join("")
      : normalized;

  if (fullHex.length !== 6) return false;

  const red = parseInt(fullHex.slice(0, 2), 16);
  const green = parseInt(fullHex.slice(2, 4), 16);
  const blue = parseInt(fullHex.slice(4, 6), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

  return luminance > 0.72;
}

function productColors(product: MarketplaceProduct) {
  if (product.colors?.length) return product.colors;

  const variants = product.variants || [];

  return Array.from(
    new Map(
      variants.map((variant: any) => {
        const name =
          typeof variant.color === "string"
            ? variant.color
            : variant.color?.name || variant.colorName || "Color";

        return [
          name,
          {
            name,
            hex: getColorHex(variant.color) || guessColorHex(name),
            image: resolveFileImage(variant.imageUrl, variant.imageId),
          },
        ] as const;
      }),
    ).values(),
  );
}

function splitTags(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getApiErrorMessage(error: any, fallback: string) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.filter(Boolean).join("\n") || fallback;
  }

  if (typeof responseMessage === "string" && responseMessage.trim()) {
    return responseMessage;
  }

  if (typeof error?.message === "string" && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

function uniqueByImageIdOrUrl(
  items: Array<{ imageUrl: string; imageId?: string }>,
) {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = item.imageId || item.imageUrl;

    if (!key || seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

export default function MyProductsTab({ locale, profile }: Props) {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [colors, setColors] = useState<MarketplaceColorOption[]>([]);
  const [sizes, setSizes] = useState<MarketplaceSizeOption[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(defaultForm);
  const [featuredImage, setFeaturedImage] = useState<ProductImageInput | null>(null);
  const [hasGallery, setHasGallery] = useState(false);
  const [galleryImages, setGalleryImages] = useState<ProductImageInput[]>([]);
  const [hasVariants, setHasVariants] = useState(false);
  const [variants, setVariants] = useState<VariantInput[]>([emptyVariant(1)]);
  const [pendingCrop, setPendingCrop] = useState<PendingCrop | null>(null);
  const [cropQueue, setCropQueue] = useState<PendingCrop[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [categorySearch, setCategorySearch] = useState("");

  const sellerName =
    profile?.stage_name ||
    profile?.official_name ||
    profile?.full_name ||
    "Murika Seller";

  const sellerAvatar = profile?.profile_image_id
    &&
    `${API_BASE_URL}/api/v1/files/stream/id/${profile?.profile_image_id}`;

  const profileProducts = useMemo(() => products, [products]);

  const syncProducts = async () => {
    setIsLoadingProducts(true);
    setErrorMessage("");

    try {
      const apiProducts = await getMyMarketplaceProducts();
      setProducts(Array.isArray(apiProducts) ? apiProducts : []);
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ||
        error?.message ||
        "Could not load your marketplace products.",
      );
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    syncProducts();

    const handleProductsUpdated = () => {
      syncProducts();
    };

    window.addEventListener("murika-products-updated", handleProductsUpdated);

    return () => {
      window.removeEventListener("murika-products-updated", handleProductsUpdated);
    };
  }, []);

  useEffect(() => {
    let active = true;

    getMarketplaceCategories()
      .then((nextCategories) => {
        if (!active) return;
        setCategories(Array.isArray(nextCategories) ? nextCategories : []);
      })
      .catch(() => {
        if (!active) return;
        setCategories([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([getMarketplaceColors(), getMarketplaceSizes()])
      .then(([colorsResponse, sizesResponse]) => {
        if (!active) return;

        const nextColors = Array.isArray((colorsResponse as any)?.data)
          ? (colorsResponse as any).data
          : Array.isArray(colorsResponse)
            ? colorsResponse
            : [];

        const nextSizes = Array.isArray((sizesResponse as any)?.data)
          ? (sizesResponse as any).data
          : Array.isArray(sizesResponse)
            ? sizesResponse
            : [];

        setColors(nextColors);
        setSizes(nextSizes);
      })
      .catch(() => {
        if (!active) return;

        setColors([]);
        setSizes([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      ...defaultForm
    });
    setFeaturedImage(null);
    setHasGallery(false);
    setGalleryImages([]);
    setHasVariants(false);
    setPendingCrop(null);
    setCropQueue([]);
    setVariants([emptyVariant(1)]);
    setCategorySearch("");
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  useEffect(() => {
    const handleOpenProductModal = () => {
      setEditingId(null);
      setForm({
        ...defaultForm
      });
      setFeaturedImage(null);
      setHasGallery(false);
      setGalleryImages([]);
      setHasVariants(false);
      setPendingCrop(null);
      setCropQueue([]);
      setVariants([emptyVariant(1)]);
      setCategorySearch("");
      setIsSaving(false);
      setIsModalOpen(true);
    };

    window.addEventListener("murika-open-product-modal", handleOpenProductModal);

    return () => {
      window.removeEventListener("murika-open-product-modal", handleOpenProductModal);
    };
  }, [sellerName]);

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setIsSaving(false);
  };

  const openEditModal = (product: MarketplaceProduct) => {
    setEditingId(product.id);

    const mappedCategoryIds = categoryIdsFromProduct(product, categories);
    const mappedVariants = (product.variants || []).map(
      (variant: any, index: number) => ({
        id: variant.id || `variant-${Date.now()}-${index}`,
        sizeId: variant.sizeId || variant.size?.id || "",
        colorId: variant.colorId || variant.color?.id || "",
        price: String(variant.price ?? product.price ?? ""),
        quantity: String(variant.variant_quantity ?? variant.quantity ?? 1),
        image: resolveFileImage(variant.imageUrl, variant.imageId),
        imageId: variant.imageId || "",
      }),
    );

    const fallbackImage = productImages(product)[0] || "";
    const fallbackVariant =
      mappedVariants.length > 0
        ? mappedVariants
        : [
          {
            ...emptyVariant(1),
            price: String(product.price || ""),
            quantity: String(productStock(product) || 1),
            image: fallbackImage,
            imageId: product.gallery?.[0]?.imageId || "",
          },
        ];

    setForm({
      title: product.title || "",
      categoryIds: mappedCategoryIds,
      description: product.description || "",
      price: String(product.price || ""),
      currency: (product as any).currency || "RWF",
      stock: String(productStock(product) || 1),
      material: (product as any).material || "",
      deliveryInfo: (product as any).deliveryInfo || "",
      dimension: (product as any).dimension || "",
      tagsInput: Array.isArray((product as any).tags)
        ? (product as any).tags.join(", ")
        : "",
    });

    setFeaturedImage(
      resolveFileImage((product as any).featuredImageUrl, (product as any).featuredImageId)
        ? {
          id: "featured-existing",
          image: resolveFileImage(
            (product as any).featuredImageUrl,
            (product as any).featuredImageId,
          ),
          imageId: (product as any).featuredImageId || "",
        }
        : fallbackImage
          ? {
            id: "featured-existing",
            image: fallbackImage,
            imageId: product.gallery?.[0]?.imageId || "",
          }
          : null,
    );
    setGalleryImages(
      (product.gallery || []).map((item, index) => ({
        id: `gallery-existing-${index}`,
        image: resolveFileImage(item.imageUrl, item.imageId),
        imageId: item.imageId || "",
      })),
    );
    setHasGallery(Boolean(product.gallery?.length));
    setHasVariants(mappedVariants.length > 0);
    setVariants(fallbackVariant);
    setCategorySearch("");
    setIsModalOpen(true);
  };

  const updateVariantItem = (
    variantId: string,
    updates: Partial<VariantInput>,
  ) => {
    setVariants((prev) =>
      prev.map((item) => (item.id === variantId ? { ...item, ...updates } : item)),
    );
  };

  const advanceCropQueue = useCallback(() => {
    setCropQueue((prev) => {
      const [next, ...rest] = prev;
      setPendingCrop(next || null);
      return rest;
    });
  }, []);

  const applyImageFileToTarget = useCallback(
    async (file: File, target: CropTarget) => {
      const dataUrl = await readFileAsDataUrl(file);

      if (target.kind === "featured") {
        setFeaturedImage({
          id: `featured-${Date.now()}`,
          image: dataUrl,
          imageId: undefined,
          file,
        });
        return;
      }

      if (target.kind === "gallery") {
        setHasGallery(true);
        setGalleryImages((prev) => {
          if (target.galleryId) {
            return prev.map((item) =>
              item.id === target.galleryId
                ? { ...item, image: dataUrl, imageId: undefined, file }
                : item,
            );
          }

          return [
            ...prev,
            {
              id: `gallery-${Date.now()}-${prev.length}`,
              image: dataUrl,
              imageId: undefined,
              file,
            },
          ];
        });
        return;
      }

      setVariants((prev) =>
        prev.map((item) =>
          item.id === target.variantId
            ? { ...item, image: dataUrl, imageId: undefined, file }
            : item,
        ),
      );
    },
    [],
  );

  const enqueueImageCrop = useCallback(
    async (file: File | undefined, target: CropTarget) => {
      if (!file) return;

      if (!PRODUCT_IMAGE_CROP_ENABLED) {
        await applyImageFileToTarget(file, target);
        return;
      }

      const imageSrc = await readFileAsDataUrl(file);
      const nextCrop = { file, imageSrc, target };

      setPendingCrop((current) => {
        if (current) {
          setCropQueue((prev) => [...prev, nextCrop]);
          return current;
        }

        return nextCrop;
      });
    },
    [applyImageFileToTarget],
  );

  const handleCropClose = useCallback(() => {
    advanceCropQueue();
  }, [advanceCropQueue]);

  const handleUseOriginalImage = useCallback(async () => {
    if (!pendingCrop) return;

    await applyImageFileToTarget(pendingCrop.file, pendingCrop.target);
    advanceCropQueue();
  }, [advanceCropQueue, applyImageFileToTarget, pendingCrop]);

  const handleCroppedImage = useCallback(
    async (file: File) => {
      if (!pendingCrop) return;

      await applyImageFileToTarget(file, pendingCrop.target);
      advanceCropQueue();
    },
    [advanceCropQueue, applyImageFileToTarget, pendingCrop],
  );

  const addVariantItem = () => {
    setVariants((prev) => [
      ...prev,
      {
        ...emptyVariant(prev.length + 1),
        price: form.price || "",
        quantity: "1",
      },
    ]);
  };

  const removeVariantItem = (variantId: string) => {
    setVariants((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== variantId) : prev,
    );
  };

  const handleVariantUpload = async (variantId: string, file?: File) => {
    await enqueueImageCrop(file, { kind: "variant", variantId });
  };

  const handleFeaturedImageUpload = async (file?: File) => {
    await enqueueImageCrop(file, { kind: "featured" });
  };

  const handleGalleryUpload = async (files?: FileList | null) => {
    if (!files?.length) return;

    setHasGallery(true);
    await Promise.all(
      Array.from(files).map((file) => enqueueImageCrop(file, { kind: "gallery" })),
    );
  };

  const removeGalleryImage = (imageId: string) => {
    setGalleryImages((prev) => prev.filter((item) => item.id !== imageId));
  };

  const toggleCategory = (categoryId: string) => {
    setForm((prev) => {
      const current = new Set(prev.categoryIds);

      if (current.has(categoryId)) {
        current.delete(categoryId);
      } else {
        current.add(categoryId);
      }

      return {
        ...prev,
        categoryIds: Array.from(current),
      };
    });
  };

  const selectVariantColor = (variantId: string, colorId: string) => {
    updateVariantItem(variantId, { colorId });
  };

  const selectVariantSize = (variantId: string, sizeId: string) => {
    updateVariantItem(variantId, { sizeId });
  };

  const uploadedVariantsForPayload = async () => {
    if (!hasVariants) return [];

    return Promise.all(
      variants
        .filter(
          (item) =>
            item.sizeId ||
            item.colorId ||
            item.price ||
            item.quantity ||
            item.image ||
            item.file,
        )
        .map(async (item) => {
          const uploadedImage = item.file
            ? await uploadProductImage(item.file)
            : item.image && item.imageId
              ? { imageUrl: item.image, imageId: item.imageId }
              : item.image
                ? { imageUrl: item.image, imageId: item.imageId || "" }
                : null;

          return {
            sizeId: item.sizeId || undefined,
            colorId: item.colorId || undefined,
            price: Number(item.price || form.price || 0),
            variant_quantity: Number(item.quantity || 0),
            imageUrl: uploadedImage?.imageUrl || undefined,
            imageId: uploadedImage?.imageId || undefined,
          };
        }),
    );
  };

  const uploadImageInputForPayload = async (item: ProductImageInput | null) => {
    if (!item) return null;

    if (item.file) {
      return uploadProductImage(item.file);
    }

    if (item.image && item.imageId) {
      return { imageUrl: item.image, imageId: item.imageId };
    }

    return item.image ? { imageUrl: item.image, imageId: item.imageId || "" } : null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim()) return;
    if (!form.price.trim()) return;
    if (!form.description.trim()) return;
    if (form.categoryIds.length === 0) {
      toast.error("Please select at least one product category.");
      return;
    }
    if (!featuredImage?.image) {
      toast.error("Featured image is required. Upload it in the preview panel.");
      return;
    }

    setIsSaving(true);

    try {
      const uploadedFeaturedImage = await uploadImageInputForPayload(featuredImage);
      const uploadedGalleryImages = await Promise.all(
        galleryImages.map((item) => uploadImageInputForPayload(item)),
      );
      const variantUploads = await uploadedVariantsForPayload();

      const validVariants = variantUploads.filter(
        (item) =>
          item.price > 0 &&
          item.variant_quantity > 0 &&
          (item.sizeId || item.colorId || item.imageUrl || item.imageId),
      );

      const galleryItems = uniqueByImageIdOrUrl(
        [
          ...(hasGallery ? uploadedGalleryImages : []),
          ...validVariants
            .filter((item) => item.imageUrl)
            .map((item) => ({
              imageUrl: String(item.imageUrl),
              imageId: item.imageId || "",
            })),
        ].filter(Boolean) as Array<{ imageUrl: string; imageId?: string }>,
      );

      const selectedCategories = categories.filter((item) =>
        form.categoryIds.includes(item.id),
      );

      const variantStock = validVariants.reduce(
        (sum, item) => sum + Number(item.variant_quantity || 0),
        0,
      );

      const tags = Array.from(
        new Set([
          ...splitTags(form.tagsInput),
          "Creator product",
          ...selectedCategories.map((item) => item.name).filter(Boolean),
        ]),
      );

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        quantity: variantStock > 0 ? variantStock : Number(form.stock || 1),
        price: Number(form.price || 0),
        featuredImageUrl: uploadedFeaturedImage?.imageUrl,
        featuredImageId: uploadedFeaturedImage?.imageId,
        gallery: galleryItems.length > 0 ? galleryItems : undefined,
        variants: hasVariants ? validVariants : undefined,
        tags,
        categoryIds: form.categoryIds,
        creativeProfileId: profile?.id,
        material:
          form.material.trim() ||
          selectedCategories.map((item) => item.name).join(", ") ||
          "Creative product",
        deliveryInfo:
          form.deliveryInfo.trim() ||
          "Seller will confirm delivery or pickup after checkout.",
        dimension: form.dimension.trim() || undefined,
        currency: form.currency,
      };

      if (editingId) {
        await updateMarketplaceProduct(editingId, {
          ...payload,
          isActive: true,
        });
      } else {
        await createMarketplaceProduct(payload);
      }

      await syncProducts();
      window.dispatchEvent(new Event("murika-products-updated"));

      closeModal();
      resetForm();
    } catch (error: any) {
      toast.error(
        getApiErrorMessage(
          error,
          "Could not save this product. Please try again.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      await deleteMarketplaceProduct(id);
      await syncProducts();
      window.dispatchEvent(new Event("murika-products-updated"));
    } catch (error: any) {
      toast.error(
        getApiErrorMessage(
          error,
          "Could not delete this product. Please try again.",
        ),
      );
    }
  };

  const previewImage = featuredImage?.image || "";
  const selectedPreviewCategory =
    categories.find((item) => form.categoryIds.includes(item.id))?.name ||
    "Category";

  const previewVariantStock = variants.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );

  const validVariantColors = variants
    .map((item) => colors.find((color) => color.id === item.colorId))
    .filter(Boolean) as MarketplaceColorOption[];

  const filteredCategories = categories.filter((item) => {
    if (!categorySearch.trim()) return true;

    return item.name.toLowerCase().includes(categorySearch.trim().toLowerCase());
  });

  const renderCategoryPills = () => (
    <div>
      <label className={labelClass}>Category</label>

      <div className="rounded-[1.75rem] border border-gray-200 bg-gray-50 p-3">
        <div className="mb-3 flex h-12 items-center gap-3 rounded-2xl bg-white px-4">
          <Search className="h-5 w-5 shrink-0 text-gray-400" />

          <input
            value={categorySearch}
            onChange={(event) => setCategorySearch(event.target.value)}
            placeholder="Search product categories"
            className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-gray-900 outline-none placeholder:text-gray-400"
          />
        </div>

        <div className="max-h-[180px] overflow-y-auto pr-1">
          <div className="flex flex-wrap gap-2">
            {filteredCategories.map((item) => {
              const selected = form.categoryIds.includes(item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleCategory(item.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${selected
                    ? "bg-[#f71849] text-white shadow-lg shadow-[#f71849]/20"
                    : "bg-white text-gray-700 hover:bg-[#fff1f5] hover:text-[#f71849]"
                    }`}
                >
                  {selected ? <Check className="h-4 w-4" /> : null}
                  {item.name}
                </button>
              );
            })}

            {filteredCategories.length === 0 ? (
              <p className="px-2 py-3 text-sm font-semibold text-gray-400">
                No category found.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {form.categoryIds.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {categories
            .filter((item) => form.categoryIds.includes(item.id))
            .map((item) => (
              <button
                key={`selected-${item.id}`}
                type="button"
                onClick={() => toggleCategory(item.id)}
                className="inline-flex items-center gap-2 rounded-full bg-[#f71849]/10 px-4 py-2 text-sm font-semibold text-[#f71849]"
              >
                {item.name}
                <X className="h-4 w-4" />
              </button>
            ))}
        </div>
      ) : null}
    </div>
  );

  return (
    <section className="space-y-6">
      {pendingCrop && typeof document !== "undefined" ? (
        <ProductImageCropModal
          pendingCrop={pendingCrop}
          onClose={handleCropClose}
          onUseOriginal={handleUseOriginalImage}
          onCrop={handleCroppedImage}
        />
      ) : null}

      <div className="flex flex-col gap-3 rounded-[2rem] border border-gray-100 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between md:p-5">
        <div>
          <h3 className="text-xl font-semibold uppercase tracking-tight text-gray-950">
            Products
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Add products, variants, prices and buyer options from here.
          </p>
        </div>

        <button
          type="button"
          data-add-product-button="true"
          onClick={openCreateModal}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742] md:w-auto"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {errorMessage ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          {errorMessage}
        </div>
      ) : null}

      {isLoadingProducts ? (
        <div className="flex min-h-[260px] items-center justify-center rounded-[2rem] border border-gray-100 bg-white shadow-sm">
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-[#f71849]">
            Loading products...
          </div>
        </div>
      ) : profileProducts.length === 0 ? (
        <div className="overflow-hidden rounded-[2rem] border border-dashed border-gray-200 bg-white shadow-sm">
          <div className="relative px-6 py-12 md:px-10 md:py-14">
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#f71849]/5 to-transparent" />

            <div className="relative mx-auto max-w-2xl text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f71849]/8">
                <Package className="h-10 w-10 text-[#f71849]" />
              </div>

              <h3 className="mt-5 text-3xl font-semibold uppercase tracking-tight text-gray-950">
                No products yet
              </h3>

              <p className="mx-auto mt-3 max-w-xl text-base font-medium leading-relaxed text-gray-500">
                Start your shop with your first product. Add variants with
                sizes, colors, prices, quantities and images so buyers can
                choose clearly.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {profileProducts.map((product) => (
            <article
              key={product.id}
              className="group overflow-hidden rounded-[2rem] border border-gray-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                <Image
                  src={productImages(product)[0] || "/images/art-image-1.png"}
                  alt={product.title}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  unoptimized
                />

                <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#f71849] backdrop-blur">
                  {categoryName(product, categories)}
                </div>

                <div className="absolute bottom-4 left-4 flex gap-1.5">
                  {productColors(product)
                    .slice(0, 4)
                    .map((color: any, index: number) => (
                      <span
                        key={`${product.id}-${color.hex || color.name}-${index}`}
                        className="h-5 w-5 rounded-full border-2 border-white shadow"
                        style={{ backgroundColor: color.hex }}
                        title={color.name}
                      />
                    ))}
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="line-clamp-1 text-lg font-semibold text-gray-950">
                      {product.title}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-sm font-medium leading-relaxed text-gray-500">
                      {product.description}
                    </p>
                  </div>

                  <p className="shrink-0 text-right text-base font-semibold text-gray-950">
                    {formatMoney(Number(product.price || 0), product.currency || "RWF")}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  <Link
                    href={`/${locale}/marketplace/${product.slug || product.id}`}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Link>

                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteProduct(product.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {isModalOpen && typeof document !== "undefined"
        ? createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 px-3 py-4 backdrop-blur-sm sm:px-5 sm:py-6">
            <div className="relative flex h-[calc(100dvh-2rem)] w-full max-w-[92rem] flex-col overflow-hidden rounded-[2rem] bg-[#f6f7fb] shadow-[0_28px_90px_rgba(15,23,42,0.28)] sm:h-[calc(100dvh-3rem)]">
              <div className="shrink-0 border-b border-gray-100 bg-white/95 px-5 py-5 shadow-sm backdrop-blur md:px-7">
                <div className="mx-auto flex w-full max-w-[84rem] items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-xl font-semibold uppercase text-gray-950 md:text-2xl">
                      {editingId ? "Edit product" : "Add new product"}
                    </h3>

                    <p className="mt-1 max-w-3xl text-sm font-medium text-gray-500">
                      Add the product information and create every buyer option as a variant.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200 hover:text-gray-900"
                    aria-label="Close product form"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-6 lg:px-8">
                  <div className="mx-auto grid w-full max-w-[84rem] gap-6 lg:grid-cols-[1.18fr_0.82fr]">
                    <div className="space-y-5">
                      <div className="rounded-[1.75rem] border border-gray-100 bg-white p-4 shadow-sm md:p-5">
                        <div className="mb-4">
                          <h4 className="text-base font-semibold text-gray-950">
                            Product details
                          </h4>
                          <p className="mt-1 text-sm font-medium text-gray-500">
                            Keep this clear. The product card will update in the
                            preview while you type.
                          </p>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="md:col-span-2">
                            <label className={labelClass}>Product title</label>
                            <input
                              required
                              value={form.title}
                              onChange={(event) =>
                                setForm({ ...form, title: event.target.value })
                              }
                              placeholder="Example: Handmade art frame"
                              className={inputClass}
                            />
                          </div>

                          <div className="md:col-span-2">
                            {renderCategoryPills()}
                          </div>

                          {/* Seller name removed from modal: use profile name instead */}

                          <div>
                            <label className={labelClass}>Currency</label>
                            <select
                              value={form.currency}
                              onChange={(event) =>
                                setForm({ ...form, currency: event.target.value })
                              }
                              className={inputClass}
                            >
                              {COMMON_CURRENCIES.map((currency) => (
                                <option key={currency.code} value={currency.code}>
                                  {currency.code} - {currency.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className={labelClass}>
                              Base price in {form.currency}
                            </label>
                            <input
                              required
                              type="number"
                              min="0"
                              value={form.price}
                              onChange={(event) =>
                                setForm({ ...form, price: event.target.value })
                              }
                              placeholder="Example: 25000"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className={labelClass}>Total stock fallback</label>
                            <input
                              type="number"
                              min="1"
                              value={form.stock}
                              onChange={(event) =>
                                setForm({ ...form, stock: event.target.value })
                              }
                              placeholder="Example: 10"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className={labelClass}>Material</label>
                            <input
                              value={form.material}
                              onChange={(event) =>
                                setForm({ ...form, material: event.target.value })
                              }
                              placeholder="Example: 100% cotton"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className={labelClass}>Dimensions</label>
                            <input
                              value={form.dimension}
                              onChange={(event) =>
                                setForm({ ...form, dimension: event.target.value })
                              }
                              placeholder="Example: 10x10x20cm"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className={labelClass}>Tags</label>
                            <input
                              value={form.tagsInput}
                              onChange={(event) =>
                                setForm({
                                  ...form,
                                  tagsInput: event.target.value,
                                })
                              }
                              placeholder="fashion, new, handmade"
                              className={inputClass}
                            />
                          </div>

                          <div className="md:col-span-2">
                            <label className={labelClass}>Delivery information</label>
                            <input
                              value={form.deliveryInfo}
                              onChange={(event) =>
                                setForm({
                                  ...form,
                                  deliveryInfo: event.target.value,
                                })
                              }
                              placeholder="Example: Delivery in 2-3 working days"
                              className={inputClass}
                            />
                          </div>

                          <div className="md:col-span-2">
                            <label className={labelClass}>Product description</label>
                            <textarea
                              required
                              value={form.description}
                              onChange={(event) =>
                                setForm({
                                  ...form,
                                  description: event.target.value,
                                })
                              }
                              placeholder="Describe the product, material, size, delivery notes and what makes it special."
                              className={textareaClass}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="rounded-[1.75rem] border border-gray-100 bg-white p-4 shadow-sm md:p-5">
                        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                          <div>
                            <h4 className="text-base font-semibold text-gray-950">
                              Gallery images
                            </h4>
                            <p className="mt-1 text-sm font-medium text-gray-500">
                              Add extra photos only when buyers need more views.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setHasGallery((current) => {
                              if (current) setGalleryImages([]);
                              return !current;
                            });
                          }}
                          className={`mb-4 flex w-full items-start gap-3 rounded-2xl border px-4 py-4 text-left transition ${hasGallery
                            ? "border-[#f71849] bg-[#fff4f7] text-[#f71849] shadow-sm"
                            : "border-gray-100 bg-gray-50 text-gray-600 hover:border-gray-200"
                            }`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${hasGallery
                              ? "border-[#f71849] bg-[#f71849] text-white"
                              : "border-gray-300 bg-white"
                              }`}
                          >
                            {hasGallery ? <Check className="h-3.5 w-3.5" /> : null}
                          </span>
                          <span>
                            <span className="block text-sm font-semibold">
                              This product has gallery photos
                            </span>
                            <span className="mt-1 block text-xs font-medium">
                              Show more angles, colors or close-up details.
                            </span>
                          </span>
                        </button>

                        {hasGallery ? (
                          <div className="rounded-[1.5rem] border border-gray-100 bg-gray-50 p-3">
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                              {galleryImages.map((item, index) => (
                                <div
                                  key={item.id}
                                  className="group relative aspect-square overflow-hidden rounded-2xl bg-white"
                                >
                                  <Image
                                    src={item.image}
                                    alt={`Gallery image ${index + 1}`}
                                    fill
                                    className="object-cover"
                                    sizes="150px"
                                    unoptimized
                                  />
                                  <div className="absolute inset-x-2 bottom-2 flex gap-2 opacity-0 transition group-hover:opacity-100">
                                    <button
                                      type="button"
                                      onClick={() => removeGalleryImage(item.id)}
                                      className="ml-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-gray-600 shadow-sm transition hover:text-red-500"
                                      aria-label="Remove gallery image"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              ))}

                              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white px-3 text-center transition hover:border-[#f71849]/50 hover:bg-[#fff6f8]">
                                <Upload className="h-7 w-7 text-gray-300" />
                                <span className="mt-2 text-xs font-semibold text-gray-500">
                                  Add gallery
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={(event) =>
                                    handleGalleryUpload(event.target.files)
                                  }
                                />
                              </label>
                            </div>
                          </div>
                        ) : null}
                      </div>

                      <div className="rounded-[1.75rem] border border-gray-100 bg-white p-4 shadow-sm md:p-5">
                        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h4 className="text-base font-semibold text-gray-950">
                              Product options
                            </h4>
                            <p className="mt-1 text-sm font-medium text-gray-500">
                              Turn this on only for size, color or stock choices.
                            </p>
                          </div>

                          {hasVariants ? (
                            <button
                              type="button"
                              onClick={addVariantItem}
                              className="inline-flex w-full items-center justify-center gap-1 rounded-full bg-[#f71849] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742] sm:w-auto"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add variant
                            </button>
                          ) : null}
                        </div>

                        <div className="mb-5 grid gap-3 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => setHasVariants(false)}
                            className={`flex items-start gap-3 rounded-2xl border px-4 py-4 text-left transition ${!hasVariants
                              ? "border-[#f71849] bg-[#fff4f7] text-[#f71849] shadow-sm"
                              : "border-gray-100 bg-gray-50 text-gray-600 hover:border-gray-200"
                              }`}
                          >
                            <span
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${!hasVariants
                                ? "border-[#f71849] bg-[#f71849] text-white"
                                : "border-gray-300 bg-white"
                                }`}
                            >
                              {!hasVariants ? <Check className="h-3.5 w-3.5" /> : null}
                            </span>
                            <span>
                              <span className="block text-sm font-semibold">
                                Simple product
                              </span>
                              <span className="mt-1 block text-xs font-medium">
                                One price and stock.
                              </span>
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setHasVariants(true)}
                            className={`flex items-start gap-3 rounded-2xl border px-4 py-4 text-left transition ${hasVariants
                              ? "border-[#f71849] bg-[#fff4f7] text-[#f71849] shadow-sm"
                              : "border-gray-100 bg-gray-50 text-gray-600 hover:border-gray-200"
                              }`}
                          >
                            <span
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${hasVariants
                                ? "border-[#f71849] bg-[#f71849] text-white"
                                : "border-gray-300 bg-white"
                                }`}
                            >
                              {hasVariants ? <Check className="h-3.5 w-3.5" /> : null}
                            </span>
                            <span>
                              <span className="block text-sm font-semibold">
                                Has variants
                              </span>
                              <span className="mt-1 block text-xs font-medium">
                                Size, color or option stock.
                              </span>
                            </span>
                          </button>
                        </div>

                        {hasVariants ? (
                          <div className="space-y-4">
                            {variants.map((item, index) => {
                              const selectedColor = colors.find(
                                (color) => color.id === item.colorId,
                              );
                              const selectedSize = sizes.find(
                                (size) => size.id === item.sizeId,
                              );

                              return (
                                <div
                                  key={item.id}
                                  className="rounded-[1.5rem] border border-gray-100 bg-gray-50/80 p-4 md:p-5"
                                >
                                  <div className="mb-5 flex items-start justify-between gap-3">
                                    <div>
                                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Variant {index + 1}
                                      </p>
                                      <p className="mt-1 text-sm font-semibold text-gray-900">
                                        {[selectedSize?.name, selectedColor?.name]
                                          .filter(Boolean)
                                          .join(" · ") || "Choose size and color"}
                                      </p>
                                    </div>

                                    {variants.length > 1 ? (
                                      <button
                                        type="button"
                                        onClick={() => removeVariantItem(item.id)}
                                        className="rounded-full p-2 text-gray-300 transition hover:bg-white hover:text-red-500"
                                        aria-label="Remove variant"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    ) : null}
                                  </div>

                                  <div className="grid gap-5 xl:grid-cols-[190px_minmax(0,1fr)]">
                                    <label className="relative flex cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-gray-200 bg-white transition hover:border-[#f71849]/50 hover:bg-[#fff6f8]">
                                      {item.image ? (
                                        <Image
                                          src={item.image}
                                          alt={`Variant ${index + 1}`}
                                          fill
                                          className="object-cover"
                                          sizes="210px"
                                          unoptimized
                                        />
                                      ) : (
                                        <div className="px-4 text-center">
                                          <ImagePlus className="mx-auto h-8 w-8 text-gray-300" />
                                          <p className="mt-2 text-xs font-semibold text-gray-500">
                                            Option image
                                          </p>
                                        </div>
                                      )}

                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(event) =>
                                          handleVariantUpload(
                                            item.id,
                                            event.target.files?.[0],
                                          )
                                        }
                                      />
                                    </label>

                                    <div className="space-y-4">
                                      <div>
                                        <div className="mb-3 flex items-center gap-2">
                                          <Ruler className="h-4 w-4 text-[#f71849]" />
                                          <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500">
                                            Size
                                          </label>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                          {sizes.map((size) => {
                                            const selected = item.sizeId === size.id;

                                            return (
                                              <button
                                                key={size.id}
                                                type="button"
                                                onClick={() =>
                                                  selectVariantSize(item.id, size.id)
                                                }
                                                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${selected
                                                  ? "bg-[#f71849] text-white shadow-lg shadow-[#f71849]/20"
                                                  : "bg-white text-gray-700 hover:bg-[#fff1f5] hover:text-[#f71849]"
                                                  }`}
                                              >
                                                <span
                                                  className={`flex h-4 w-4 items-center justify-center rounded-full border ${selected
                                                    ? "border-white bg-white text-[#f71849]"
                                                    : "border-gray-300 bg-gray-50 text-transparent"
                                                    }`}
                                                >
                                                  <Check className="h-3 w-3" />
                                                </span>
                                                {size.name}
                                              </button>
                                            );
                                          })}

                                          {sizes.length === 0 ? (
                                            <p className="text-sm font-semibold text-gray-400">
                                              No sizes available.
                                            </p>
                                          ) : null}
                                        </div>
                                      </div>

                                      <div>
                                        <div className="mb-3 flex items-center gap-2">
                                          <Palette className="h-4 w-4 text-[#f71849]" />
                                          <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500">
                                            Color
                                          </label>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                          {colors.map((color) => {
                                            const selected = item.colorId === color.id;
                                            const swatch = getColorHex(color);
                                            const isLight = isLightHexColor(swatch);

                                            return (
                                              <button
                                                key={color.id}
                                                type="button"
                                                onClick={() =>
                                                  selectVariantColor(item.id, color.id)
                                                }
                                                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold shadow-sm transition ${selected
                                                  ? "border-[#f71849] ring-4 ring-[#f71849]/15"
                                                  : "border-transparent hover:ring-4 hover:ring-gray-900/5"
                                                  }`}
                                                style={{
                                                  backgroundColor: color.name,
                                                  color: isLight ? "#111827" : "#ffffff",
                                                }}
                                              >
                                                <span
                                                  className={`flex h-4 w-4 items-center justify-center rounded-full border ${isLight
                                                    ? "border-gray-300 bg-white text-[#f71849]"
                                                    : "border-white/60 bg-white/20 text-white"
                                                    }`}
                                                >
                                                  {selected ? <Check className="h-3 w-3" /> : null}
                                                </span>
                                                {color.name}
                                              </button>
                                            );
                                          })}

                                          {colors.length === 0 ? (
                                            <p className="text-sm font-semibold text-gray-400">
                                              No colors available.
                                            </p>
                                          ) : null}
                                        </div>
                                      </div>

                                      <div className="grid gap-3 sm:grid-cols-2">
                                        <div>
                                          <label className={labelClass}>
                                            Variant price
                                          </label>
                                          <input
                                            type="number"
                                            min="0"
                                            value={item.price}
                                            onChange={(event) =>
                                              updateVariantItem(item.id, {
                                                price: event.target.value,
                                              })
                                            }
                                            placeholder={
                                              form.price || "Example: 15000"
                                            }
                                            className={inputClass}
                                          />
                                        </div>

                                        <div>
                                          <label className={labelClass}>
                                            Variant stock
                                          </label>
                                          <input
                                            type="number"
                                            min="0"
                                            value={item.quantity}
                                            onChange={(event) =>
                                              updateVariantItem(item.id, {
                                                quantity: event.target.value,
                                              })
                                            }
                                            placeholder="Example: 12"
                                            className={inputClass}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}

                            <button
                              type="button"
                              onClick={addVariantItem}
                              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#f71849]/35 bg-[#fff4f7] px-4 py-4 text-sm font-semibold text-[#f71849] transition hover:border-[#f71849] hover:bg-[#ffe8ef]"
                            >
                              <Plus className="h-4 w-4" />
                              Add another variant
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
                      <div className="rounded-[1.75rem] border border-gray-100 bg-white p-4 shadow-sm md:p-5">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <div>
                            <h4 className="text-base font-semibold text-gray-950">
                              Live preview
                            </h4>
                            <p className="mt-1 text-sm font-medium text-gray-500">
                              Upload the featured image here. This required image appears on the product card.
                            </p>
                          </div>

                          <div className="rounded-full bg-[#f71849]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#f71849]">
                            Required
                          </div>
                        </div>

                        <div className="overflow-hidden rounded-[1.5rem] border border-gray-100 bg-white">
                          <div className="relative aspect-[4/3] bg-gray-100">
                            {previewImage ? (
                              <Image
                                src={previewImage}
                                alt={form.title || "Product preview"}
                                fill
                                className="object-cover"
                                sizes="360px"
                                unoptimized
                              />
                            ) : (
                              <label className="flex h-full cursor-pointer flex-col items-center justify-center px-6 text-center transition hover:bg-gray-200/70">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 shadow-sm">
                                  <ImagePlus className="h-8 w-8 text-gray-300" />
                                </div>
                                <p className="mt-4 text-sm font-semibold text-gray-500">
                                  Upload featured image *
                                </p>
                                <p className="mt-1 max-w-[240px] text-xs font-medium leading-relaxed text-gray-400">
                                  This image appears first on the marketplace.
                                </p>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(event) =>
                                    handleFeaturedImageUpload(event.target.files?.[0])
                                  }
                                />
                              </label>
                            )}

                            <div className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#f71849] backdrop-blur">
                              {selectedPreviewCategory}
                            </div>
                            {previewImage ? (
                              <div className="absolute bottom-3 right-3 flex">
                                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#f71849] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742]">
                                  <Upload className="h-3.5 w-3.5" />
                                  Replace
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(event) =>
                                      handleFeaturedImageUpload(event.target.files?.[0])
                                    }
                                  />
                                </label>
                              </div>
                            ) : null}
                          </div>

                          <div className="p-4">
                            <h4 className="line-clamp-1 text-lg font-semibold text-gray-950">
                              {form.title || "Product title"}
                            </h4>

                            <p className="mt-1 line-clamp-2 text-sm font-medium leading-relaxed text-gray-500">
                              {form.description ||
                                "Product description will appear here."}
                            </p>

                            <div className="mt-4 flex items-center justify-between gap-3">
                              <p className="text-lg font-semibold text-gray-950">
                                {formatMoney(Number(form.price || 0), form.currency)}
                              </p>

                              <div className="flex gap-1.5">
                                {validVariantColors.length > 0 ? (
                                  validVariantColors.slice(0, 4).map((item) => (
                                    <span
                                      key={item.id}
                                      className="h-5 w-5 rounded-full border-2 border-white shadow"
                                      style={{ backgroundColor: getColorHex(item) }}
                                      title={item.name}
                                    />
                                  ))
                                ) : (
                                  <span className="text-xs font-semibold text-gray-400">
                                    No colors yet
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 flex items-center justify-between rounded-2xl bg-gray-50 p-3">
                              <div className="flex min-w-0 items-center gap-2">
                                <div className="relative h-9 w-9 overflow-hidden rounded-full bg-gray-200">

                                  <Image
                                    src={sellerAvatar}
                                    alt={sellerName}
                                    fill
                                    className="object-cover"
                                    sizes="36px"
                                    unoptimized
                                  />
                                </div>

                                <div className="min-w-0">
                                  <p className="line-clamp-1 text-sm font-semibold text-gray-800">
                                    {sellerName}
                                  </p>
                                </div>
                              </div>

                              <p className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-700">
                                {previewVariantStock || Number(form.stock || 1)} in stock
                              </p>
                            </div>

                            {hasVariants ? (
                              <div className="mt-4 rounded-2xl border border-gray-100 bg-gray-50 p-3">
                                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                                  <Boxes className="h-3.5 w-3.5 text-[#f71849]" />
                                  Buyer options
                                </p>

                                <div className="flex flex-wrap gap-2">
                                  {variants.map((variant, index) => {
                                    const size = sizes.find(
                                      (item) => item.id === variant.sizeId,
                                    );
                                    const color = colors.find(
                                      (item) => item.id === variant.colorId,
                                    );

                                    if (!size && !color) return null;

                                    return (
                                      <span
                                        key={`preview-option-${variant.id}`}
                                        className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-gray-700"
                                      >
                                        {color ? (
                                          <span
                                            className="h-3 w-3 rounded-full border border-gray-200"
                                            style={{
                                              backgroundColor: getColorHex(color),
                                            }}
                                          />
                                        ) : null}
                                        {size?.name || `Option ${index + 1}`}
                                        {color ? ` · ${color.name}` : ""}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </aside>
                  </div>
                </div>

                <div className="shrink-0 border-t border-gray-100 bg-white/95 px-5 py-4 backdrop-blur md:px-7">
                  <div className="mx-auto flex w-full max-w-[84rem] flex-col-reverse gap-3 md:flex-row md:justify-end">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="inline-flex items-center justify-center rounded-full border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f71849] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {isSaving
                        ? "Saving..."
                        : editingId
                          ? "Save changes"
                          : "Save product"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )
        : null}
    </section>
  );
}
