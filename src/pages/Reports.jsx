import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function Reports({ containers }) {
  const [invoices, setInvoices] = useState([])
  const [invoiceLines, setInvoiceLines] = useState([])
  const [allItems, setAllItems] = useState([])
  const [loading, setLoading] = useState(true)

  // حالة الفلاتر
  const [reportType, setReportType] = useState('general') // general, container, item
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
    
    setInvoices(invData || [])
    setInvoiceLines(lineData || [])
    setAllItems(itemData || [])
    setLoading(false)
  }

  // دالة لحساب التكلفة الحقيقية للصنف (FOB + حصة المصاريف)
  const calculateRealCost = (item) => {
    if (!item) return 0
    const container = containers.find(c => c.id === item.container_id)
    if (!container) return Number(item.fob_value)

    // جلب كل أصناف الحاوية لحساب إجمالي FOB
    const containerItems = allItems.filter(i => i.container_id === container.id)
    const totalFob = containerItems.reduce((sum, i) => sum + Number(i.fob_value), 0)
    
    // إجمالي مصاريف الحاوية
    const totalExpenses = Number(container.shipping_cost) + Number(container.customs_cost) + Number(container.transport_cost)
    
    // حصة هذا الصنف من المصاريف (حسب نسبة FOB)
    const itemShare = totalFob > 0 ? (Number(item.fob_value) / totalFob) * totalExpenses : 0
    
    // التكلفة الكلية للصنف مقسومة على عدد الكراتين
    const totalCost = Number(item.fob_value) + itemShare
    return totalCost / Number(item.cartons)
  }

  // تصفية البيانات بناءً على الفلتر المختار
  let filteredLines = invoiceLines

  if (reportType === 'container' && selectedContainerId) {
    const containerInvoiceIds = invoices.filter(inv => inv.container_id === selectedContainerId).map(inv => inv.id)
    filteredLines = invoiceLines.filter(line => containerInvoiceIds.includes(line.invoice_id))
  } else if (reportType === 'item' && selectedItemId) {
    filteredLines = invoiceLines.filter(line => line.item_id === selectedItemId)
  }

  // حساب الإجماليات بناءً على البيانات المصفاة
  const totalSales = filteredLines.reduce((sum, line) => sum + Number(line.total), 0)
  
  // حساب التكلفة الحقيقية الدقيقة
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

      {/* جدول التفاصيل */}
      <h2 style={{ marginBottom: '20px' }}>تفاصيل الأصناف (بناءً على الفلتر)</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>اسم الصنف</th>
              <th>الكمية المبيعة</th>
              <th>سعر البيع</th>
              <th>التكلفة الحقيقية</th>
              <th>الربح</th>
            </tr>
          </thead>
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
                  <td style={{ color: lineProfit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 'bold' }}>
                    {lineProfit.toLocaleString('ar-LY')} د.ل
                  </td>
                </tr>
              )
            })}
            {filteredLines.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>لا توجد بيانات تطابق الفلتر المختار</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
