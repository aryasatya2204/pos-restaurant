import { useState, useEffect, useMemo, useCallback } from "react";
import { cashierService } from "@/services/cashierService";
import { formatRupiah } from "@/utils/currency";
import { HeldOrdersSidebar } from "@/components/cashier/HeldOrdersSidebar";
import { PreBillModal } from "@/components/cashier/PreBillModal";
import { PaymentModal } from "@/components/cashier/PaymentModal";
import { OfficialReceiptModal } from "@/components/cashier/OfficialReceiptModal";
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  PauseCircle,
  Eye,
  Utensils,
  Package,
} from "lucide-react";

export const CashierPOSPage = () => {
  const [products, setProducts] = useState([]);
  const [unpaidOrders, setUnpaidOrders] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // State Filter & Pencarian Menu
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTenant, setSelectedTenant] = useState("ALL");

  // State Pesanan Aktif
  const [activeTransaction, setActiveTransaction] = useState(null); // null = Pesanan Baru, object = Edit Meja UNPAID
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [newItems, setNewItems] = useState([]); // Item baru yang belum masuk database

  // State Modals & Feedback
  const [isPreBillOpen, setIsPreBillOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState({ type: "", text: "" });

  const showFeedback = useCallback((type, text) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg({ type: "", text: "" }), 4000);
  }, []);

  const fetchInitialData = useCallback(
    async (withLoader = true) => {
      if (withLoader) setLoadingData(true);
      try {
        const [prodList, unpaidList] = await Promise.all([
          cashierService.getProducts(),
          cashierService.getUnpaidTransactions(),
        ]);
        setProducts(Array.isArray(prodList) ? prodList : []);
        setUnpaidOrders(Array.isArray(unpaidList) ? unpaidList : []);
      } catch {
        showFeedback(
          "error",
          "Gagal memuat katalog menu atau data meja aktif.",
        );
      } finally {
        setLoadingData(false);
      }
    },
    [showFeedback],
  );

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      cashierService.getProducts(),
      cashierService.getUnpaidTransactions(),
    ])
      .then(([prodList, unpaidList]) => {
        if (!isMounted) return;
        setProducts(Array.isArray(prodList) ? prodList : []);
        setUnpaidOrders(Array.isArray(unpaidList) ? unpaidList : []);
      })
      .catch(() => {
        if (isMounted) {
          showFeedback(
            "error",
            "Gagal memuat katalog menu atau data meja aktif.",
          );
        }
      })
      .finally(() => {
        if (isMounted) setLoadingData(false);
      });

    return () => {
      isMounted = false;
    };
  }, [showFeedback]);

  // Daftar Tenant Unik untuk Filter
  const tenantOptions = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      const tName = p.tenant?.name || p.tenant_name;
      if (p.tenant_id && tName) map.set(p.tenant_id, tName);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [products]);

  // Filter Menu Real-Time
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch = p.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchTenant =
        selectedTenant === "ALL" ||
        String(p.tenant_id) === String(selectedTenant);
      return matchSearch && matchTenant && p.is_active !== false;
    });
  }, [products, searchQuery, selectedTenant]);

  // Gabungan item lama (jika membuka meja UNPAID) + item baru
  const combinedBillItems = useMemo(() => {
    const saved = (activeTransaction?.details || []).map((d) => ({
      product_id: d.product_id,
      name: d.product_name,
      price: Number(d.unit_price),
      quantity: d.quantity,
      order_type: d.order_type || "DINE_IN",
      isSaved: true,
    }));

    const unsaved = newItems.map((item) => ({
      ...item,
      isSaved: false,
    }));

    return [...saved, ...unsaved];
  }, [activeTransaction, newItems]);

  const totalBillAmount = useMemo(() => {
    return combinedBillItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
  }, [combinedBillItems]);

  // Reset Form ke Pesanan Baru
  const handleResetToNewOrder = () => {
    setActiveTransaction(null);
    setTableNumber("");
    setCustomerName("");
    setNewItems([]);
  };

  // Pilih Meja dari Sidebar Pesanan Tertahan
  const handleSelectHeldOrder = (order) => {
    setActiveTransaction(order);
    setTableNumber(order.table_number || "");
    setCustomerName(order.customer_name || "");
    setNewItems([]);
  };

  // Tambah Produk ke Keranjang (Default DINE_IN)
  const handleAddProduct = (product) => {
    setNewItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.product_id === product.id && i.order_type === "DINE_IN",
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx].quantity += 1;
        return updated;
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          tenant_name: product.tenant?.name || product.tenant_name || "",
          price: Number(product.price),
          quantity: 1,
          order_type: "DINE_IN",
        },
      ];
    });
  };

  const handleUpdateQty = (index, delta) => {
    setNewItems((prev) => {
      const updated = [...prev];
      const nextQty = updated[index].quantity + delta;
      if (nextQty <= 0) {
        updated.splice(index, 1);
      } else {
        updated[index].quantity = nextQty;
      }
      return updated;
    });
  };

  // Toggle Tipe Pesanan per Item (DINE_IN <-> TAKEAWAY) dalam 1 struk
  const handleToggleItemOrderType = (index) => {
    setNewItems((prev) => {
      const updated = [...prev];
      updated[index].order_type =
        updated[index].order_type === "DINE_IN" ? "TAKEAWAY" : "DINE_IN";
      return updated;
    });
  };

  // Simpan Pesanan ke Meja (UNPAID)
  const handleHoldOrder = async () => {
    if (!tableNumber.trim()) {
      showFeedback("error", "Nomor meja wajib diisi sebelum menahan pesanan.");
      return;
    }
    if (!activeTransaction) {
        const normalizedTable = tableNumber.trim().toLowerCase()
        const isTableOccupied = unpaidOrders.some(
          (ord) => String(ord.table_number || '').trim().toLowerCase() === normalizedTable
        )
        if (isTableOccupied) {
          showFeedback(
            'error',
            `Meja ${tableNumber.trim()} masih memiliki pesanan aktif. Pilih meja lain atau buka tagihan meja tersebut di sidebar kiri.`
          )
          setSubmitting(false)
          return
        }
      }
    if (newItems.length === 0) {
      showFeedback("error", "Tambahkan minimal 1 menu baru untuk disimpan.");
      return;
    }

    setSubmitting(true);
    try {
      const itemPayload = newItems.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
        order_type: i.order_type,
      }));

      if (activeTransaction) {
        await cashierService.appendItemsToTransaction(
          activeTransaction.id,
          itemPayload,
        );
        showFeedback(
          "success",
          `Pesanan tambahan Meja ${tableNumber} berhasil disimpan!`,
        );
      } else {
        await cashierService.createTransaction({
          table_number: tableNumber.trim(),
          customer_name: customerName.trim() || null,
          payment_status: "UNPAID",
          items: itemPayload,
        });
        showFeedback(
          "success",
          `Pesanan Meja ${tableNumber} ditahan & dikirim ke dapur tenant.`,
        );
      }

      handleResetToNewOrder();
      await fetchInitialData();
    } catch (err) {
      showFeedback(
        "error",
        err.response?.data?.message || "Gagal menahan pesanan meja.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Eksekusi Pelunasan Akhir
  const handleConfirmPayment = async (paymentPayload) => {
    setSubmitting(true);
    try {
      let finalTransaction;

      if (activeTransaction) {
        // Jika ada item baru yang ditambahkan sesaat sebelum bayar, simpan dulu
        if (newItems.length > 0) {
          const itemPayload = newItems.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
            order_type: i.order_type,
          }));
          await cashierService.appendItemsToTransaction(
            activeTransaction.id,
            itemPayload,
          );
        }
        finalTransaction = await cashierService.payUnpaidTransaction(
          activeTransaction.id,
          paymentPayload,
        );
      } else {
        // Transaksi baru langsung lunas (PAID)
        finalTransaction = await cashierService.createTransaction({
          table_number: tableNumber.trim() || null,
          customer_name: customerName.trim() || null,
          payment_status: "PAID",
          items: newItems.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
            order_type: i.order_type,
          })),
          payment: paymentPayload,
        });
      }

      setIsPaymentOpen(false);
      setCompletedReceipt(finalTransaction);
      handleResetToNewOrder();
      await fetchInitialData();
    } catch (err) {
      showFeedback(
        "error",
        err.response?.data?.message || "Transaksi pembayaran gagal diproses.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-full w-full gap-3 overflow-hidden">
      {/* KOLOM KIRI: Sidebar Pesanan Tertahan (UNPAID) */}
      <HeldOrdersSidebar
        unpaidOrders={unpaidOrders}
        activeTransactionId={activeTransaction?.id || null}
        onSelectOrder={handleSelectHeldOrder}
        onNewOrder={handleResetToNewOrder}
        onRefresh={fetchInitialData}
        loading={loadingData}
      />

      {/* KOLOM TENGAH: Katalog Menu Tanpa Gambar + Pencarian */}
      <section className="flex flex-1 flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Bar Pencarian & Filter Tenant */}
        <div className="border-b border-slate-100 p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama menu makanan atau minuman..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedTenant("ALL")}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedTenant === "ALL"
                  ? "bg-emerald-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Semua Tenant
            </button>
            {tenantOptions.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTenant(t.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  String(selectedTenant) === String(t.id)
                    ? "bg-emerald-700 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Grid Katalog Menu (Tanpa Gambar) */}
        <div className="flex-1 overflow-y-auto p-4">
          {loadingData ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 animate-pulse">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 h-32"
                >
                  <div className="space-y-2">
                    <div className="h-4 w-20 rounded bg-slate-200" />
                    <div className="h-4 w-3/4 rounded bg-slate-200" />
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <div className="h-4 w-24 rounded bg-slate-200" />
                    <div className="h-7 w-7 rounded-lg bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Menu tidak ditemukan.
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => handleAddProduct(product)}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-all hover:border-emerald-500 hover:shadow-md active:scale-[0.98]"
                >
                  <div>
                    <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {product.tenant?.name || product.tenant_name || "Tenant"}
                    </span>
                    <h4 className="mt-2 line-clamp-2 text-sm font-bold text-slate-800 group-hover:text-emerald-700">
                      {product.name}
                    </h4>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <span className="text-sm font-extrabold text-emerald-700">
                      {formatRupiah(product.price)}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-700 group-hover:text-white transition-colors">
                      <Plus className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* KOLOM KANAN: Keranjang & Checkout */}
      <section className="flex w-96 shrink-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Header Keranjang & Input Nomor Meja */}
        <div className="border-b border-slate-100 bg-slate-50/70 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-800">
                {activeTransaction
                  ? `Tagihan Meja ${activeTransaction.table_number}`
                  : "Pesanan Baru"}
              </h3>
            </div>
            {activeTransaction && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                UNPAID
              </span>
            )}
          </div>

          {feedbackMsg.text && (
            <div
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                feedbackMsg.type === "error"
                  ? "bg-red-50 text-red-700 border border-red-200"
                  : "bg-emerald-50 text-emerald-800 border border-emerald-200"
              }`}
            >
              {feedbackMsg.text}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Nomor Meja *
              </label>
              <input
                type="text"
                disabled={Boolean(activeTransaction)}
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="Cth: 05"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Nama Pelanggan
              </label>
              <input
                type="text"
                disabled={Boolean(activeTransaction)}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Opsional"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 disabled:bg-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Daftar Item Keranjang */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {combinedBillItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
              <p className="text-xs font-medium">Keranjang masih kosong</p>
              <p className="mt-1 text-[11px]">
                Pilih menu di tengah untuk memulai
              </p>
            </div>
          ) : (
            <>
              {/* Item yang Sudah Tersimpan di Meja (UNPAID) */}
              {activeTransaction?.details?.map((detail) => (
                <div
                  key={`saved-${detail.id}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 opacity-85"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-700">
                        {detail.product_name}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            detail.order_type === "TAKEAWAY"
                              ? "bg-orange-100 text-orange-800"
                              : "bg-sky-100 text-sky-800"
                          }`}
                        >
                          {detail.order_type === "TAKEAWAY"
                            ? "TAKEAWAY"
                            : "DINE IN"}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          • Tercatat
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-800">
                      {formatRupiah(detail.subtotal)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {detail.quantity} x {formatRupiah(detail.unit_price)}
                  </p>
                </div>
              ))}

              {/* Item Baru (Bisa Edit Qty & Toggle Dine-In / Takeaway) */}
              {newItems.map((item, idx) => (
                <div
                  key={`new-${item.product_id}-${item.order_type}-${idx}`}
                  className="rounded-xl border border-emerald-200 bg-white p-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800">
                      {item.name}
                    </p>
                    <span className="text-xs font-bold text-emerald-700">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    {/* Toggle Dine-In vs Takeaway per Item */}
                    <button
                      type="button"
                      onClick={() => handleToggleItemOrderType(idx)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${
                        item.order_type === "TAKEAWAY"
                          ? "bg-orange-100 text-orange-800 hover:bg-orange-200"
                          : "bg-sky-100 text-sky-800 hover:bg-sky-200"
                      }`}
                      title="Klik untuk ubah Dine In / Takeaway"
                    >
                      {item.order_type === "TAKEAWAY" ? (
                        <>
                          <Package className="h-3 w-3" />
                          <span>TAKEAWAY</span>
                        </>
                      ) : (
                        <>
                          <Utensils className="h-3 w-3" />
                          <span>DINE IN</span>
                        </>
                      )}
                    </button>

                    {/* Kontrol Qty */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateQty(idx, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600"
                      >
                        {item.quantity === 1 ? (
                          <Trash2 className="h-3 w-3" />
                        ) : (
                          <Minus className="h-3 w-3" />
                        )}
                      </button>
                      <span className="w-5 text-center text-xs font-bold text-slate-800">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateQty(idx, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Ringkasan Total & Tombol Aksi */}
        <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Harga Menu (90%)</span>
              <span>{formatRupiah(totalBillAmount * 0.9)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Pajak Inklusif (10%)</span>
              <span>{formatRupiah(totalBillAmount * 0.1)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
              <span>Total Tagihan</span>
              <span className="text-emerald-700">
                {formatRupiah(totalBillAmount)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Tombol Tahan / Simpan ke Meja */}
            <button
              type="button"
              disabled={newItems.length === 0 || submitting}
              onClick={handleHoldOrder}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-500 bg-amber-50 py-3 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-40"
            >
              <PauseCircle className="h-4 w-4" />
              <span>
                {activeTransaction ? "Simpan Tambahan" : "Tahan ke Meja"}
              </span>
            </button>

            {/* Tombol Tahap 1 Checkout: Preview Tagihan */}
            <button
              type="button"
              disabled={combinedBillItems.length === 0 || submitting}
              onClick={() => setIsPreBillOpen(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-40"
            >
              <Eye className="h-4 w-4" />
              <span>Preview Tagihan</span>
            </button>
          </div>
        </div>
      </section>

      {/* POP-UP TAHAP 1: Preview Tagihan Sementara (Pre-Bill) */}
      <PreBillModal
        isOpen={isPreBillOpen}
        onClose={() => setIsPreBillOpen(false)}
        onProceedToPayment={() => {
          setIsPreBillOpen(false);
          setIsPaymentOpen(true);
        }}
        items={combinedBillItems}
        tableNumber={tableNumber}
        customerName={customerName}
        totalAmount={totalBillAmount}
      />

      {/* POP-UP TAHAP 2: Metode Pembayaran & Kembalian */}
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        onConfirmPayment={handleConfirmPayment}
        totalAmount={totalBillAmount}
        submitting={submitting}
      />

      {/* POP-UP TAHAP 3: Struk Resmi Lunas */}
      <OfficialReceiptModal
        transaction={completedReceipt}
        onClose={() => setCompletedReceipt(null)}
      />
    </div>
  );
};
