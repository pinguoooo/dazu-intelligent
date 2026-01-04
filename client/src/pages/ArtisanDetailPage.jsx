import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, User, Star, Activity, Briefcase, Clock, Calendar, CheckCircle2, ListChecks, Edit, Trash2, X, Plus, Tag as TagIcon } from 'lucide-react';
import axios from 'axios';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const ArtisanDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [artisan, setArtisan] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showTagsModal, setShowTagsModal] = useState(false);
    const [allTags, setAllTags] = useState([]);
    const [customTagInput, setCustomTagInput] = useState('');

    const [editForm, setEditForm] = useState({
        name: '',
        level: '石初匠',
        hourly_rate: 20,
        max_load: 10,
        tags: ''
    });

    const fetchData = async () => {
        try {
            const [artisanRes, tasksRes] = await Promise.all([
                axios.get(`${API_BASE}/artisans/${id}`),
                axios.get(`${API_BASE}/artisans/${id}/tasks`)
            ]);
            setArtisan(artisanRes.data);
            setTasks(tasksRes.data);
            setEditForm({
                name: artisanRes.data.name,
                level: artisanRes.data.level,
                hourly_rate: artisanRes.data.hourly_rate,
                max_load: artisanRes.data.max_load,
                tags: artisanRes.data.tags || ''
            });
            setLoading(false);
        } catch (err) {
            console.error('Error fetching data', err);
            setLoading(false);
        }
    };

    const fetchAllTags = async () => {
        try {
            const res = await axios.get(`${API_BASE}/artisans/tags`);
            setAllTags(res.data);
        } catch (err) {
            console.error('Error fetching tags', err);
        }
    };

    useEffect(() => {
        fetchData();
        fetchAllTags();
    }, [id]);

    const handleUpdateArtisan = async () => {
        try {
            await axios.patch(`${API_BASE}/artisans/${id}`, editForm);
            setShowEditModal(false);
            fetchData();
        } catch (err) {
            alert('更新工匠资料失败');
        }
    };

    const handleDeleteArtisan = async () => {
        if (!window.confirm('确定要注销这位工匠吗？如果有正在进行中的任务，请先重新调度。')) return;
        try {
            await axios.delete(`${API_BASE}/artisans/${id}`);
            navigate('/artisans');
        } catch (err) {
            alert(err.response?.data?.error || '删除失败');
        }
    };

    const handleAddGlobalTag = async () => {
        if (!customTagInput.trim()) return;
        try {
            await axios.post(`${API_BASE}/artisans/tags`, { name: customTagInput.trim() });
            setCustomTagInput('');
            fetchAllTags();
        } catch (err) {
            alert('添加标签失败');
        }
    };

    const handleDeleteTag = async (tagName) => {
        if (!window.confirm(`确定要删除标签 "${tagName}" 吗？这不会影响已绑定该标签的工匠。`)) return;
        try {
            await axios.delete(`${API_BASE}/artisans/tags/${tagName}`);
            fetchAllTags();
        } catch (err) {
            alert('删除标签失败');
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>加载中...</div>;
    if (!artisan) return <div style={{ padding: '40px', textAlign: 'center' }}>工匠不存在</div>;

    const loadPercentage = (artisan.current_load / artisan.max_load) * 100;

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <button
                    onClick={() => navigate(-1)}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.9rem' }}
                >
                    <ChevronLeft size={18} /> 返回工匠列表
                </button>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn-secondary" onClick={() => setShowEditModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                        <Edit size={16} /> 编辑资料
                    </button>
                    <button className="btn-secondary" onClick={handleDeleteArtisan} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: '#ff4d4f', borderColor: '#ff4d4f' }}>
                        <Trash2 size={16} /> 注销工匠
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '30px', marginBottom: '40px' }}>
                <div style={{ width: '120px', height: '120px', background: 'linear-gradient(135deg, var(--primary), #b8860b)', borderRadius: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 25px var(--primary-glow)' }}>
                    <User size={60} color="white" />
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <h1 style={{ fontSize: '2.2rem' }}>{artisan.name}</h1>
                        <span style={{ padding: '4px 12px', background: '#fff8e1', color: '#f57f17', border: '1px solid #ffca28', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>{artisan.level}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                        {artisan.tags && artisan.tags.split(',').map(tag => (
                            <span key={tag} style={{ fontSize: '0.8rem', color: '#64748b', background: '#f1f5f9', padding: '2px 12px', borderRadius: '20px' }}>{tag}</span>
                        ))}
                    </div>
                    <div style={{ display: 'flex', gap: '30px', marginTop: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b' }}>
                            <Briefcase size={16} /> 标准时薪: <span style={{ color: 'var(--text-main)', fontWeight: 'bold' }}>¥{artisan.hourly_rate}/h</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 2fr', gap: '30px' }}>
                {/* Left: Load Stats */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="glass-card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                            <Activity size={20} color="var(--primary)" />
                            <h3 style={{ fontSize: '1.2rem' }}>负荷监控</h3>
                        </div>
                        <div style={{ textAlign: 'center', position: 'relative', height: '200px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                            <div style={{ fontSize: '3rem', fontWeight: '800', color: loadPercentage >= 80 ? '#ef4444' : 'var(--primary)' }}>
                                {loadPercentage.toFixed(0)}%
                            </div>
                            <div style={{ color: 'var(--text-muted)' }}>当前资源占用率</div>
                            <div style={{ marginTop: '20px', width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ width: `${loadPercentage}%`, height: '100%', background: loadPercentage >= 80 ? '#ef4444' : 'var(--primary)', transition: 'width 0.5s ease' }}></div>
                            </div>
                            <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                <span>在办订单: {artisan.current_load}</span>
                                <span>最大容量: {artisan.max_load}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right: Task List */}
                <div className="glass-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '15px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <ListChecks size={20} color="var(--primary)" />
                            <h3 style={{ fontSize: '1.2rem' }}>正在处理的任务 ({tasks.length})</h3>
                        </div>
                    </div>

                    {tasks.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px', color: '#94a3b8' }}>
                            <CheckCircle2 size={40} style={{ marginBottom: '10px', opacity: 0.5 }} />
                            <p>暂时没有进行中的任务</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '15px' }}>
                            {tasks.map(task => (
                                <div
                                    key={task.id}
                                    onClick={() => navigate(`/orders/${task.id}`)}
                                    style={{ padding: '15px', borderRadius: '12px', border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', transition: 'all 0.2s' }}
                                    className="search-result-item"
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                        <div style={{ fontWeight: 'bold' }}>{task.spu_name}</div>
                                        <div style={{ fontSize: '0.7rem', background: '#e0e7ff', color: '#4338ca', padding: '2px 8px', borderRadius: '4px' }}>{task.priority || 'NORMAL'}</div>
                                    </div>
                                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{task.sku_name} × {task.quantity}</div>
                                    <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>下单日期: {new Date(task.order_date).toLocaleDateString()}</div>
                                        <div style={{ fontWeight: 'bold', color: 'var(--primary)' }}>¥{task.total_price}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="修改工匠档案" width="480px">
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>工匠姓名</label>
                        <input style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }} placeholder="输入真实姓名" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>职等</label>
                            <select style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }} value={editForm.level} onChange={e => setEditForm({ ...editForm, level: e.target.value })}>
                                <option>石艺师</option><option>巧石工</option><option>石初匠</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>标准时薪</label>
                            <input type="number" style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }} value={editForm.hourly_rate} onChange={e => setEditForm({ ...editForm, hourly_rate: e.target.value })} />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>最大负荷 (订单数)</label>
                        <input type="number" style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }} value={editForm.max_load} onChange={e => setEditForm({ ...editForm, max_load: parseInt(e.target.value) })} />
                    </div>

                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <label style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>特点标签</label>
                            <button
                                onClick={() => setShowTagsModal(true)}
                                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 'bold' }}
                            >
                                管理标签库
                            </button>
                        </div>
                        <div style={{ padding: '15px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                                {editForm.tags.split(',').filter(t => t.trim()).map((tag, idx) => (
                                    <span key={idx} style={{ padding: '4px 10px', background: 'var(--primary)', color: 'white', borderRadius: '6px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        {tag}
                                        <X size={12} style={{ cursor: 'pointer' }} onClick={() => {
                                            const newTags = editForm.tags.split(',').filter(t => t.trim() !== tag.trim()).join(',');
                                            setEditForm({ ...editForm, tags: newTags });
                                        }} />
                                    </span>
                                ))}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '8px' }}>推荐标签：</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                                {allTags.filter(tagName => !editForm.tags.includes(tagName)).map((tagName, idx) => (
                                    <span key={idx} onClick={() => {
                                        const current = editForm.tags.split(',').filter(t => t.trim());
                                        if (!current.includes(tagName)) {
                                            setEditForm({ ...editForm, tags: [...current, tagName].join(',') });
                                        }
                                    }} style={{ padding: '4px 10px', background: 'white', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.75rem', cursor: 'pointer', transition: 'all 0.2s' }}>
                                        + {tagName}
                                    </span>
                                ))}
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <input
                                    style={{ flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '0.85rem' }}
                                    placeholder="自定义标签..."
                                    value={customTagInput}
                                    onChange={e => setCustomTagInput(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                            const t = customTagInput.trim();
                                            if (t) {
                                                const current = editForm.tags.split(',').filter(x => x.trim());
                                                setEditForm({ ...editForm, tags: [...current, t].join(',') });
                                                setCustomTagInput('');
                                            }
                                        }
                                    }}
                                />
                                <button className="btn-secondary" style={{ padding: '0 12px' }} onClick={() => {
                                    const t = customTagInput.trim();
                                    if (t) {
                                        const current = editForm.tags.split(',').filter(x => x.trim());
                                        setEditForm({ ...editForm, tags: [...current, t].join(',') });
                                        setCustomTagInput('');
                                    }
                                }}><Plus size={16} /></button>
                            </div>
                        </div>
                    </div>

                    <button className="btn-primary" onClick={handleUpdateArtisan}>保存修改</button>
                </div>
            </Modal>

            {/* Tags Modal */}
            <Modal isOpen={showTagsModal} onClose={() => setShowTagsModal(false)} title="工匠标签库管理" width="450px">
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <input
                            style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }}
                            placeholder="输入新标签名称..."
                            value={customTagInput}
                            onChange={e => setCustomTagInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleAddGlobalTag()}
                        />
                        <button className="btn-primary" onClick={handleAddGlobalTag} style={{ whiteSpace: 'nowrap' }}>
                            <Plus size={18} /> 添加
                        </button>
                    </div>

                    <div style={{ maxHeight: '300px', overflowY: 'auto', padding: '5px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                            {allTags.length === 0 ? (
                                <div style={{ width: '100%', textAlign: 'center', padding: '20px', color: '#94a3b8' }}>暂无全局标签</div>
                            ) : (
                                allTags.map((tag, idx) => (
                                    <div key={idx} style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        padding: '8px 14px',
                                        background: 'white',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '10px',
                                        fontSize: '0.9rem',
                                        transition: 'all 0.2s'
                                    }}>
                                        <span>{tag}</span>
                                        <X
                                            size={14}
                                            style={{ cursor: 'pointer', color: '#94a3b8' }}
                                            onClick={() => handleDeleteTag(tag)}
                                            onMouseOver={e => e.currentTarget.style.color = '#ff4d4f'}
                                            onMouseOut={e => e.currentTarget.style.color = '#94a3b8'}
                                        />
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default ArtisanDetailPage;
