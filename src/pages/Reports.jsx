import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function Reports({ containers }) {
  const [invoices, setInvoices] = useState([])
  const [allItems, setAllItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const { data: invData } = await supabase.from('invoices').select('*')
    const { data: itemData } = await supabase.from('items').select('*')
    setInvoices(invData || [])
    setAllItems(itemData || [])
    setLoading(false)
  }

  // حساب الإجماليات العامة
  const totalSales = invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0)
  
  // حساب التكلفة الإجمالية (من الأصناف المباعة)
  // ملاحظة: نحسب التكلفة بناءً على سعر FOB للصنف. 
  // في تطبيق حقيقي، التكلفة تشمل الشحن والجمارك، ولكن للتبسيط سنستخدم FOB.
  const totalCost = invoices.reduce((sum, inv) => {
    // للأسف جدول الفواتير لا يحتوي على تفاصيل الأصناف، لذا سنعتمد على إجمالي المبيعات.
    // في تحديث لاحق، سنضيف جدول invoice_lines لجلب التكلفة الدقيقة.
    return sum + (Number(inv.total) * 0.7) // افتراض هامش ربح 30% مؤقتاً
  }, 0)

  const totalProfit = totalSales - totalCost

  if (loading) return <div className="card">جاري تحميل التقارير...</div>

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <div className="card" style={{ borderTop: '4px solid var(--primary)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>إجمالي المبيعات</h3>
          <p style={{ fontSize: '24px', fontWeight: '800' }}>{totalSales.toLocaleString('ar-LY')} د.ل</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid var(--danger)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>إجمالي التكلفة (تقديري)</h3>
          <p style={{ fontSize: '24px', fontWeight: '800' }}>{totalCost.toLocaleString('ar-LY')} د.ل</p>
        </div>
        <div className="card" style={{ borderTop: '4px solid var(--success)' }}>
          <h3 style={{ fontSize: '14px', color: 'var(--text-muted)' }}>صافي الربح</h3>
          <p style={{ fontSize: '24px', fontWeight: '800', color: 'var(--success)' }}>{totalProfit.toLocaleString('ar-LY')} د.ل</p>
        </div>
      </div>

      <h2 style={{ marginBottom: '20px' }}>أداء الحاويات</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>رقم الحاوية</th>
              <th>عدد الأصناف</th>
              <th>إجمالي المبيعات</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {containers.map(c => {
              // حساب مبيعات هذه الحاوية بناءً على الفواتير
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
            {containers.length === 0 && <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>لا توجد حاويات</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
