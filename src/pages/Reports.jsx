import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function Reports({ containers }) {
  const [invoices, setInvoices] = useState([])
  const [invoiceLines, setInvoiceLines] = useState([])
  const [allItems, setAllItems] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)

  // حالة الفلاتر
  const [reportType, setReportType] = useState('general') // general, container, item
  const [viewMode, setViewMode] = useState('items') // items, invoices, containers
  const [selectedContainerId, setSelectedContainerId] = useState('')
  const [selectedItemId, setSelectedItemId] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const { data: invData } = await supabase.from('invoices').select('*')
    const { data: lineData } = await supabase.from('invoice_lines').select('*')
    const { data: itemData } = await supabase.from('items').select('*')
    const { data: custData } = await supabase.from('customers').select('*')
    
    setInvoices(invData || [])
    setInvoiceLines(lineData || [])
    setAllItems(itemData || [])
    setCustomers(custData || [])
    setLoading(false)
  }

  // دالة لحساب التكلفة الحقيقية للصنف (FOB + حصة المصاريف)
  const calculateRealCost = (item) => {
    if (!item) return 0
    const container = containers.find(c => c.id === item.container_id)
    if (!container) return Number(item.fob_value)

    const containerItems = allItems.filter(i => i.container_id === container.id)
    const totalFob = containerItems.reduce((sum, i) => sum + Number(i.fob_value), 0)
    const totalExpenses = Number(container.shipping_cost) + Number(container.customs_cost) + Number(container.transport_cost)
    const itemShare = totalFob > 0 ? (Number(item.fob_value) / totalFob) * totalExpenses : 0
    const totalCost = Number(item.fob_value) + itemShare
    return totalCost / Number(item.cartons)
  }

  // تصفية الفواتير والأصناف بناءً على الفلتر
  let filteredInvoices = invoices
  let filteredLines = invoiceLines

  if (reportType === 'container' && selectedContainerId) {
    filteredInvoices = invoices.filter(inv => inv.container_id === selectedContainerId)
    const containerInvoiceIds = filteredInvoices.map(inv => inv.id)
    filteredLines = invoiceLines.filter(line => containerInvoiceIds.includes(line.invoice_id))
  } else if (reportType === 'item' && selectedItemId) {
    filteredLines = invoiceLines.filter(line => line.item_id === selectedItemId)
    const itemInvoiceIds = filteredLines.map(line => line.invoice_id)
    filteredInvoices = invoices.filter(inv => itemInvoiceIds.includes(inv.id))
  }

  // حساب الإجماليات
  const totalSales = filteredLines.reduce((sum, line) => sum + Number(line.total), 0)
  const totalRealCost = filteredLines.reduce((sum, line) => {
    const item = allItems.find(i => i.id === line.item_id)
    const realCostPerCarton = calculateRealCost(item)
    return sum + (realCostPerCarton * Number(line.quantity))
  }, 0)
  const totalProfit = totalSales - totalRealCost

  if (loading) return <div className="card">جاري تحميل التقارير...</div>

  return (
    <>
      {/* شريط الفلاتر */}
      <div className="card" style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>نوع التقرير</label>
          <select 
            value={reportType} 
            onChange={(e) => { setReportType(e.target.value); setSelectedContainerId(''); setSelectedItemId(''); }}
            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}
          >
            <option value="general">التقرير العام (كل المبيعات)</option>
            <option value="container">تقرير حسب الحاوية</option>
            <option value="item">تقرير حسب الصنف</option>
          </select>
        </div>

        {reportType === 'container' && (
          <div style={{ flex: 1, minWidth: '200px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>اختر الحاوية</label>
            <select 
              value={selectedContainerId} 
              onChange={(e) => setSelectedContainerId(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}
            >
              <option value="">-- اختر حاوية --</option>
              {containers.map(c => <option key={c.id} value={c.id}>{c.number}</option>)}
            </select>
          </div>
        )}

        {reportType === 'item' && (
          <div style={{ flex: 1, minWidth: '200px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>اختر الصنف</label>
            <select 
              value={selectedItemId} 
              onChange={(e) => setSelectedItemId(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)' }}
            >
              <option value="">-- اختر صنف --</option>
              {allItems.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
        )}

        {/* أزرار التبديل بين طرق العرض */}
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>طريقة العرض</label>
          <div style={{ display: 'flex', gap: '5px' }}>
            <button className={`btn ${viewMode === 'items' ? '' : 'btn-ghost'}`} style={{padding: '8px', fontSize: '12px', flex: 1}} onClick={() => setViewMode('items')}>أصناف</button>
            <button className={`btn ${viewMode === 'invoices' ? '' : 'btn-ghost'}`} style={{padding: '8px', fontSize: '12px', flex: 1}} onClick={() => setViewMode('invoices')}>فواتير</button>
            <button className={`btn ${viewMode === 'containers' ? '' : 'btn-ghost'}`} style={{padding: '8px', fontSize: '12px', flex: 1}} onClick={() => setViewMode('containers')}>حاويات</button>
          </div>
        </div>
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
          <p style={{ fontSize: '24px', fontWeight: '800', color: totalProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {totalProfit.toLocaleString('ar-LY')} د.ل
          </p>
        </div>
      </div>

      {/* الجدول المتغير بناءً على طريقة العرض */}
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
                      <td><strong>{line.item_name}</strong></td>
                      <td>{line.quantity}</td>
                      <td>{Number(line.unit_price).toLocaleString('ar-LY')} د.ل</td>
                      <td>{realCost.toLocaleString('ar-LY')} د.ل</td>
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
              <thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الزبون</th><th>الإجمالي</th></tr></thead>
              <tbody>
                {filteredInvoices.map(inv => {
                  const cust = customers.find(c => c.id === inv.customer_id)
                  return (
                    <tr key={inv.id}>
                      <td><strong>{inv.number}</strong></td>
                      <td>{new Date(inv.created_at).toLocaleDateString('ar-LY')}</td>
                      <td>{cust ? cust.name : 'بيع نقدي'}</td>
                      <td style={{ color: 'var(--success)', fontWeight: 'bold' }}>{Number(inv.total).toLocaleString('ar-LY')} د.ل</td>
                    </tr>
                  )
                })}
                {filteredInvoices.length === 0 && <tr><td colSpan="4" style={{ textAlign: 'center' }}>لا توجد فواتير</td></tr>}
              </tbody>
            </table>
          </>
        )}

        {viewMode === 'containers' && (
          <>
            <h3 style={{marginBottom: '15px'}}>أداء الحاويات</h3>
            <table>
              <thead><tr><th>رقم الحاوية</th><th>عدد الأصناف</th><th>إجمالي المبيعات</th><th>الحالة</th></tr></thead>
              <tbody>
                {containers.map(c => {
                  const containerInvoices = invoices.filter(inv => inv.container_id === c.id)
                  const containerSales = containerInvoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0)
                  const containerItemsCount = allItems.filter(i => i.container_id === c.id).length
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.number}</strong></td>
                      <td>{containerItemsCount} صنف</td>
                      <td style={{ fontWeight: 'bold' }}>{containerSales.toLocaleString('ar-LY')} د.ل</td>
                      <td>
                        {containerSales > 0 ? (
                          <span style={{ color: 'var(--success)', background: 'rgba(22,163,74,0.1)', padding: '4px 10px', borderRadius: '20px', fontSize: '12px' }}>نشطة</span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', background: 'var(--bg-main)', padding: '4px 10px', borderRadius: '20px', fontSize: '12px' }}>جديدة</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </>
        )}
      </div>
    </>
  )
}
