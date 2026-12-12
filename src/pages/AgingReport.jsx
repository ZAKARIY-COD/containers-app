import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function AgingReport({ customers }) {
  const [invoices, setInvoices] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const { data: invData } = await supabase.from('invoices').select('*')
    const { data: payData } = await supabase.from('payments').select('*')
    setInvoices(invData || [])
    setPayments(payData || [])
    setLoading(false)
  }

  // دالة حساب الديون لكل زبون
  const calculateAging = (customerId) => {
    const customerInvoices = invoices.filter(inv => inv.customer_id === customerId)
    const customerPayments = payments.filter(pay => pay.customer_id === customerId)
    
    // إجمالي المدفوعات (التي سيتم توزيعها على أقدم الفواتير)
    let totalPaid = customerPayments.reduce((sum, pay) => sum + Number(pay.amount), 0)

    // ترتيب الفواتير من الأقدم للأحدث
    const sortedInvoices = customerInvoices.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

    const aging = { current: 0, days30: 0, days60: 0, days90: 0, days90plus: 0 }
    const now = new Date()

    sortedInvoices.forEach(inv => {
      let remaining = Number(inv.total)

      // خصم الدفعات من الفاتورة (الأقدم أولاً)
      if (totalPaid > 0) {
        if (totalPaid >= remaining) {
          totalPaid -= remaining
          remaining = 0
        } else {
          remaining -= totalPaid
          totalPaid = 0
        }
      }

      if (remaining > 0) {
        const daysDiff = Math.floor((now - new Date(inv.created_at)) / (1000 * 60 * 60 * 24))
        if (daysDiff <= 30) aging.current += remaining
        else if (daysDiff <= 60) aging.days30 += remaining
        else if (daysDiff <= 90) aging.days60 += remaining
        else aging.days90plus += remaining
      }
    })

    return aging
  }

  if (loading) return <div className="card">جاري حساب أعمار الديون...</div>

  // تجميع البيانات لكل الزبائن
  const reportData = customers.map(c => ({
    customer: c,
    aging: calculateAging(c.id)
  })).filter(data => 
    data.aging.current > 0 || data.aging.days30 > 0 || data.aging.days60 > 0 || data.aging.days90plus > 0
  )

  // الإجماليات
  const totals = reportData.reduce((acc, row) => {
    acc.current += row.aging.current
    acc.days30 += row.aging.days30
    acc.days60 += row.aging.days60
    acc.days90plus += row.aging.days90plus
    return acc
  }, { current: 0, days30: 0, days60: 0, days90plus: 0 })

  return (
    <div className="card">
      <h3 style={{ marginBottom: '15px' }}>تقرير أعمار الديون</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '13px' }}>
        يعرض هذا التقرير المبالغ المستحقة على الزبائن، مقسمة حسب مدة التأخير (من تاريخ الفاتورة).
      </p>

      <table>
        <thead>
          <tr>
            <th>الزبون</th>
            <th style={{ color: 'var(--success)' }}>0-30 يوم</th>
            <th style={{ color: '#f59e0b' }}>31-60 يوم</th>
            <th style={{ color: 'var(--danger)' }}>61-90 يوم</th>
            <th style={{ color: '#991b1b' }}>أكثر من 90 يوم</th>
            <th>الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {reportData.map(row => {
            const rowTotal = row.aging.current + row.aging.days30 + row.aging.days60 + row.aging.days90plus
            return (
              <tr key={row.customer.id}>
                <td><strong>{row.customer.name}</strong></td>
                <td style={{ color: row.aging.current > 0 ? 'var(--success)' : 'inherit' }}>{row.aging.current.toLocaleString('ar-LY')} د.ل</td>
                <td style={{ color: row.aging.days30 > 0 ? '#f59e0b' : 'inherit' }}>{row.aging.days30.toLocaleString('ar-LY')} د.ل</td>
                <td style={{ color: row.aging.days60 > 0 ? 'var(--danger)' : 'inherit' }}>{row.aging.days60.toLocaleString('ar-LY')} د.ل</td>
                <td style={{ color: row.aging.days90plus > 0 ? '#991b1b' : 'inherit' }}>{row.aging.days90plus.toLocaleString('ar-LY')} د.ل</td>
                <td style={{ fontWeight: 'bold' }}>{rowTotal.toLocaleString('ar-LY')} د.ل</td>
              </tr>
            )
          })}
          {reportData.length === 0 && <tr><td colSpan="6" style={{ textAlign: 'center' }}>لا توجد ديون مستحقة</td></tr>}
          
          {/* صف الإجماليات */}
          {reportData.length > 0 && (
            <tr style={{ background: 'var(--bg-main)', fontWeight: 'bold' }}>
              <td>الإجمالي العام</td>
              <td>{totals.current.toLocaleString('ar-LY')}</td>
              <td>{totals.days30.toLocaleString('ar-LY')}</td>
              <td>{totals.days60.toLocaleString('ar-LY')}</td>
              <td>{totals.days90plus.toLocaleString('ar-LY')}</td>
              <td style={{ color: 'var(--primary)' }}>
                {(totals.current + totals.days30 + totals.days60 + totals.days90plus).toLocaleString('ar-LY')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
