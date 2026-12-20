import React from 'react';
import { CheckCircle2, ArrowRight, Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/catalog';
import { SmartImage } from '../components/SmartImage';

export const OrderConfirmationPage: React.FC = () => {
  const { lastOrder, lastOrderId, navigate } = useStore();

  return (
    <main className="bg-[#F7F7F5] min-h-[75vh] py-14 lg:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-[#E5E5E2] p-8 sm:p-12 space-y-8">
          <div className="space-y-3 border-b border-[#E5E5E2] pb-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
              <CheckCircle2 className="w-5 h-5" />
              Order Confirmed
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              Thank you for your order.
            </h1>
            <p className="text-sm text-[#666663]">
              Order ID:{' '}
              <span className="font-mono font-semibold text-[#111111]">
                {lastOrder?.orderId || lastOrderId || 'Processing'}
              </span>
            </p>
          </div>

          {lastOrder ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#666663]">Delivery Address</p>
                  <p className="font-semibold text-[#111111]">{lastOrder.customerName}</p>
                  <p className="text-[#444440]">{lastOrder.address}</p>
                  <p className="text-[#444440]">
                    {lastOrder.city}, {lastOrder.state} — {lastOrder.pinCode}
                  </p>
                  <p className="text-[#666663]">{lastOrder.mobile} &middot; {lastOrder.email}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#666663]">Order &amp; Payment Status</p>
                  <p className="text-[#111111]">
                    Fulfillment Status: <strong>{lastOrder.status}</strong>
                  </p>
                  <p className="text-[#111111]">
                    Method: <strong>{lastOrder.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Razorpay Online'}</strong>
                  </p>
                  <p className="text-[#666663]">
                    Payment Status:{' '}
                    <span className="text-[#111111] font-medium">
                      {lastOrder.paymentStatus === 'cod_pending'
                        ? 'Pay on Delivery'
                        : lastOrder.paymentStatus === 'verified'
                          ? 'Paid & Verified (Razorpay)'
                          : lastOrder.paymentStatus === 'pending_verification'
                            ? 'Signature Verified (Awaiting Settlement Review)'
                            : lastOrder.paymentStatus}
                    </span>
                  </p>
                  {lastOrder.razorpayPaymentId && (
                    <p className="text-xs font-mono text-[#666663]">
                      Ref: {lastOrder.razorpayPaymentId}
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-[#E5E5E2] pt-6 space-y-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111]">Items Ordered</h2>
                <div className="divide-y divide-[#E5E5E2]">
                  {lastOrder.items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} className="py-3 flex items-center gap-4">
                      <div className="w-14 h-18 bg-[#F1F1EF] shrink-0 overflow-hidden">
                        <SmartImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#111111] truncate">{item.name}</p>
                        <p className="text-xs text-[#666663]">
                          {item.colorName} &middot; Size {item.size} &middot; Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#111111]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#E5E5E2] pt-4 space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#666663]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums text-[#111111]">{formatINR(lastOrder.subtotal)}</span>
                  </div>
                  {lastOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-[#111111]">
                      <span>Discount</span>
                      <span className="font-mono tabular-nums">-{formatINR(lastOrder.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#666663]">
                    <span>Shipping</span>
                    <span className="font-mono tabular-nums text-[#111111]">
                      {lastOrder.shippingCharge === 0 ? 'Free' : formatINR(lastOrder.shippingCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#111111] pt-2 border-t border-[#E5E5E2]">
                    <span>Total Amount</span>
                    <span className="font-mono tabular-nums">{formatINR(lastOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-6 flex items-center gap-3 text-sm text-[#666663]">
              <Package className="w-5 h-5 text-[#111111]" />
              View your complete order summary in your account order history.
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('account')}
              className="h-11 px-7 bg-[#111111] text-white text-xs font-semibold tracking-wider uppercase inline-flex items-center gap-2 cursor-pointer"
            >
              Track Order History
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'all' })}
              className="h-11 px-7 border border-[#111111] text-[#111111] text-xs font-semibold tracking-wider uppercase cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
