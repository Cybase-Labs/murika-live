'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Edit3,
  Eye,
  ImagePlus,
  Package,
  PackagePlus,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

import {
  MARKETPLACE_CATEGORIES,
  MarketplaceProduct,
  formatMoney,
  getStoredProducts,
  saveStoredProducts,
  slugifyProductTitle,
} from '@/lib/marketplace-data';
type Props = {
  locale: string;
  profile?: any;
};

type GalleryInput = {
  id: string;
  image: string;
  color: string;
  colorName: string;
};

const emptyGallery = (): GalleryInput[] => [
  {
    id: 'gallery-1',
    image: '',
    color: '#f71849',
    colorName: 'Red',
  },
  {
    id: 'gallery-2',
    image: '',
    color: '#7c3aed',
    colorName: 'Purple',
  },
  {
    id: 'gallery-3',
    image: '',
    color: '#f5d34e',
    colorName: 'Yellow',
  },
];

const defaultForm = {
  title: '',
  category: 'Artwork',
  description: '',
  price: '',
  stock: '1',
  sellerName: '',
  coverImage: '',
};

const inputClass =
  'h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#f71849] focus:ring-4 focus:ring-[#f71849]/10';

const textareaClass =
  'min-h-32 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#f71849] focus:ring-4 focus:ring-[#f71849]/10';

const labelClass =
  'mb-2 block text-[11px] font-black uppercase tracking-[0.16em] text-gray-500';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function MyProductsTab({ locale, profile }: Props) {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(defaultForm);
  const [gallery, setGallery] = useState<GalleryInput[]>(emptyGallery());
  const [isSaving, setIsSaving] = useState(false);

  const sellerName =
    profile?.stage_name ||
    profile?.official_name ||
    profile?.full_name ||
    'Murika Seller';

  const sellerAvatar =
    profile?.profile_image_url ||
    profile?.profile_picture ||
    '/images/profile_background.png';

  const profileProducts = useMemo(() => {
    if (!profile?.id) return products;
    return products.filter((product) => !product.sellerId || product.sellerId === profile.id);
  }, [products, profile?.id]);

  const syncProducts = () => {
    setProducts(getStoredProducts());
  };

  useEffect(() => {
    syncProducts();

    window.addEventListener('murika-products-updated', syncProducts);

    return () => {
      window.removeEventListener('murika-products-updated', syncProducts);
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      ...defaultForm,
      sellerName,
    });
    setGallery(emptyGallery());
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };
  useEffect(() => {
    const handleOpenProductModal = () => {
      resetForm();
      setIsModalOpen(true);
    };

    window.addEventListener('murika-open-product-modal', handleOpenProductModal);

    return () => {
      window.removeEventListener('murika-open-product-modal', handleOpenProductModal);
    };
  }, [sellerName]);

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setIsSaving(false);
  };

  const openEditModal = (product: MarketplaceProduct) => {
    setEditingId(product.id);

    setForm({
      title: product.title,
      category: product.category,
      description: product.description,
      price: String(product.price),
      stock: String(product.stock),
      sellerName: product.sellerName || sellerName,
      coverImage: product.images?.[0] || '',
    });

    const mappedGallery =
      product.colors?.length > 0
        ? product.colors.map((color, index) => ({
          id: `gallery-${index + 1}`,
          image: color.image || product.images?.[index + 1] || product.images?.[index] || '',
          color: color.hex || '#f71849',
          colorName: color.name || `Color ${index + 1}`,
        }))
        : emptyGallery();

    setGallery(mappedGallery.length ? mappedGallery : emptyGallery());
    setIsModalOpen(true);
  };

  const handleCoverUpload = async (file?: File) => {
    if (!file) return;

    const dataUrl = await readFileAsDataUrl(file);

    setForm((prev) => ({
      ...prev,
      coverImage: dataUrl,
    }));
  };

  const handleGalleryUpload = async (galleryId: string, file?: File) => {
    if (!file) return;

    const dataUrl = await readFileAsDataUrl(file);

    setGallery((prev) =>
      prev.map((item) => (item.id === galleryId ? { ...item, image: dataUrl } : item))
    );
  };

  const updateGalleryItem = (galleryId: string, updates: Partial<GalleryInput>) => {
    setGallery((prev) =>
      prev.map((item) => (item.id === galleryId ? { ...item, ...updates } : item))
    );
  };

  const addGalleryItem = () => {
    setGallery((prev) => [
      ...prev,
      {
        id: `gallery-${Date.now()}`,
        image: '',
        color: '#111827',
        colorName: `Color ${prev.length + 1}`,
      },
    ]);
  };

  const removeGalleryItem = (galleryId: string) => {
    setGallery((prev) => prev.filter((item) => item.id !== galleryId));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim()) return;
    if (!form.price.trim()) return;
    if (!form.description.trim()) return;

    setIsSaving(true);

    const currentProducts = getStoredProducts();

    const galleryImages = gallery.map((item) => item.image).filter(Boolean);
    const fallbackCover = galleryImages[0] || '/images/art-image-1.png';
    const coverImage = form.coverImage || fallbackCover;
    const allImages = [coverImage, ...galleryImages.filter((item) => item !== coverImage)];

    const product: MarketplaceProduct = {
      id: editingId || `user-product-${Date.now()}`,
      sellerId: profile?.id,
      sellerName: form.sellerName || sellerName,
      sellerAvatar,
      title: form.title.trim(),
      slug: slugifyProductTitle(form.title),
      category: form.category,
      description: form.description.trim(),
      price: Number(form.price || 0),
      currency: 'RWF',
      rating: editingId
        ? currentProducts.find((item) => item.id === editingId)?.rating || 5
        : 5,
      reviews: editingId
        ? currentProducts.find((item) => item.id === editingId)?.reviews || 0
        : 0,
      stock: Number(form.stock || 1),
      badge: 'Creator',
      images: allImages,
      colors: gallery.map((item, index) => ({
        name: item.colorName || `Color ${index + 1}`,
        hex: item.color,
        image: item.image || coverImage,
      })),
      tags: ['Creator product', form.category],
      deliveryNote: 'Seller will confirm delivery or pickup after checkout.',
      createdAt:
        currentProducts.find((item) => item.id === editingId)?.createdAt ||
        new Date().toISOString(),
    };

    const nextProducts = editingId
      ? currentProducts.map((item) => (item.id === editingId ? product : item))
      : [product, ...currentProducts];

    saveStoredProducts(nextProducts);
    setProducts(nextProducts);
    window.dispatchEvent(new Event('murika-products-updated'));

    setIsSaving(false);
    closeModal();
    resetForm();
  };

  const deleteProduct = (id: string) => {
    const nextProducts = getStoredProducts().filter((product) => product.id !== id);

    saveStoredProducts(nextProducts);
    setProducts(nextProducts);
    window.dispatchEvent(new Event('murika-products-updated'));
  };

  const previewImage =
    form.coverImage ||
    gallery.find((item) => item.image)?.image ||
    '';

  const validGalleryColors = gallery.filter((item) => item.color);

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="overflow-hidden rounded-[2rem] border border-gray-100 bg-white shadow-sm">
        <div className="relative p-6 md:p-8">
          <div className="absolute right-0 top-0 h-full w-[240px] rounded-bl-[4rem] bg-[#f71849]/8" />
          <div className="absolute right-10 top-1/2 hidden h-28 w-28 -translate-y-1/2 rounded-full bg-[#f71849]/10 blur-2xl md:block" />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-3xl">
              <p className="text-sm font-black uppercase tracking-[0.24em] text-[#f71849]">
                Marketplace
              </p>

              <h2 className="mt-2 text-3xl font-black uppercase leading-tight text-gray-950">
                My Products
              </h2>

              <p className="mt-3 max-w-2xl text-base font-medium leading-relaxed text-gray-500">
                Create, edit, preview and manage products from your profile. New items appear
                instantly in your marketplace list.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              data-add-product-button="true"
              className="mt-8 gap-2 items-center rounded-full flex bg-primary px-4 py-2 text-sm font-black text-white transition hover:bg-black"
            >
              <Plus className="h-4 w-4" />
              <span className='truncate'>Add product</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {profileProducts.length === 0 ? (
        <div className="overflow-hidden rounded-[2rem] border border-dashed border-gray-200 bg-white shadow-sm">
          <div className="relative px-6 py-12 md:px-10 md:py-14">
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#f71849]/5 to-transparent" />

            <div className="relative mx-auto max-w-2xl text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f71849]/8">
                <Package className="h-10 w-10 text-[#f71849]" />
              </div>

              <h3 className="mt-5 text-3xl font-black uppercase tracking-tight text-gray-950">
                No products yet
              </h3>

              <p className="mx-auto mt-3 max-w-xl text-base font-medium leading-relaxed text-gray-500">
                Start your shop with your first product. Add a cover image, a short description,
                color options, stock and pricing to make it ready for the marketplace.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <span className="rounded-full bg-gray-100 px-4 py-2 text-xs font-black uppercase tracking-wide text-gray-600">
                  Cover image
                </span>
                <span className="rounded-full bg-gray-100 px-4 py-2 text-xs font-black uppercase tracking-wide text-gray-600">
                  Price & stock
                </span>
                <span className="rounded-full bg-gray-100 px-4 py-2 text-xs font-black uppercase tracking-wide text-gray-600">
                  Gallery colors
                </span>
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-gray-950 px-7 py-3.5 text-sm font-black text-white transition hover:bg-black"
              >
                <Plus className="h-4 w-4" />
                Add first product
              </button>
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
                  src={product.images?.[0] || '/images/art-image-1.png'}
                  alt={product.title}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />

                <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-black uppercase tracking-wide text-[#f71849] backdrop-blur">
                  {product.category}
                </div>

                <div className="absolute bottom-4 left-4 flex gap-1.5">
                  {product.colors?.slice(0, 4).map((color) => (
                    <span
                      key={`${product.id}-${color.hex}`}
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
                    <h3 className="line-clamp-1 text-lg font-black text-gray-950">
                      {product.title}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-sm font-medium leading-relaxed text-gray-500">
                      {product.description}
                    </p>
                  </div>

                  <p className="shrink-0 text-right text-base font-black text-gray-950">
                    {formatMoney(product.price, product.currency)}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-2xl bg-gray-50 px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative h-8 w-8 overflow-hidden rounded-full bg-gray-200">
                      <Image
                        src={product.sellerAvatar || sellerAvatar}
                        alt={product.sellerName || 'Seller'}
                        fill
                        className="object-cover"
                        sizes="32px"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-400">Seller</p>
                      <p className="line-clamp-1 text-sm font-black text-gray-800">
                        {product.sellerName}
                      </p>
                    </div>
                  </div>

                  <p className="rounded-full bg-white px-3 py-1 text-xs font-black text-gray-700">
                    {product.stock} in stock
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  <Link
                    href={`/${locale}/marketplace/${product.slug}`}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-gray-200 px-3 py-2 text-xs font-black text-gray-700 transition hover:bg-gray-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Link>

                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-gray-200 px-3 py-2 text-xs font-black text-gray-700 transition hover:bg-gray-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteProduct(product.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-red-100 px-3 py-2 text-xs font-black text-red-600 transition hover:bg-red-50"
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 px-4 py-5">
          <div className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] bg-[#fcfcfd] shadow-2xl">
            {/* Modal header */}
            <div className="sticky top-0 z-20 border-b border-gray-100 bg-white/95 backdrop-blur px-5 py-4 md:px-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-[#f71849]">
                    Marketplace
                  </p>

                  <h3 className="mt-1 text-2xl font-black uppercase text-gray-950">
                    {editingId ? 'Edit product' : 'Add new product'}
                  </h3>

                  <p className="mt-1 text-sm font-medium text-gray-500">
                    Fill in the details and preview your product before saving.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200 hover:text-gray-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
              <div className="grid gap-6 p-5 md:grid-cols-[1.08fr_0.92fr] md:p-6">
                {/* Left side */}
                <div className="space-y-5">
                  <div className="rounded-[1.75rem] border border-gray-100 bg-white p-4 shadow-sm md:p-5">
                    <div className="mb-4">
                      <h4 className="text-base font-black text-gray-950">Product details</h4>
                      <p className="mt-1 text-sm font-medium text-gray-500">
                        Add the information buyers need first.
                      </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <label className={labelClass}>Product title</label>
                        <input
                          required
                          value={form.title}
                          onChange={(event) => setForm({ ...form, title: event.target.value })}
                          placeholder="Example: Handmade art frame"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Category</label>
                        <select
                          value={form.category}
                          onChange={(event) => setForm({ ...form, category: event.target.value })}
                          className={inputClass}
                        >
                          {MARKETPLACE_CATEGORIES.filter((item) => item !== 'All').map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>Seller name</label>
                        <input
                          value={form.sellerName}
                          onChange={(event) =>
                            setForm({ ...form, sellerName: event.target.value })
                          }
                          placeholder="Seller name"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Price in RWF</label>
                        <input
                          required
                          type="number"
                          min="0"
                          value={form.price}
                          onChange={(event) => setForm({ ...form, price: event.target.value })}
                          placeholder="Example: 25000"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Stock</label>
                        <input
                          required
                          type="number"
                          min="1"
                          value={form.stock}
                          onChange={(event) => setForm({ ...form, stock: event.target.value })}
                          placeholder="Example: 10"
                          className={inputClass}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className={labelClass}>Product description</label>
                        <textarea
                          required
                          value={form.description}
                          onChange={(event) =>
                            setForm({ ...form, description: event.target.value })
                          }
                          placeholder="Describe the product, material, size, delivery notes and what makes it special."
                          className={textareaClass}
                        />
                        <p className="mt-2 text-xs font-medium text-gray-400">
                          Keep it short, clear and useful for buyers.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[1.75rem] border border-gray-100 bg-white p-4 shadow-sm md:p-5">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-base font-black text-gray-950">Gallery and colors</h4>
                        <p className="mt-1 text-sm font-medium text-gray-500">
                          Upload additional images and connect them to product colors.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={addGalleryItem}
                        className="inline-flex items-center gap-1 rounded-full bg-[#f71849]/10 px-3 py-2 text-xs font-black text-[#f71849] transition hover:bg-[#f71849]/15"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      {gallery.map((item, index) => (
                        <div
                          key={item.id}
                          className="rounded-[1.25rem] border border-gray-100 bg-gray-50 p-3"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <p className="text-xs font-black uppercase tracking-wide text-gray-400">
                              Gallery {index + 1}
                            </p>

                            {gallery.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeGalleryItem(item.id)}
                                className="rounded-full p-1 text-gray-300 transition hover:bg-white hover:text-red-500"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          <label className="relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-gray-200 bg-white transition hover:bg-gray-50">
                            {item.image ? (
                              <Image
                                src={item.image}
                                alt={item.colorName || `Gallery ${index + 1}`}
                                fill
                                className="object-cover"
                                sizes="240px"
                              />
                            ) : (
                              <div className="text-center">
                                <ImagePlus className="mx-auto h-8 w-8 text-gray-300" />
                                <p className="mt-2 text-xs font-black text-gray-400">
                                  Upload image
                                </p>
                              </div>
                            )}

                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(event) =>
                                handleGalleryUpload(item.id, event.target.files?.[0])
                              }
                            />
                          </label>

                          <div className="mt-3 grid grid-cols-[1fr_56px] gap-2">
                            <input
                              value={item.colorName}
                              onChange={(event) =>
                                updateGalleryItem(item.id, {
                                  colorName: event.target.value,
                                })
                              }
                              placeholder="Color name"
                              className="h-11 w-32 rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold outline-none focus:border-[#f71849]"
                            />

                            <input
                              type="color"
                              value={item.color}
                              onChange={(event) =>
                                updateGalleryItem(item.id, {
                                  color: event.target.value,
                                })
                              }
                              className="h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white p-1"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right side */}
                <aside className="space-y-5 md:sticky md:top-0 md:self-start">
                  <div className="rounded-[1.75rem] border border-gray-100 bg-white p-4 shadow-sm md:p-5">
                    <div className="mb-4">
                      <h4 className="text-base font-black text-gray-950">Cover image</h4>
                      <p className="mt-1 text-sm font-medium text-gray-500">
                        This is the first image people will see.
                      </p>
                    </div>

                    <label className="relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-[1.25rem] border border-dashed border-gray-200 bg-gray-50 transition hover:bg-gray-100">
                      {form.coverImage ? (
                        <Image
                          src={form.coverImage}
                          alt="Cover image"
                          fill
                          className="object-cover"
                          sizes="360px"
                        />
                      ) : (
                        <div className="px-6 text-center">
                          <Upload className="mx-auto h-9 w-9 text-gray-300" />
                          <p className="mt-2 text-sm font-black text-gray-500">
                            Upload cover image
                          </p>
                          <p className="mt-1 text-xs font-medium text-gray-400">
                            Recommended: clear main product photo.
                          </p>
                        </div>
                      )}

                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => handleCoverUpload(event.target.files?.[0])}
                      />
                    </label>
                  </div>

                  <div className="rounded-[1.75rem] border border-gray-100 bg-white p-4 shadow-sm md:p-5">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-base font-black text-gray-950">Live preview</h4>
                        <p className="mt-1 text-sm font-medium text-gray-500">
                          See how your marketplace card will look.
                        </p>
                      </div>

                      <div className="rounded-full bg-[#f71849]/10 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-[#f71849]">
                        Preview
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-[1.5rem] border border-gray-100 bg-white">
                      <div className="relative aspect-[4/3] bg-gray-100">
                        {previewImage ? (
                          <Image
                            src={previewImage}
                            alt={form.title || 'Product preview'}
                            fill
                            className="object-cover"
                            sizes="360px"
                          />
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 shadow-sm">
                              <ImagePlus className="h-8 w-8 text-gray-300" />
                            </div>
                            <p className="mt-4 text-sm font-black text-gray-500">
                              No preview image yet
                            </p>
                            <p className="mt-1 max-w-[240px] text-xs font-medium leading-relaxed text-gray-400">
                              Upload a cover image or add gallery images to see the product preview.
                            </p>
                          </div>
                        )}

                        <div className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-black uppercase tracking-wide text-[#f71849] backdrop-blur">
                          {form.category}
                        </div>
                      </div>

                      <div className="p-4">
                        <h4 className="line-clamp-1 text-lg font-black text-gray-950">
                          {form.title || 'Product title'}
                        </h4>

                        <p className="mt-1 line-clamp-2 text-sm font-medium leading-relaxed text-gray-500">
                          {form.description || 'Product description will appear here.'}
                        </p>

                        <div className="mt-4 flex items-center justify-between gap-3">
                          <p className="text-lg font-black text-gray-950">
                            {formatMoney(Number(form.price || 0), 'RWF')}
                          </p>

                          <div className="flex gap-1.5">
                            {validGalleryColors.length > 0 ? (
                              validGalleryColors.slice(0, 4).map((item) => (
                                <span
                                  key={item.id}
                                  className="h-5 w-5 rounded-full border-2 border-white shadow"
                                  style={{ backgroundColor: item.color }}
                                  title={item.colorName}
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
                                alt={form.sellerName || sellerName}
                                fill
                                className="object-cover"
                                sizes="36px"
                              />
                            </div>

                            <div className="min-w-0">
                              <p className="text-xs font-bold text-gray-400">Seller</p>
                              <p className="line-clamp-1 text-sm font-black text-gray-800">
                                {form.sellerName || sellerName}
                              </p>
                            </div>
                          </div>

                          <p className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-black text-gray-700">
                            {Number(form.stock || 1)} in stock
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </aside>
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 z-20 flex flex-col-reverse gap-3 border-t border-gray-100 bg-white/95 px-5 py-4 backdrop-blur md:flex-row md:justify-end md:px-6">
                <button
                  type="button"
                  onClick={closeModal}
                  className="inline-flex items-center justify-center rounded-full border border-gray-200 px-6 py-3 text-sm font-black text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f71849] px-6 py-3 text-sm font-black text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Saving...' : editingId ? 'Save changes' : 'Save product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}