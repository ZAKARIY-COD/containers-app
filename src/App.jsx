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
  
  // حالة نموذج استيراد الحاوية
  const [showModal, setShowModal] = useState(false)
  const [newContainer, setNewContainer] = useState({ number: '', shipping: 0, customs: 0, transport: 0 })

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

  // دالة حفظ الحاوية في قاعدة البيانات
  const saveContainer = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { error } = await supabase.from('containers').insert([
        {
          number: newContainer.number,
          shipping_cost: Number(newContainer.shipping),
          customs_cost: Number(newContainer.customs),
          transport_cost: Number(newContainer.transport),
          tenant_id: '00000000-0000-0000-0000-000000000001' // معرّف الشركة
        }
      ])
      if (error) throw error
      
      alert('تم حفظ الحاوية بنجاح!')
      setShowModal(false)
      setNewContainer({ number: '', shipping: 0, customs: 0, transport: 0 }) // تصفير الحقول
      fetchContainers() // تحديث الجدول
    } catch (error) {
      alert('خطأ في الحفظ: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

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

  return (
    <div className="app-container">
      <div className="sidebar">
        <h2>🚢 إدارة الحاويات</h2>
        <div className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentPage('dashboard')}>📊 لوحة التحكم</div>
        <div className={`nav-item ${currentPage === 'containers' ? 'active' : ''}`} onClick={() => setCurrentPage('containers')}>📦 الحاويات</div>
        <div className="nav-item">👥 الزبائن</div>
        <div className="nav-item">📈 التقارير</div>
        <button className="logout-btn" onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
      </div>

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
              <button className="btn" onClick={() => setShowModal(true)}>➕ استيراد حاوية</button>
            </div>
            <div className="card">
              {containers.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>لا توجد حاويات مسجلة بعد. اضغط على "استيراد حاوية" للبدء.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>رقم الحاوية</th>
                      <th>الشحن</th>
                      <th>الجمارك</th>
                      <th>النقل</th>
                      <th>تاريخ الإضافة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {containers.map(c => (
                      <tr key={c.id}>
                        <td><strong>{c.number}</strong></td>
                        <td>{c.shipping_cost} د.ل</td>
                        <td>{c.customs_cost} د.ل</td>
                        <td>{c.transport_cost} د.ل</td>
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

      {/* نموذج استيراد حاوية (Modal) */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '30px', borderRadius: '12px', width: '100%', maxWidth: '500px' }}>
            <h2 style={{ marginBottom: '20px', color: '#16233b' }}>📦 استيراد حاوية جديدة</h2>
            <form onSubmit={saveContainer} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>رقم الحاوية</label>
                <input type="text" required placeholder="مثال: MSCU-7482910" value={newContainer.number} onChange={(e) => setNewContainer({...newContainer, number: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>الشحن</label>
                  <input type="number" required value={newContainer.shipping} onChange={(e) => setNewContainer({...newContainer, shipping: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>الجمارك</label>
                  <input type="number" required value={newContainer.customs} onChange={(e) => setNewContainer({...newContainer, customs: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>النقل</label>
                  <input type="number" required value={newContainer.transport} onChange={(e) => setNewContainer({...newContainer, transport: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" className="btn" style={{ flex: 1 }} disabled={loading}>{loading ? 'جاري الحفظ...' : 'حفظ الحاوية'}</button>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '10px', background: '#e2e8f0', color: '#334155', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>إلغاء</button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  )
}
