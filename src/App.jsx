import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Containers from './pages/Containers'
import Customers from './pages/Customers'
import Reports from './pages/Reports'
import AgingReport from './pages/AgingReport'
import POS from './POS'
import UserManagement from './pages/UserManagement'

export default function App() {
  const [session, setSession] = useState(null)
  const [userPermissions, setUserPermissions] = useState({ is_owner: false, pages: [] })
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
      if (session) fetchUserPermissions(session.user.id)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchUserPermissions(session.user.id)
    })
    return () => subscription.unsubscribe()
  }, [])

  const fetchUserPermissions = async (userId) => {
    const { data } = await supabase.from('profiles').select('role').eq('id', userId).single()
    if (data && data.role) {
      setUserPermissions(data.role)
    } else {
      setUserPermissions({ is_owner: false, pages: ['pos', 'customers'] })
    }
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

  const hasAccess = (page) => {
    if (userPermissions.is_owner) return true;
    return userPermissions.pages?.includes(page) || false;
  }

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="brand">
          <div className="brand-icon">🚢</div>
          <h2>المنظومة</h2>
          {userPermissions.is_owner && <span style={{ fontSize: '10px', color: '#f59e0b' }}>مالك</span>}
        </div>
        
        {hasAccess('dashboard') && <div className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentPage('dashboard')}>📊 لوحة التحكم</div>}
        {hasAccess('containers') && <div className={`nav-item ${currentPage === 'containers' ? 'active' : ''}`} onClick={() => setCurrentPage('containers')}>📦 الحاويات</div>}
        {hasAccess('customers') && <div className={`nav-item ${currentPage === 'customers' ? 'active' : ''}`} onClick={() => setCurrentPage('customers')}>👥 الزبائن</div>}
        {hasAccess('pos') && <div className={`nav-item ${currentPage === 'pos' ? 'active' : ''}`} onClick={() => setCurrentPage('pos')}>🛒 نقطة البيع</div>}
        {hasAccess('invoices') && <div className={`nav-item ${currentPage === 'invoices' ? 'active' : ''}`} onClick={() => setCurrentPage('invoices')}>📄 الفواتير</div>}
        {hasAccess('reports') && <div className={`nav-item ${currentPage === 'reports' ? 'active' : ''}`} onClick={() => setCurrentPage('reports')}>📈 التقارير</div>}
        {hasAccess('aging') && <div className={`nav-item ${currentPage === 'aging' ? 'active' : ''}`} onClick={() => setCurrentPage('aging')}>📊 أعمار الديون</div>}
        {hasAccess('users') && <div className={`nav-item ${currentPage === 'users' ? 'active' : ''}`} onClick={() => setCurrentPage('users')}>⚙️ إدارة المستخدمين</div>}

        <button className="logout-btn" style={{ display: 'block', width: '100%' }} onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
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
            {currentPage === 'users' && 'إدارة المستخدمين'}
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

        {currentPage === 'dashboard' && hasAccess('dashboard') && <Dashboard containers={containers} invoices={invoices} customers={customers} />}
        {currentPage === 'containers' && hasAccess('containers') && <Containers containers={containers} fetchContainers={fetchContainers} fetchAllItems={fetchAllItems} items={allItems} setItems={setAllItems} />}
        {currentPage === 'customers' && hasAccess('customers') && <Customers customers={customers} fetchCustomers={fetchCustomers} />}
        {currentPage === 'pos' && hasAccess('pos') && <POS containers={containers} customers={customers} items={allItems} onSaleComplete={() => { fetchAllItems(); fetchInvoices(); }} />}
        {currentPage === 'reports' && hasAccess('reports') && <Reports containers={containers} />}
        {currentPage === 'aging' && hasAccess('aging') && <AgingReport customers={customers} />}
        {currentPage === 'users' && hasAccess('users') && <UserManagement />}
        
        {currentPage === 'invoices' && hasAccess('invoices') && (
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
