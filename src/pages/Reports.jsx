import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function Reports({ containers }) {
  const [invoices, setInvoices] = useState([])
  const [invoiceLines, setInvoiceLines] = useState([])
  const [allItems, setAllItems] = useState([])
  const [loading, setLoading] = useState(true)

  // حالات الفلاتر
  const [reportType, setReportType] = useState('general')
  const [viewMode, setViewMode] = useState('items') // items, invoices, containers, inventory
  const [selectedContainerId, setSelectedContainerId] = useState('')
  const [selectedItemId, setSelectedItemId] = useState('')
  
  // فلتر التاريخ
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const { data: invData } = await supabase.from('invoices').select('*')
    const { data: lineData } = await supabase.from('invoice_lines').select('*')
    const { data: itemData } = await supabase.from('items').select('*')
    
    setInvoices(invData || [])
    setInvoiceLines(lineData || [])
    setAllItems(itemData || [])
    setLoading(false)
  }

  // دالة حساب التكلفة (حسب FOB - سنطورها لاحقاً لتشمل الوزن)
  const calculateRealCost = (item) => {
    if (!item) return 0
    const container = containers.find(c => c.id === item.container_id)
    if (!container) return Number(item.fob_value)
    const containerItems = allItems.filter(i => i.container_id === container.id)
    const totalFob = containerItems.reduce((sum, i) => sum + Number(i.fob_value), 0)
    const totalExpenses = Number(container.shipping_cost) + Number(container.customs_cost) + Number(container.transport_cost)
    const itemShare = totalFob > 0 ? (Number(item.fob_value) / totalFob) * totalExpenses : 0
    return (Number(item.fob_value) + itemShare) / Number(item.cartons)
  }

  // فلترة الفواتير بناءً على التاريخ والحاوية والصنف
  let filteredInvoices = invoices
  let filteredLines = invoiceLines

  if (startDate) {
    filteredInvoices = filteredInvoices.filter(inv => new Date(inv.created_at) >= new Date(startDate))
    const validIds = filteredInvoices.map(i => i.id)
    filteredLines = filteredLines.filter(line => validIds.includes(line.invoice_id))
  }
  if (endDate) {
    filteredInvoices = filteredInvoices.filter(inv => new Date(inv.created_at) <= new Date(endDate))
    const validIds = filteredInvoices.map(i => i.id)
    filteredLines = filteredLines.filter(line => validIds.includes(line.invoice_id))
  }
  if (reportType === 'container' && selectedContainerId) {
    filteredInvoices = filteredInvoices.filter(inv => inv.container_id === selectedContainerId)
    const validIds = filteredInvoices.map(i => i.id)
    filteredLines = filteredLines.filter(line => validIds.includes(line.invoice_id))
  }
  if (reportType === 'item' && selectedItemId) {
    filteredLines = filteredLines.filter(line => line.item_id === selectedItemId)
    const validIds = filteredLines.map(line => line.invoice_id)
    filteredInvoices = filteredInvoices.filter(inv => validIds.includes(inv.id))
  }

  // الإحصائيات العامة
  const totalSales = filteredLines.reduce((sum, line) => sum + Number(line.total), 0)
  const totalRealCost = filteredLines.reduce((sum, line) => {
    const item = allItems.find(i => i.id === line.item_id)
    return sum + (calculateRealCost(item) * Number(line.quantity))
  }, 0)
  const totalProfit = totalSales - totalRealCost

  if (loading) return <div className="card">جاري تحميل التقارير...</div>

  return (
    <>
      {/* شريط الفلاتر (يشمل فلتر التاريخ) */}
      <div className="card" style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>من تاريخ</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }} />
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>إلى تاريخ</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }} />
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>فلتر إضافي</label>
          <select value={reportType} onChange={e => { setReportType(e.target.value); setSelectedContainerId(''); setSelectedItemId(''); }} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
            <option value="general">الكل</option>
            <option value="container">حسب الحاوية</option>
            <option value="item">حسب الصنف</option>
          </select>
        </div>
        
        {reportType === 'container' && (
          <div style={{ flex: 1, minWidth: '150px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>الحاوية</label>
            <select value={selectedContainerId} onChange={e => setSelectedContainerId(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
              <option value="">-- الكل --</option>
              {containers.map(c => <option key={c.id} value={c.id}>{c.number}</option>)}
            </select>
          </div>
        )}
        {reportType === 'item' && (
          <div style={{ flex: 1, minWidth: '150px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>الصنف</label>
            <select value={selectedItemId} onChange={e => setSelectedItemId(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
              <option value="">-- الكل --</option>
              {allItems.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* أزرار اختيار طريقة العرض */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button className={`btn ${viewMode === 'items' ? '' : 'btn-ghost'}`} onClick={() => setViewMode('items')}>📦 تفاصيل الأصناف</button>
        <button className={`btn ${viewMode === 'invoices' ? '' : 'btn-ghost'}`} onClick={() => setViewMode('invoices')}>📄 الفواتير</button>
        <button className={`btn ${viewMode === 'containers' ? '' : 'btn-ghost'}`} onClick={() => setViewMode('containers')}>🚢 أداء الحاويات</button>
        <button className={`btn ${viewMode === 'inventory' ? '' : 'btn-ghost'}`} onClick={() => setViewMode('inventory')}>🏭 المخزون الحالي</button>
      </div>

      {/* بطاقات الإحصائيات */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <div className="card" style={{ borderTop: '4px solid var(--primary)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>إجمالي المبيعات</h3>
          <p style={{ fontSize: '24px', fontWeight: '800' }}>{totalSales.toLocaleString('ar-LY')} د.ل</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid var(--danger)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>إجمالي التكلفة الحقيقية</h3>
          <p style={{ fontSize: '24px', fontWeight: '800' }}>{totalRealCost.toLocaleString('ar-LY')} د.ل</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid var(--success)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>صافي الربح الدقيق</h3>
          <p style={{ fontSize: '24px', fontWeight: '800', color: totalProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>{totalProfit.toLocaleString('ar-LY')} د.ل</p>
        </div>
      </div>

      {/* الجداول المتغيرة */}
      <div className="card">
        {viewMode === 'items' && (
          <>
            <h3 style={{marginBottom: '15px'}}>تفاصيل الأصناف المبيعة</h3>
            <table>
              <thead><tr><th>اسم الصنف</th><th>الكمية</th><th>سعر البيع</th><th>التكلفة الحقيقية</th><th>الربح</th></tr></thead>
              <tbody>
                {filteredLines.map(line => {
                  const item = allItems.find(i => i.id === line.item_id)
                  const realCost = calculateRealCost(item)
                  const lineProfit = (Number(line.unit_price) - realCost) * Number(line.quantity)
                  return (
                    <tr key={line.id}>
                      <td><strong>{line.item_name}</strong></td><td>{line.quantity}</td>
                      <td>{Number(line.unit_price).toLocaleString('ar-LY')} د.ل</td><td>{realCost.toLocaleString('ar-LY')} د.ل</td>
                      <td style={{ color: lineProfit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 'bold' }}>{lineProfit.toLocaleString('ar-LY')} د.ل</td>
                    </tr>
                  )
                })}
                {filteredLines.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center' }}>لا توجد بيانات</td></tr>}
              </tbody>
            </table>
          </>
        )}

        {viewMode === 'invoices' && (
          <>
            <h3 style={{marginBottom: '15px'}}>سجل الفواتير</h3>
            <table>
              <thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الإجمالي</th></tr></thead>
              <tbody>
                {filteredInvoices.map(inv => (
                  <tr key={inv.id}>
                    <td><strong>{inv.number}</strong></td>
                    <td>{new Date(inv.created_at).toLocaleDateString('ar-LY')}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 'bold' }}>{Number(inv.total).toLocaleString('ar-LY')} د.ل</td>
                  </tr>
                ))}
                {filteredInvoices.length === 0 && <tr><td colSpan="3" style={{ textAlign: 'center' }}>لا توجد فواتير</td></tr>}
              </tbody>
            </table>
          </>
        )}

        {viewMode === 'containers' && (
          <>
            <h3 style={{marginBottom: '15px'}}>أداء الحاويات (نقطة التعادل)</h3>
            <table>
              <thead><tr><th>رقم الحاوية</th><th>التكلفة</th><th>المبيعات</th><th>الربح</th><th>الحالة</th></tr></thead>
              <tbody>
                {containers.map(c => {
                  const containerInvoices = invoices.filter(inv => inv.container_id === c.id)
                  const containerSales = containerInvoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0)
                  const containerCost = Number(c.shipping_cost) + Number(c.customs_cost) + Number(c.transport_cost) + allItems.filter(i => i.container_id === c.id).reduce((s, i) => s + Number(i.fob_value), 0)
                  const profit = containerSales - (containerSales > 0 ? (containerSales * (containerCost / (containerSales || 1))) : 0) // تبسيط
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.number}</strong></td>
                      <td>{containerCost.toLocaleString('ar-LY')} د.ل</td>
                      <td>{containerSales.toLocaleString('ar-LY')} د.ل</td>
                      <td style={{ color: profit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 'bold' }}>{profit.toLocaleString('ar-LY')} د.ل</td>
                      <td>
                        {containerSales >= containerCost ? (
                          <span style={{ color: 'var(--success)', background: 'rgba(22,163,74,0.1)', padding: '4px 10px', borderRadius: '20px', fontSize: '12px' }}>مستردة</span>
                        ) : (
                          <span style={{ color: '#f59e0b', background: 'rgba(245,158,11,0.1)', padding: '4px 10px', borderRadius: '20px', fontSize: '12px' }}>تحتاج بيع</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </>
        )}

        {viewMode === 'inventory' && (
          <>
            <h3 style={{marginBottom: '15px'}}>المخزون المتبقي (رأس المال المجمد)</h3>
            <table>
              <thead><tr><th>الصنف</th><th>الكمية المتبقية</th><th>التكلفة للكرتون</th><th>قيمة المخزون</th></tr></thead>
              <tbody>
                {allItems.filter(i => i.cartons > 0).map(item => {
                  const cost = calculateRealCost(item)
                  return (
                    <tr key={item.id}>
                      <td><strong>{item.name}</strong></td>
                      <td>{item.cartons}</td>
                      <td>{cost.toLocaleString('ar-LY')} د.ل</td>
                      <td style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{(cost * item.cartons).toLocaleString('ar-LY')} د.ل</td>
                    </tr>
                  )
                })}
                {allItems.filter(i => i.cartons > 0).length === 0 && <tr><td colSpan="4" style={{ textAlign: 'center' }}>المخزون فارغ</td></tr>}
              </tbody>
            </table>
          </>
        )}
      </div>
    </>
  )
}
