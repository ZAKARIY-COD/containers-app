import { useState } from 'react'
import { supabase } from './supabaseClient'

const DEFAULT_TENANT_ID = '00000000-0000-0000-0000-000000000001'

export default function POS({ containers, customers, items, onSaleComplete }) {
  const [selectedContainerId, setSelectedContainerId] = useState('')
  const [selectedItemId, setSelectedItemId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [loading, setLoading] = useState(false)

  const availableItems = items.filter(i => i.container_id === selectedContainerId)

  const handleSale = async (e) => {
    e.preventDefault()
    setLoading(true)

    const item = availableItems.find(i => i.id === selectedItemId)
    if (!item) return alert('اختر صنفاً')
    if (Number(quantity) > item.cartons) return alert('الكمية المطلوبة أكبر من المتاح')

    const total = Number(quantity) * Number(item.sell_price_carton)

    // 1. حفظ الفاتورة الأساسية
    const { data: invData, error: invError } = await supabase.from('invoices').insert([{
      tenant_id: DEFAULT_TENANT_ID,
      customer_id: selectedCustomerId || null,
      container_id: selectedContainerId,
      total: total,
      paid: total,
      payment_method: 'cash'
    }]).select()

    if (invError) {
      alert(invError.message)
      setLoading(false)
      return
    }

    const invoiceId = invData[0].id

    // 2. حفظ تفاصيل الفاتورة (invoice_lines)
    const { error: lineError } = await supabase.from('invoice_lines').insert([{
      invoice_id: invoiceId,
      item_id: item.id,
      item_name: item.name,
      quantity: Number(quantity),
      unit_price: Number(item.sell_price_carton),
      cost_price: Number(item.fob_value), // التكلفة الأساسية
      total: total
    }])

    if (lineError) {
      alert(lineError.message)
      setLoading(false)
      return
    }

    // 3. تحديث كمية الصنف (خصم الكمية المباعة)
    const newCartons = Number(item.cartons) - Number(quantity)
    const { error: itemError } = await supabase
      .from('items')
      .update({ cartons: newCartons })
      .eq('id', item.id)

    if (itemError) {
      alert(itemError.message)
    } else {
      alert(`تم البيع بنجاح! الإجمالي: ${total} د.ل`)
      setQuantity('')
      setSelectedItemId('')
      onSaleComplete()
    }
    setLoading(false)
  }

  return (
    <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2>🛒 نقطة البيع</h2>
      <form onSubmit={handleSale} style={{ marginTop: '20px' }}>
        
        <div className="input-group">
          <label>اختر الحاوية</label>
          <select 
            value={selectedContainerId} 
            onChange={(e) => { setSelectedContainerId(e.target.value); setSelectedItemId(''); }}
            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}
            required
          >
            <option value="">-- اختر --</option>
            {containers.map(c => <option key={c.id} value={c.id}>{c.number}</option>)}
          </select>
        </div>

        {selectedContainerId && (
          <div className="input-group">
            <label>اختر الصنف</label>
            <select 
              value={selectedItemId} 
              onChange={(e) => setSelectedItemId(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}
              required
            >
              <option value="">-- اختر --</option>
              {availableItems.map(i => (
                <option key={i.id} value={i.id} disabled={i.cartons === 0}>
                  {i.name} (متاح: {i.cartons}) - {i.sell_price_carton} د.ل
                </option>
              ))}
            </select>
          </div>
        )}

        {selectedItemId && (
          <div className="input-group">
            <label>الكمية (بالكرتون)</label>
            <input 
              type="number" 
              min="1" 
              value={quantity} 
              onChange={(e) => setQuantity(e.target.value)} 
              required 
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}
            />
          </div>
        )}

        <div className="input-group">
          <label>الزبون (اختياري)</label>
          <select 
            value={selectedCustomerId} 
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}
          >
            <option value="">-- بيع نقدي بدون زبون --</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <button type="submit" className="btn btn-green" style={{ width: '100%', marginTop: '10px' }} disabled={loading}>
          {loading ? 'جاري الحفظ...' : '✅ إتمام البيع'}
        </button>

      </form>
    </div>
  )
}
