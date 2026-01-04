import React, { useState, useEffect } from 'react';
import {
    CheckCircle2, Clock, Package, TrendingUp, AlertCircle,
    Truck, CheckSquare, XCircle
} from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

const ArtisanDashboard = ({ user }) => {
    const [artisans, setArtisans] = useState([]);
    const [currentArtisanId, setCurrentArtisanId] = useState(null);
    const [artisanInfo, setArtisanInfo] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ monthlyIncome: 0, growth: '0.0', warnings: [] });

    useEffect(() => {
        if (user?.artisan_id) {
            handleSwitchArtisan(user.artisan_id);
            setLoading(false);
        } else {
            fetchInitialData();
        }
    }, [user]);

    const fetchInitialData = async () => {
        try {
            const res = await axios.get(`${API_BASE}/artisans`);
            setArtisans(res.data);
            const defaultArtisan = res.data.find(a => a.level === '巧石工') || res.data[0];
            if (defaultArtisan) {
                handleSwitchArtisan(defaultArtisan.id);
            }
            setLoading(false);
        } catch (err) {
            console.error('Error fetching artisans', err);
            setLoading(false);
        }
    };

    const handleSwitchArtisan = async (id) => {
        setCurrentArtisanId(id);
        await refreshArtisanData(id);
    };

    const refreshArtisanData = async (id) => {
        try {
            const [infoRes, tasksRes, statsRes] = await Promise.all([
                axios.get(`${API_BASE}/artisans/${id}`),
                axios.get(`${API_BASE}/artisans/${id}/tasks`),
                axios.get(`${API_BASE}/artisans/${id}/stats`)
            ]);
            setArtisanInfo(infoRes.data);
            setTasks(tasksRes.data);
            setStats(statsRes.data);
        } catch (err) {
            console.error('Error refreshing artisan data', err);
        }
    };

    const handleUpdateStatus = async (orderId, newStatus) => {
        try {
            await axios.patch(`${API_BASE}/orders/${orderId}/status`, { status: newStatus });
            refreshArtisanData(currentArtisanId);
        } catch (err) {
            alert('更新失败');
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>资源加载中...</div>;

    return (
        <div className="animate-in">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <h1 style={{ fontSize: '1.8rem' }}>{user.artisan_id ? '我的工匠平台' : '工匠工作台预览'}</h1>
                        {!user.artisan_id && (
                            <select
                                value={currentArtisanId || ''}
                                onChange={(e) => handleSwitchArtisan(parseInt(e.target.value))}
                                style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--glass-border)', background: 'white' }}
                            >
                                {artisans.map(a => <option key={a.id} value={a.id}>{a.level}: {a.name}</option>)}
                            </select>
                        )}
                        {user.artisan_id && (
                            <span className="tag tag-artist" style={{ fontSize: '1rem', padding: '6px 15px' }}>
                                {artisanInfo?.level}: {artisanInfo?.name}
                            </span>
                        )}
                    </div>
                    <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
                        欢迎回来，{user.artisan_id ? artisanInfo?.name : '管理员'}。当前有 {tasks.filter(t => t.status !== 'Completed').length} 项进行中的任务。
                    </p>
                </div>
                {!user.artisan_id && (
                    <button className="btn-secondary" onClick={() => window.location.href = '/'}>
                        返回管理主站
                    </button>
                )}
            </header>

            <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 2fr' }}>
                {/* Left: Load & Stats */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="glass-card stat-card" style={{ borderTop: `4px solid ${artisanInfo?.current_load >= artisanInfo?.max_load ? '#ff4d4f' : '#faad14'}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                            <span className="text-muted">当前工作负载</span>
                            <Clock size={20} color="#faad14" />
                        </div>
                        <div style={{ position: 'relative', height: '12px', background: '#eee', borderRadius: '6px', overflow: 'hidden' }}>
                            <div style={{
                                position: 'absolute',
                                width: `${((artisanInfo?.current_load || 0) / (artisanInfo?.max_load || 1) * 100) || 0}%`,
                                height: '100%',
                                background: (artisanInfo?.current_load || 0) >= (artisanInfo?.max_load || 1) ? '#ff4d4f' : '#faad14',
                                transition: 'width 0.5s ease'
                            }}></div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '0.85rem' }}>
                            <span>{Math.round(((artisanInfo?.current_load || 0) / (artisanInfo?.max_load || 1) * 100) || 0)}% ({artisanInfo?.current_load || 0}/{artisanInfo?.max_load || 0})</span>
                            <span>剩余容量: {Math.max(0, (artisanInfo?.max_load || 0) - (artisanInfo?.current_load || 0))}单</span>
                        </div>
                    </div>

                    <div className="glass-card">
                        <h3 style={{ marginBottom: '15px' }}>本月收入概览</h3>
                        <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--primary)', marginBottom: '5px' }}>¥{stats.monthlyIncome.toLocaleString()}</div>
                        <div style={{ fontSize: '0.85rem', color: parseFloat(stats.growth) >= 0 ? '#52c41a' : '#ff4d4f', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <TrendingUp size={14} style={{ transform: parseFloat(stats.growth) < 0 ? 'rotate(180deg)' : 'none' }} />
                            较上月推测{parseFloat(stats.growth) >= 0 ? '增长' : '下降'} {Math.abs(stats.growth)}%
                        </div>

                        <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(82, 196, 26, 0.05)', borderRadius: '8px', border: '1px dashed #52c41a' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#52c41a', fontSize: '0.9rem', fontWeight: 'bold' }}>
                                <CheckCircle2 size={16} /> 数字化财税利好
                            </div>
                            <p style={{ fontSize: '0.75rem', marginTop: '5px', color: '#2c3e50' }}>
                                您的身份标签符合『非遗工匠人工成本税前加计扣除』政策，季度个税预扣金额将自动降低。
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right: Task Board */}
                <div className="glass-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3>订单任务列表</h3>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <span className="tag" style={{ background: 'rgba(212, 175, 55, 0.1)', color: 'var(--primary)' }}>待处理: {tasks.filter(t => t.status === 'Processing').length}</span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        {tasks.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                <Package size={48} style={{ opacity: 0.2, marginBottom: '10px' }} />
                                <p>当前暂无分配的任务，请等待调度站派发。</p>
                            </div>
                        ) : tasks.map(task => (
                            <div key={task.id} className="glass-card" style={{ padding: '20px', background: 'white', border: '1px solid #f0f0f0', borderLeft: `5px solid ${task.priority === '紧急' ? '#ff4d4f' : 'var(--primary)'}`, transform: 'none' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '45px', height: '45px', background: '#f8f9fa', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Package size={24} color="var(--primary)" />
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 'bold', fontSize: '1.05rem' }}>{task.spu_name}</div>
                                            <div style={{ fontSize: '0.85rem', color: '#666' }}>{task.sku_name}</div>
                                            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                                                <span className="tag" style={{ fontSize: '0.7rem' }}>{task.category}</span>
                                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>#ORD-{task.id}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--primary)' }}>¥{task.total_price}</div>
                                        <div style={{ fontSize: '0.75rem', color: task.priority === '紧急' ? '#ff4d4f' : '#faad14', fontWeight: 'bold' }}>
                                            {task.priority || '普通'}优先级
                                        </div>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                                        <div style={{ fontSize: '0.85rem' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>当前状态: </span>
                                            <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{task.status === 'Processing' ? '制作中' : '待指派'}</span>
                                        </div>
                                        <div style={{ fontSize: '0.85rem' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>接单时间: </span>
                                            <span>{new Date(task.order_date).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button
                                            onClick={() => alert('物料包已配送至工位 A-102')}
                                            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', border: '1px solid var(--primary)', background: 'none', color: 'var(--primary)', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer' }}
                                        >
                                            <Truck size={14} /> 领料追踪
                                        </button>
                                        <button
                                            onClick={() => handleUpdateStatus(task.id, 'Completed')}
                                            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 16px', background: 'var(--primary)', border: 'none', color: 'white', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold', cursor: 'pointer' }}
                                        >
                                            <CheckSquare size={14} /> 完工质检
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {stats.warnings.length > 0 ? (
                        <div style={{ marginTop: '25px', padding: '15px', background: '#fff7e6', border: '1px solid #ffd591', borderRadius: '8px', display: 'flex', gap: '12px' }}>
                            <AlertCircle color="#faad14" size={20} />
                            <div>
                                <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#874d00' }}>智能备料预警</div>
                                <p style={{ fontSize: '0.8rem', color: '#874d00', marginTop: '4px' }}>
                                    系统识别到近期“{stats.warnings.map(w => w.name).join('、')}”消耗加快。为确保后续工作顺利开展，请在完成当前任务后，前往『物料库』自助扫码盘点。
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div style={{ marginTop: '25px', padding: '15px', background: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: '8px', display: 'flex', gap: '12px' }}>
                            <CheckCircle2 color="#52c41a" size={20} />
                            <div>
                                <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#135200' }}>物料状态良好</div>
                                <p style={{ fontSize: '0.8rem', color: '#135200', marginTop: '4px' }}>
                                    当前分配任务所需物料库存充足，暂无短缺风险。
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ArtisanDashboard;
