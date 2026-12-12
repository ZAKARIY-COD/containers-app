import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    
    // تحويل اسم المستخدم إلى بريد وهمي
    const email = username.includes('@') ? username : `${username}@myapp.local`

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        onLogin()
      } else {
        // للتسجيل الذاتي (للسماح للمالك الأول فقط)
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        alert('تم إنشاء الحساب! يمكنك الآن تسجيل الدخول.')
        setIsLogin(true)
      }
    } catch (error) {
      setErrorMsg(error.message === 'Invalid login credentials' ? 'اسم المستخدم أو كلمة المرور غير صحيحة' : error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1>🚢 المنظومة</h1>
        {errorMsg && <p style={{ color: 'red', marginBottom: '15px' }}>{errorMsg}</p>}
        <form onSubmit={handleAuth}>
          <input 
            type="text" 
            placeholder="اسم المستخدم (مثال: saleh)" 
            value={username} 
            onChange={e => setUsername(e.target.value)} 
            required 
          />
          <input 
            type="password" 
            placeholder="كلمة المرور" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            required 
          />
          <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? 'جاري التحميل...' : (isLogin ? 'تسجيل الدخول' : 'إنشاء حساب')}
          </button>
        </form>
        <p style={{ marginTop: '20px', cursor: 'pointer', color: 'var(--primary)', fontWeight: 'bold' }} onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? 'حساب جديد؟' : 'لديك حساب؟'}
        </p>
      </div>
    </div>
  )
}
