import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { adminApi, type ProductInput } from '../api/adminApi';
import { ErrorMessage, Loading } from '../../components/ui/Feedback';

const createEmptyProduct = (): ProductInput => ({
  name: '',
  price: 0,
  description: '',
  brand: '',
  variant: [{ color: '', size: '', stock: 0 }],
  imageIds: [],
});

export function AdminProductsPage() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['admin-products'],
    queryFn: adminApi.products,
  });
  const [form, setForm] = useState<ProductInput>(createEmptyProduct);
  const [files, setFiles] = useState<File[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  const save = useMutation({
    mutationFn: async () => {
      if (
        !form.variant.length ||
        form.variant.some((item) => !item.color || !item.size)
      ) {
        throw new Error('Add a color and size for every product variant.');
      }

      const uploads = files.length ? await adminApi.uploadImages(files) : [];
      const input = {
        ...form,
        imageIds: [
          ...(form.imageIds ?? []),
          ...uploads.map((upload) => upload.secure_url),
        ],
      };
      return editing
        ? adminApi.updateProduct(editing, input)
        : adminApi.createProduct(input);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['admin-products'] });
      setForm(createEmptyProduct());
      setFiles([]);
      setEditing(null);
      setFormError('');
    },
    onError: (error) => setFormError(error.message),
  });

  const remove = useMutation({
    mutationFn: adminApi.deleteProduct,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['admin-products'] });
      if (editing) {
        setEditing(null);
        setForm(createEmptyProduct());
      }
    },
    onError: (error) => setFormError(error.message),
  });

  function updateVariant(
    index: number,
    field: 'color' | 'size' | 'stock',
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      variant: current.variant.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: field === 'stock' ? Number(value) : value }
          : item,
      ),
    }));
  }

  if (query.isLoading) return <Loading label="Loading products…" />;
  if (query.isError) return <ErrorMessage message={query.error.message} />;

  return (
    <section className="mx-auto max-w-6xl p-6 md:p-10">
      <h1 className="text-4xl font-black">Products</h1>
      <form
        className="mt-8 grid gap-3 rounded-2xl bg-white p-6 shadow-sm sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setFormError('');
          save.mutate();
        }}
      >
        <input
          className="rounded-lg border p-3"
          placeholder="Product name"
          required
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
        <input
          className="rounded-lg border p-3"
          min="0"
          placeholder="Price"
          required
          type="number"
          value={form.price}
          onChange={(event) =>
            setForm({ ...form, price: Number(event.target.value) })
          }
        />
        <input
          className="rounded-lg border p-3"
          placeholder="Brand"
          required
          value={form.brand}
          onChange={(event) => setForm({ ...form, brand: event.target.value })}
        />
        <label className="rounded-lg border p-3 text-sm sm:col-span-2">
          Product images (up to 10 PNG, JPG, or GIF images; max 5 MB each)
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
                setFiles([]);
                setFormError('You can upload up to 10 images at once.');
                return;
              }
              if (invalidFile) {
                event.target.value = '';
                setFiles([]);
                setFormError('Choose PNG, JPG, or GIF images up to 5 MB each.');
                return;
              }
              setFormError('');
              setFiles(selected);
            }}
            type="file"
          />
        </label>
        {(form.imageIds?.length || files.length > 0) && (
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            {form.imageIds?.map((imageUrl) => (
              <img
                alt="Current product"
                className="h-20 w-20 rounded-lg border object-cover"
                key={imageUrl}
                src={imageUrl}
              />
            ))}
            {files.map((image) => (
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
          onChange={(event) =>
            setForm({ ...form, description: event.target.value })
          }
        />
        <div className="sm:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-bold">Variants</h2>
            <button
              className="rounded border px-3 py-1 text-sm"
              onClick={() =>
                setForm({
                  ...form,
                  variant: [...form.variant, { color: '', size: '', stock: 0 }],
                })
              }
              type="button"
            >
              Add variant
            </button>
          </div>
          <div className="space-y-2">
            {form.variant.map((item, index) => (
              <div className="flex flex-wrap gap-2" key={index}>
                <input
                  className="min-w-32 flex-1 rounded-lg border p-2"
                  placeholder="Color"
                  required
                  value={item.color}
                  onChange={(event) =>
                    updateVariant(index, 'color', event.target.value)
                  }
                />
                <input
                  className="min-w-32 flex-1 rounded-lg border p-2"
                  placeholder="Size"
                  required
                  value={item.size}
                  onChange={(event) =>
                    updateVariant(index, 'size', event.target.value)
                  }
                />
                <input
                  className="w-24 rounded-lg border p-2"
                  min="0"
                  placeholder="Stock"
                  required
                  type="number"
                  value={item.stock}
                  onChange={(event) =>
                    updateVariant(index, 'stock', event.target.value)
                  }
                />
                {form.variant.length > 1 && (
                  <button
                    className="rounded border px-3 text-red-700"
                    onClick={() =>
                      setForm({
                        ...form,
                        variant: form.variant.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      })
                    }
                    type="button"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        {formError && (
          <p className="text-sm text-red-700 sm:col-span-2">{formError}</p>
        )}
        <button
          className="rounded-lg bg-amber-500 px-4 py-3 font-bold text-black disabled:opacity-50"
          disabled={save.isPending}
          type="submit"
        >
          {save.isPending
            ? 'Saving…'
            : editing
              ? 'Update product'
              : 'Create product'}
        </button>
        {editing && (
          <button
            className="rounded-lg border px-4 py-3 font-bold"
            onClick={() => {
              setEditing(null);
              setForm(createEmptyProduct());
              setFiles([]);
              setFormError('');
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
            <div className="flex items-center gap-4">
              {product.imageIds?.[0] && (
                <img
                  alt=""
                  className="h-16 w-16 rounded-lg object-cover"
                  src={product.imageIds[0]}
                />
              )}
              <div>
                <h2 className="font-bold">{product.name}</h2>
                <p className="text-sm text-slate-500">
                  {product.brand} · ${Number(product.price).toFixed(2)}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                className="rounded border px-3 py-2 disabled:opacity-50"
                disabled={save.isPending || remove.isPending}
                onClick={() => {
                  setEditing(product.id);
                  setFiles([]);
                  setForm({
                    name: product.name,
                    price: Number(product.price),
                    description: product.description,
                    brand: product.brand,
                    variant: product.variant?.length
                      ? product.variant
                      : [{ color: '', size: '', stock: 0 }],
                    imageIds: product.imageIds ?? [],
                  });
                  setFormError('');
                }}
                type="button"
              >
                Edit
              </button>
              <button
                className="rounded bg-red-600 px-3 py-2 text-white disabled:opacity-50"
                disabled={save.isPending || remove.isPending}
                onClick={() => {
                  if (window.confirm(`Delete ${product.name}?`)) {
                    remove.mutate(product.id);
                  }
                }}
                type="button"
              >
                {remove.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
