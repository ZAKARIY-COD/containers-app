import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Containers from './pages/Containers'
import Customers from './pages/Customers'
import Reports from './pages/Reports'
import AgingReport from './pages/AgingReport'
import POS from './POS'

export default function App() {
  const [session, setSession] = useState(null)
  const [userRole, setUserRole] = useState('seller') // الدور الافتراضي
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [darkMode, setDarkMode] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  
  const [containers, setContainers] = useState([])
  const [customers, setCustomers] = useState([])
  const [invoices, setInvoices] = useState([])
  const [allItems, setAllItems] = useState([])

  useEffect(() => {
    if (darkMode) document.body.classList.add('dark-mode')
    else document.body.classList.remove('dark-mode')
  }, [darkMode])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchUserRole(session.user.id)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchUserRole(session.user.id)
    })
    return () => subscription.unsubscribe()
  }, [])

  const fetchUserRole = async (userId) => {
    const { data } = await supabase.from('profiles').select('role').eq('id', userId).single()
    if (data) setUserRole(data.role)
  }

  useEffect(() => {
    if (session) {
      fetchContainers()
      fetchCustomers()
      fetchAllItems()
      fetchInvoices()
    }
  }, [session])

  const fetchContainers = async () => {
    const { data } = await supabase.from('containers').select('*').order('created_at', { ascending: false })
    setContainers(data || [])
  }

  const fetchCustomers = async () => {
    const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false })
    setCustomers(data || [])
  }

  const fetchAllItems = async () => {
    const { data } = await supabase.from('items').select('*')
    setAllItems(data || [])
  }

  const fetchInvoices = async () => {
    const { data } = await supabase.from('invoices').select('*').order('created_at', { ascending: false })
    setInvoices(data || [])
  }

  if (!session) return <Login onLogin={() => {}} />

  // دالة مساعدة للتحقق من الصلاحيات
  const canView = (page) => {
    if (userRole === 'owner') return true;
    if (userRole === 'seller') return ['pos', 'customers'].includes(page);
    if (userRole === 'accountant') return ['dashboard', 'customers', 'invoices', 'reports', 'aging'].includes(page);
    return false;
  }

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="brand">
          <div className="brand-icon">🚢</div>
          <h2>المنظومة</h2>
          <span style={{ fontSize: '10px', color: '#94a3b8' }}>{userRole === 'owner' ? 'مالك' : userRole === 'accountant' ? 'محاسب' : 'بائع'}</span>
        </div>
        
        {canView('dashboard') && <div className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentPage('dashboard')}>📊 لوحة التحكم</div>}
        {canView('containers') && <div className={`nav-item ${currentPage === 'containers' ? 'active' : ''}`} onClick={() => setCurrentPage('containers')}>📦 الحاويات</div>}
        {canView('customers') && <div className={`nav-item ${currentPage === 'customers' ? 'active' : ''}`} onClick={() => setCurrentPage('customers')}>👥 الزبائن</div>}
        {canView('pos') && <div className={`nav-item ${currentPage === 'pos' ? 'active' : ''}`} onClick={() => setCurrentPage('pos')}>🛒 نقطة البيع</div>}
        {canView('invoices') && <div className={`nav-item ${currentPage === 'invoices' ? 'active' : ''}`} onClick={() => setCurrentPage('invoices')}>📄 الفواتير</div>}
        {canView('reports') && <div className={`nav-item ${currentPage === 'reports' ? 'active' : ''}`} onClick={() => setCurrentPage('reports')}>📈 التقارير</div>}
        {canView('aging') && <div className={`nav-item ${currentPage === 'aging' ? 'active' : ''}`} onClick={() => setCurrentPage('aging')}>📊 أعمار الديون</div>}

        <button className="logout-btn" onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
      </div>

      <div className="main-content">
        <div className="top-header">
          <h1>
            {currentPage === 'dashboard' && 'لوحة التحكم'}
            {currentPage === 'containers' && 'الحاويات'}
            {currentPage === 'customers' && 'دليل الزبائن'}
            {currentPage === 'pos' && 'نقطة البيع'}
            {currentPage === 'invoices' && 'سجل الفواتير'}
            {currentPage === 'reports' && 'التقارير'}
            {currentPage === 'aging' && 'تقرير أعمار الديون'}
          </h1>
          <div className="header-actions">
            <div className="search-bar">
              <span>🔍</span>
              <input type="text" placeholder="بحث..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <button className="theme-toggle" onClick={() => setDarkMode(!darkMode)}>
              {darkMode ? '☀️' : '🌙'}
            </button>
          </div>
        </div>

        {currentPage === 'dashboard' && canView('dashboard') && <Dashboard containers={containers} invoices={invoices} customers={customers} />}
        {currentPage === 'containers' && canView('containers') && <Containers containers={containers} fetchContainers={fetchContainers} fetchAllItems={fetchAllItems} items={allItems} setItems={setAllItems} />}
        {currentPage === 'customers' && canView('customers') && <Customers customers={customers} fetchCustomers={fetchCustomers} />}
        {currentPage === 'pos' && canView('pos') && <POS containers={containers} customers={customers} items={allItems} onSaleComplete={() => { fetchAllItems(); fetchInvoices(); }} />}
        {currentPage === 'reports' && canView('reports') && <Reports containers={containers} />}
        {currentPage === 'aging' && canView('aging') && <AgingReport customers={customers} />}
        
        {currentPage === 'invoices' && canView('invoices') && (
          <div className="card">
            <table>
              <thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>الإجمالي</th></tr></thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id}>
                    <td><strong>{inv.number}</strong></td>
                    <td>{new Date(inv.created_at).toLocaleDateString('ar-LY')}</td>
                    <td style={{color: 'var(--success)', fontWeight: 'bold'}}>{inv.total} د.ل</td>
                  </tr>
                ))}
                {invoices.length === 0 && <tr><td colSpan="3" style={{textAlign:'center', color: 'var(--text-muted)'}}>لا توجد فواتير</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
