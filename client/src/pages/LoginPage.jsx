import React, { useState } from 'react';
import axios from 'axios';
import { User, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

const LoginPage = ({ onLoginSuccess }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await axios.post('http://localhost:3001/api/auth/login', { username, password });
            onLoginSuccess(res.data);
        } catch (err) {
            setError(err.response?.data?.error || '登录失败，请检查网络');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            height: '100vh',
            width: '100vw',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
        }}>
            {/* Background Decorative Elements */}
            <div style={{
                position: 'fixed',
                top: '10%',
                right: '10%',
                width: '300px',
                height: '300px',
                background: 'var(--primary)',
                filter: 'blur(150px)',
                opacity: 0.15,
                borderRadius: '50%'
            }}></div>

            <div className="glass-card animate-in" style={{
                width: '100%',
                maxWidth: '420px',
                padding: '40px',
                background: 'rgba(255, 255, 255, 0.03)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '24px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
            }}>
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <div style={{
                        width: '64px',
                        height: '64px',
                        background: 'linear-gradient(135deg, var(--primary), #b8860b)',
                        borderRadius: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 20px',
                        boxShadow: '0 10px 20px var(--primary-glow)'
                    }}>
                        <ShieldCheck size={32} color="white" />
                    </div>
                    <h1 style={{ color: 'white', fontSize: '1.8rem', fontWeight: 800, marginBottom: '8px' }}>大足石韵工坊</h1>
                    <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>智能文创协同管理系统</p>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ position: 'relative' }}>
                        <User size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                        <input
                            type="text"
                            placeholder="用户名 / 工匠编号"
                            required
                            style={{
                                width: '100%',
                                padding: '14px 14px 14px 44px',
                                background: 'rgba(255, 255, 255, 0.05)',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                borderRadius: '12px',
                                color: 'white',
                                outline: 'none',
                                fontSize: '1rem',
                                transition: 'all 0.3s'
                            }}
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                        />
                    </div>

                    <div style={{ position: 'relative' }}>
                        <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                        <input
                            type="password"
                            placeholder="访问密码"
                            required
                            style={{
                                width: '100%',
                                padding: '14px 14px 14px 44px',
                                background: 'rgba(255, 255, 255, 0.05)',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                borderRadius: '12px',
                                color: 'white',
                                outline: 'none',
                                fontSize: '1rem',
                                transition: 'all 0.3s'
                            }}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                        />
                    </div>

                    {error && (
                        <div style={{ color: '#f87171', fontSize: '0.85rem', textAlign: 'center', background: 'rgba(248, 113, 113, 0.1)', padding: '10px', borderRadius: '8px' }}>
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary"
                        style={{
                            padding: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '10px',
                            fontSize: '1rem',
                            marginTop: '10px'
                        }}
                    >
                        {loading ? '验证中...' : (
                            <>进入系统 <ArrowRight size={20} /></>
                        )}
                    </button>
                </form>

                <div style={{ marginTop: '30px', textAlign: 'center', color: '#475569', fontSize: '0.8rem' }}>
                    © 2025 大足石韵数字文创实验室<br />
                    DAZU STONE RHYTHM LAB
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
