import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

export default function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [categories, setCategories] = useState([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      fetchCategories()
    }
  }, [session])

  const fetchCategories = async () => {
    const { data, error } = await supabase.from('categories').select('*')
    if (!error) setCategories(data || [])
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
        alert('تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.')
        setIsLogin(true)
      }
    } catch (error) {
      setErrorMsg(error.message === 'Invalid login credentials' ? 'البريد أو كلمة المرور غير صحيحة' : error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  if (!session) {
    return (
      <div className="container">
        <h1>🚢 منظومة إدارة الحاويات</h1>
        <div className="status" style={{ background: '#e0e7ff', color: '#3730a3' }}>
          يرجى تسجيل الدخول للمتابعة
        </div>
        {errorMsg && <p style={{ color: 'red' }}>{errorMsg}</p>}
        
        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '20px' }}>
          <input 
            type="email" 
            placeholder="البريد الإلكتروني" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
            style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
          />
          <input 
            type="password" 
            placeholder="كلمة المرور" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
            style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
          />
          <button type="submit" disabled={loading} style={{ padding: '10px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '16px' }}>
            {loading ? 'جاري التحميل...' : isLogin ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
          </button>
        </form>
        
        <p style={{ marginTop: '15px', cursor: 'pointer', color: '#2563eb' }} onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? 'ليس لديك حساب؟ سجل الآن' : 'لديك حساب بالفعل؟ سجل الدخول'}
        </p>
      </div>
    )
  }

  return (
    <div className="container">
      <h1>🚢 منظومة إدارة الحاويات</h1>
      <div className="status success">
        مرحباً بك! تم تسجيل الدخول بنجاح ✅
      </div>
      <p>البريد: {session.user.email}</p>
      
      <div style={{ marginTop: '20px', padding: '20px', background: '#f8fafc', borderRadius: '8px', textAlign: 'right' }}>
        <h3>التصنيفات في قاعدة البيانات:</h3>
        {categories.length > 0 ? (
          <ul style={{ paddingRight: '20px' }}>
            {categories.map(cat => (
              <li key={cat.id} style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '24px', marginLeft: '10px' }}>{cat.icon}</span>
                <strong>{cat.name}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p>لا توجد تصنيفات</p>
        )}
      </div>

      <button onClick={handleLogout} style={{ marginTop: '20px', padding: '10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', width: '100%' }}>
        تسجيل الخروج
      </button>
    </div>
  )
}
