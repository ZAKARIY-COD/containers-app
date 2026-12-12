import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

export default function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  
  // حالة التطبيق
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [containers, setContainers] = useState([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSession(session))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) fetchContainers()
  }, [session])

  const fetchContainers = async () => {
    const { data, error } = await supabase.from('containers').select('*').order('created_at', { ascending: false })
    if (!error) setContainers(data || [])
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        alert('تم إنشاء الحساب!')
        setIsLogin(true)
      }
    } catch (error) {
      setErrorMsg(error.message)
    } finally {
      setLoading(false)
    }
  }

  // إذا لم يكن مسجل الدخول، اعرض شاشة الدخول
  if (!session) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h1>🚢 منظومة الحاويات</h1>
          {errorMsg && <p style={{ color: 'red', marginBottom: '10px' }}>{errorMsg}</p>}
          <form onSubmit={handleAuth}>
            <input type="email" placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'جاري التحميل...' : isLogin ? 'تسجيل الدخول' : 'إنشاء حساب'}
            </button>
          </form>
          <p style={{ marginTop: '15px', cursor: 'pointer', color: '#2563eb' }} onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'ليس لديك حساب؟ سجل الآن' : 'لديك حساب؟ سجل الدخول'}
          </p>
        </div>
      </div>
    )
  }

  // واجهة التطبيق الرئيسية
  return (
    <div className="app-container">
      {/* القائمة الجانبية */}
      <div className="sidebar">
        <h2>🚢 إدارة الحاويات</h2>
        <div className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentPage('dashboard')}>📊 لوحة التحكم</div>
        <div className={`nav-item ${currentPage === 'containers' ? 'active' : ''}`} onClick={() => setCurrentPage('containers')}>📦 الحاويات</div>
        <div className="nav-item">👥 الزبائن</div>
        <div className="nav-item">📈 التقارير</div>
        <button className="logout-btn" onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
      </div>

      {/* المحتوى */}
      <div className="main-content">
        {currentPage === 'dashboard' && (
          <>
            <div className="header">
              <h1>لوحة التحكم</h1>
              <span>مرحباً، {session.user.email}</span>
            </div>
            <div className="card">
              <h3>ملخص سريع</h3>
              <p>إجمالي الحاويات المسجلة: <strong>{containers.length}</strong></p>
            </div>
          </>
        )}

        {currentPage === 'containers' && (
          <>
            <div className="header">
              <h1>سجل الحاويات</h1>
              <button className="btn">➕ استيراد حاوية</button>
            </div>
            <div className="card">
              {containers.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>لا توجد حاويات مسجلة بعد.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>رقم الحاوية</th>
                      <th>التصنيف</th>
                      <th>تاريخ الإضافة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {containers.map(c => (
                      <tr key={c.id}>
                        <td><strong>{c.number}</strong></td>
                        <td>{c.default_category_id || 'غير محدد'}</td>
                        <td>{new Date(c.created_at).toLocaleDateString('ar-LY')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
