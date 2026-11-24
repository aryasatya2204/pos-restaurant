import { useState, useEffect, useMemo, useCallback } from 'react'
import { tenantService } from '@/services/tenantService'
import { formatRupiah } from '@/utils/currency'
import { ProductFormModal } from '@/components/tenant/ProductFormModal'
import { Plus, Search, Edit2, Trash2 } from 'lucide-react'
import { TableSkeletonRows } from '@/components/common/Skeleton'

export const TenantProductsPage = () => {
  const [products, setProducts] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  const refreshProducts = useCallback(async () => {
    const list = await tenantService.getProducts()
    setProducts(Array.isArray(list) ? list : [])
  }, [])

  useEffect(() => {
    let isMounted = true
    tenantService
      .getProducts()
      .then((list) => {
        if (isMounted) setProducts(Array.isArray(list) ? list : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products
    return products.filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [products, searchQuery])

  const handleSaveProduct = async (payload) => {
    setSubmitting(true)
    try {
      if (editingProduct) {
        await tenantService.updateProduct(editingProduct.id, payload)
      } else {
        await tenantService.createProduct(payload)
      }
      setModalOpen(false)
      setEditingProduct(null)
      await refreshProducts()
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleActive = async (product) => {
    await tenantService.updateProduct(product.id, {
      name: product.name,
      price: product.price,
      hpp: product.hpp,
      is_active: !product.is_active,
    })
    await refreshProducts()
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus menu ini dari daftar produk Anda?')) return
    await tenantService.deleteProduct(id)
    await refreshProducts()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Kelola Menu Produk</h2>
          <p className="text-xs text-slate-500">
            Atur harga jual dan ketersediaan menu yang tampil pada layar Kasir.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama menu..."
              className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null)
              setModalOpen(true)
            }}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Menu</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3.5 font-bold">Nama Menu</th>
                <th className="px-5 py-3.5 font-bold text-right">Harga Jual</th>
                <th className="px-5 py-3.5 font-bold text-right">Modal (HPP)</th>
                <th className="px-5 py-3.5 font-bold text-center">Status Kasir</th>
                <th className="px-5 py-3.5 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeletonRows rows={6} cols={5} />
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-400">
                    Belum ada data menu produk.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-bold text-slate-800">{product.name}</td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-emerald-700">
                      {formatRupiah(product.price)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-slate-500">
                      {formatRupiah(product.hpp)}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(product)}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                          product.is_active
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {product.is_active ? 'Aktif' : 'Habis / Nonaktif'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product)
                            setModalOpen(true)
                          }}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Edit Menu"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product.id)}
                          className="rounded-lg border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                          title="Hapus Menu"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ProductFormModal
        key={editingProduct ? editingProduct.id : 'new'}
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingProduct(null)
        }}
        onSubmit={handleSaveProduct}
        initialData={editingProduct}
        submitting={submitting}
      />
    </div>
  )
}