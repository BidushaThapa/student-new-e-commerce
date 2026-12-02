import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { adminApi, type ProductInput } from '../api/adminApi';
import { ErrorMessage, Loading } from '../../components/ui/Feedback';

const empty: ProductInput = {
  name: '',
  price: 0,
  description: '',
  brand: '',
  variant: [{ color: '', size: '', stock: 0 }],
  imageIds: [],
};
export function AdminProductsPage() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['admin-products'],
    queryFn: adminApi.products,
  });
  const [form, setForm] = useState(empty);
  const [images, setImages] = useState<File[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');
  const save = useMutation({
    mutationFn: async () => {
      const uploaded = images.length ? await adminApi.uploadImages(images) : [];
      const product = {
        ...form,
        imageIds: [
          ...(form.imageIds ?? []),
          ...uploaded.map((image) => image.secure_url),
        ],
      };
      return editing
        ? adminApi.updateProduct(editing, product)
        : adminApi.createProduct(product);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['admin-products'] });
      setForm(empty);
      setImages([]);
      setEditing(null);
      setSaveError('');
    },
    onError: (error) => setSaveError(error.message),
  });
  const remove = useMutation({
    mutationFn: adminApi.deleteProduct,
    onSuccess: () =>
      void client.invalidateQueries({ queryKey: ['admin-products'] }),
  });
  if (query.isLoading) return <Loading label="Loading products…" />;
  if (query.isError) return <ErrorMessage message={query.error.message} />;
  return (
    <section className="mx-auto max-w-6xl p-6 md:p-10">
      <h1 className="text-4xl font-black">Products</h1>
      <form
        className="mt-8 grid gap-3 rounded-2xl bg-white p-6 shadow-sm sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSaveError('');
          void save.mutate();
        }}
      >
        <input
          className="rounded-lg border p-3"
          placeholder="Name"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          className="rounded-lg border p-3"
          min="0"
          placeholder="Price"
          required
          type="number"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
        />
        <input
          className="rounded-lg border p-3"
          placeholder="Brand"
          required
          value={form.brand}
          onChange={(e) => setForm({ ...form, brand: e.target.value })}
        />
        <label className="rounded-lg border p-3 text-sm sm:col-span-2">
          Product images (PNG, JPG, or GIF; max 5 MB each)
          <input
            accept="image/png,image/jpeg,image/gif"
            className="mt-2 block w-full"
            multiple
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              const invalidFile = selected.find(
                (file) =>
                  file.size > 5 * 1024 * 1024 ||
                  !['image/png', 'image/jpeg', 'image/gif'].includes(file.type),
              );
              if (selected.length > 10) {
                event.target.value = '';
                setImages([]);
                setSaveError('You can upload up to 10 images at once.');
                return;
              }
              if (invalidFile) {
                event.target.value = '';
                setImages([]);
                setSaveError('Choose PNG, JPG, or GIF images up to 5 MB each.');
                return;
              }
              setSaveError('');
              setImages(selected);
            }}
            type="file"
          />
        </label>
        {(form.imageIds?.length || images.length > 0) && (
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            {form.imageIds?.map((imageUrl) => (
              <img
                alt="Current product"
                className="h-20 w-20 rounded-lg border object-cover"
                key={imageUrl}
                src={imageUrl}
              />
            ))}
            {images.map((image) => (
              <span
                className="rounded-lg border bg-slate-50 px-3 py-2 text-sm text-slate-700"
                key={`${image.name}-${image.lastModified}`}
              >
                {image.name}
              </span>
            ))}
          </div>
        )}
        <textarea
          className="rounded-lg border p-3 sm:col-span-2"
          placeholder="Description"
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <button
          className="rounded-lg bg-rose-700 px-4 py-3 font-bold text-white"
          type="submit"
        >
          {editing ? 'Update product' : 'Create product'}
        </button>
        {saveError && (
          <p className="text-sm text-red-700 sm:col-span-2">{saveError}</p>
        )}
        {editing && (
          <button
            className="rounded-lg border px-4 py-3 font-bold"
            onClick={() => {
              setEditing(null);
              setForm(empty);
              setImages([]);
              setSaveError('');
            }}
            type="button"
          >
            Cancel
          </button>
        )}
      </form>
      <div className="mt-8 space-y-3">
        {query.data?.map((product) => (
          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-5 shadow-sm"
            key={product.id}
          >
            <div>
              {product.imageIds?.[0] && (
                <img
                  alt=""
                  className="mb-2 h-16 w-16 rounded-lg object-cover"
                  src={product.imageIds[0]}
                />
              )}
              <h2 className="font-bold">{product.name}</h2>
              <p className="text-sm text-slate-500">
                {product.brand} · ${Number(product.price).toFixed(2)}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                className="rounded border px-3 py-2"
                onClick={() => {
                  setEditing(product.id);
                  setImages([]);
                  setSaveError('');
                  setForm({
                    name: product.name,
                    price: Number(product.price),
                    description: product.description,
                    brand: product.brand,
                    variant: product.variant ?? [],
                    imageIds: product.imageIds ?? [],
                  });
                }}
                type="button"
              >
                Edit
              </button>
              <button
                className="rounded bg-red-600 px-3 py-2 text-white"
                onClick={() => void remove.mutate(product.id)}
                type="button"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
