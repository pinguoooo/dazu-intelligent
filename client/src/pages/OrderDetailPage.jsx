import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, ShoppingBag, Clock, User, Calendar, Tag, FileText, CheckCircle2, AlertCircle, Edit, Trash2, Send, X } from 'lucide-react';
import axios from 'axios';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const OrderDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [artisans, setArtisans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDispatchModal, setShowDispatchModal] = useState(false);

    // Edit form state
    const [editForm, setEditForm] = useState({
        quantity: 1,
        unit_price: 0,
        platform: '',
        priority: '普通',
        notes: '',
        status: 'Pending'
    });

    const fetchData = async () => {
        try {
            const [orderRes, artisansRes] = await Promise.all([
                axios.get(`${API_BASE}/orders/${id}`),
                axios.get(`${API_BASE}/artisans`)
            ]);
            setOrder(orderRes.data);
            setArtisans(artisansRes.data);
            setEditForm({
                quantity: orderRes.data.quantity,
                unit_price: orderRes.data.unit_price,
                platform: orderRes.data.platform,
                priority: orderRes.data.priority,
                notes: orderRes.data.notes || '',
                status: orderRes.data.status
            });
            setLoading(false);
        } catch (err) {
            console.error('Error fetching data', err);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [id]);

    const handleUpdateOrder = async () => {
        try {
            await axios.patch(`${API_BASE}/orders/${id}`, editForm);
            setShowEditModal(false);
            fetchData();
        } catch (err) {
            alert('更新订单失败');
        }
    };

    const handleDeleteOrder = async () => {
        if (!window.confirm('确定要永久删除该订单吗？此操作不可撤销。')) return;
        try {
            await axios.delete(`${API_BASE}/orders/${id}`);
            navigate('/orders');
        } catch (err) {
            alert('删除订单失败');
        }
    };

    const handleReassignArtisan = async (artisanId) => {
        try {
            await axios.patch(`${API_BASE}/orders/${id}`, { artisan_id: artisanId });
            setShowDispatchModal(false);
            fetchData();
        } catch (err) {
            alert('重派工匠失败');
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>加载中...</div>;
    if (!order) return <div style={{ padding: '40px', textAlign: 'center' }}>订单不存在</div>;

    const statusColors = {
        'Pending': { bg: '#fff7ed', text: '#c2410c', icon: <Clock size={16} /> },
        'Processing': { bg: '#eff6ff', text: '#1d4ed8', icon: <Clock size={16} /> },
        'Completed': { bg: '#f0fdf4', text: '#15803d', icon: <CheckCircle2 size={16} /> }
    };

    const currentStatus = statusColors[order.status] || { bg: '#f1f5f9', text: '#475569', icon: <AlertCircle size={16} /> };

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <button
                    onClick={() => navigate(-1)}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.9rem' }}
                >
                    <ChevronLeft size={18} /> 返回
                </button>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn-secondary" onClick={() => setShowDispatchModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                        <Send size={16} /> 重新调度
                    </button>
                    <button className="btn-secondary" onClick={() => setShowEditModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                        <Edit size={16} /> 修改信息
                    </button>
                    <button className="btn-secondary" onClick={handleDeleteOrder} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: '#ff4d4f', borderColor: '#ff4d4f' }}>
                        <Trash2 size={16} /> 删除订单
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '30px' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <h1 style={{ fontSize: '1.8rem' }}>订单详情 #{order.id}</h1>
                        <span style={{
                            padding: '4px 12px',
                            borderRadius: '20px',
                            fontSize: '0.8rem',
                            fontWeight: '600',
                            background: currentStatus.bg,
                            color: currentStatus.text,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            {currentStatus.icon} {order.status}
                        </span>
                    </div>
                    <p style={{ color: 'var(--text-muted)' }}>创建于 {new Date(order.order_date).toLocaleString()}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>¥{order.total_price}</div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{order.quantity} 件 × ¥{order.unit_price}</p>
                </div>
            </div>

            <div className="dashboard-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Product Info */}
                    <div className="glass-card search-result-item" style={{ cursor: 'pointer', transition: 'all 0.3s' }} onClick={() => navigate(`/products/${order.spu_id}`)}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '15px' }}>
                            <ShoppingBag size={20} color="var(--primary)" />
                            <h3 style={{ fontSize: '1.1rem' }}>产品信息</h3>
                        </div>
                        <div style={{ display: 'flex', gap: '20px' }}>
                            <div style={{ width: '80px', height: '80px', background: '#f8fafc', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <ShoppingBag size={32} color="#cbd5e1" />
                            </div>
                            <div>
                                <h4 style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{order.spu_name}</h4>
                                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>型号：{order.sku_name}</p>
                                <span style={{ padding: '2px 8px', background: '#f1f5f9', borderRadius: '4px', fontSize: '0.75rem', color: '#64748b' }}>{order.category}</span>
                            </div>
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="glass-card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '15px' }}>
                            <FileText size={20} color="var(--primary)" />
                            <h3 style={{ fontSize: '1.1rem' }}>备注信息</h3>
                        </div>
                        <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: order.notes ? '#1e293b' : '#94a3b8' }}>
                            {order.notes || '暂无订单备注'}
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Artisan Info */}
                    <div className="glass-card search-result-item" style={{ cursor: 'pointer', transition: 'all 0.3s' }} onClick={() => order.artisan_id && navigate(`/artisans/${order.artisan_id}`)}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '15px' }}>
                            <User size={20} color="var(--primary)" />
                            <h3 style={{ fontSize: '1.1rem' }}>承接人员</h3>
                        </div>
                        {order.artisan_id ? (
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px' }}>
                                    <div style={{ width: '40px', height: '40px', background: 'rgba(212, 175, 55, 0.1)', color: 'var(--primary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                                        {order.artisan_name?.[0]}
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 'bold' }}>{order.artisan_name}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{order.artisan_level}</div>
                                    </div>
                                </div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                                    <span>优先级分配</span>
                                    <span style={{ color: '#4338ca', fontWeight: 'bold' }}>{order.priority || 'NORMAL'}</span>
                                </div>
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>
                                <AlertCircle size={32} style={{ marginBottom: '10px', opacity: 0.5 }} />
                                <p style={{ fontSize: '0.9rem' }}>待系统自动调优分配</p>
                            </div>
                        )}
                    </div>

                    {/* Timeline */}
                    <div className="glass-card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '15px' }}>
                            <Calendar size={20} color="var(--primary)" />
                            <h3 style={{ fontSize: '1.1rem' }}>订单节点</h3>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary)', marginTop: '4px' }}></div>
                                <div>
                                    <div style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>下单时间</div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(order.order_date).toLocaleString()}</div>
                                </div>
                            </div>
                            {order.finish_date && (
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981', marginTop: '4px' }}></div>
                                    <div>
                                        <div style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>交付完毕</div>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(order.finish_date).toLocaleString()}</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Modal */}
            <Modal
                isOpen={showEditModal}
                onClose={() => setShowEditModal(false)}
                title="修改订单信息"
                width="500px"
            >
                <div style={{ display: 'grid', gap: '15px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>数量</label>
                            <input type="number" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={editForm.quantity} onChange={e => setEditForm({ ...editForm, quantity: parseInt(e.target.value) })} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>单价 (¥)</label>
                            <input type="number" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={editForm.unit_price} onChange={e => setEditForm({ ...editForm, unit_price: parseFloat(e.target.value) })} />
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>平台</label>
                            <select style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={editForm.platform} onChange={e => setEditForm({ ...editForm, platform: e.target.value })}>
                                <option>Tmall</option><option>京东</option><option>抖音文创</option><option>大足文化馆线下</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>优先级</label>
                            <select style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={editForm.priority} onChange={e => setEditForm({ ...editForm, priority: e.target.value })}>
                                <option>普通</option><option>紧急</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>状态</label>
                        <select style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }} value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })}>
                            <option value="Pending">待分配 (Pending)</option>
                            <option value="Processing">进行中 (Processing)</option>
                            <option value="Completed">已完成 (Completed)</option>
                        </select>
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>备注</label>
                        <textarea style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', height: '80px' }} value={editForm.notes} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
                    </div>
                    <button className="btn-primary" onClick={handleUpdateOrder} style={{ marginTop: '10px', padding: '12px' }}>保存修改</button>
                </div>
            </Modal>

            {/* Dispatch Modal */}
            <Modal
                isOpen={showDispatchModal}
                onClose={() => setShowDispatchModal(false)}
                title="重新调度工匠"
                width="600px"
            >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div
                        onClick={() => handleReassignArtisan(null)}
                        className="search-result-item"
                        style={{ padding: '15px', borderRadius: '12px', border: '1px solid #e2e8f0', cursor: 'pointer', textAlign: 'center', background: '#f8fafc' }}
                    >
                        <div style={{ fontSize: '0.9rem', color: '#64748b' }}>撤回分配</div>
                        <div style={{ fontWeight: 'bold' }}>设为“待分配”</div>
                    </div>
                    {artisans.map(a => (
                        <div
                            key={a.id}
                            onClick={() => handleReassignArtisan(a.id)}
                            className="search-result-item"
                            style={{ padding: '15px', borderRadius: '12px', border: '1px solid #e2e8f0', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', background: order.artisan_id === a.id ? 'rgba(212, 175, 55, 0.05)' : 'white' }}
                        >
                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(212, 175, 55, 0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                {a.name[0]}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{a.name}</div>
                                <div style={{ fontSize: '0.7rem', color: '#64748b' }}>负荷: {a.current_load}/{a.max_load} | {a.level}</div>
                            </div>
                            {order.artisan_id === a.id && <CheckCircle2 size={16} color="var(--primary)" />}
                        </div>
                    ))}
                </div>
            </Modal>
        </div>
    );
};

export default OrderDetailPage;
