import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, UserPlus, AlertCircle, CheckCircle2, X, Trash2, Edit, ListChecks, Plus, Tag as TagIcon, Power, Info } from 'lucide-react';
import axios from 'axios';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const ArtisansPage = () => {
    const [artisans, setArtisans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showTasksModal, setShowTasksModal] = useState(false);
    const [showTagsModal, setShowTagsModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentId, setCurrentId] = useState(null);
    const [filterLevel, setFilterLevel] = useState('全部等级');
    const [selectedTasks, setSelectedTasks] = useState([]);
    const [selectedArtisanName, setSelectedArtisanName] = useState('');
    const [allTags, setAllTags] = useState([]);
    const [customTagInput, setCustomTagInput] = useState('');
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: '',
        level: '石初匠',
        hourly_rate: 20,
        max_load: 10,
        tags: '',
        createAccount: true,
        accountPassword: ''
    });

    useEffect(() => {
        fetchArtisans();
        fetchAllTags();
    }, []);

    const fetchAllTags = async () => {
        try {
            const res = await axios.get(`${API_BASE}/artisans/tags`);
            setAllTags(res.data);
        } catch (err) { console.error(err); }
    };

    const fetchArtisans = async () => {
        try {
            const res = await axios.get(`${API_BASE}/artisans`);
            setArtisans(res.data);
            setLoading(false);
        } catch (err) { setLoading(false); }
    };

    const handleOpenModal = (artisan = null) => {
        if (artisan) {
            setEditMode(true);
            setCurrentId(artisan.id);
            setFormData({
                name: artisan.name,
                level: artisan.level,
                hourly_rate: artisan.hourly_rate,
                max_load: artisan.max_load,
                tags: artisan.tags || '',
                createAccount: false,
                accountPassword: ''
            });
        } else {
            setEditMode(false);
            setFormData({
                name: '', level: '石初匠', hourly_rate: 20, max_load: 10, tags: '', createAccount: true, accountPassword: ''
            });
        }
        setShowModal(true);
    };

    const handleSaveArtisan = async () => {
        if (!formData.name) return alert('请输入姓名');
        try {
            if (editMode) {
                await axios.patch(`${API_BASE}/artisans/${currentId}`, formData);
            } else {
                await axios.post(`${API_BASE}/artisans`, formData);
            }
            setShowModal(false);
            fetchArtisans();
        } catch (err) { alert('保存失败'); }
    };

    const handleDeleteArtisan = async (id) => {
        if (!window.confirm('确定要注销并删除该工匠及其系统账号吗？')) return;
        try {
            await axios.delete(`${API_BASE}/artisans/${id}`);
            fetchArtisans();
        } catch (err) { alert(err.response?.data?.error || '删除失败'); }
    };

    const viewTasks = async (artisan) => {
        try {
            const res = await axios.get(`${API_BASE}/artisans/${artisan.id}/tasks`);
            setSelectedTasks(res.data);
            setSelectedArtisanName(artisan.name);
            setShowTasksModal(true);
        } catch (err) {
            alert('获取任务列表失败');
        }
    };

    const handleAddGlobalTag = async () => {
        if (!customTagInput.trim()) return;
        try {
            // We use a dummy artisan update or a direct tag insert if the server supports it.
            // Based on server code, tags are synced during artisan create/update.
            // But if we want a direct management, let's check if we can add a tag.
            // Since there's no direct POST /tags, we might need to add it or use a workaround.
            // Wait, let me check server.js again for a specific tag POST.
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

    const artisanStats = {
        total: artisans.length,
        highLoad: artisans.filter(a => a.current_load / a.max_load >= 0.8).length,
        averageLoad: artisans.length ? (artisans.reduce((sum, a) => sum + (a.current_load / a.max_load), 0) / artisans.length * 100).toFixed(1) : 0
    };

    const filteredArtisans = filterLevel === '全部等级' ? artisans : artisans.filter(a => a.level === filterLevel);

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem', fontWeight: 800 }}>工匠身份与负荷管理</h1>
                    <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>实时监控手艺人产能状态，优化订单调度效率</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn-primary" onClick={() => handleOpenModal()}>
                        <Plus size={18} /> 注册新工匠
                    </button>
                </div>
            </div>

            <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '32px' }}>
                <div className="glass-card" style={{ padding: '24px' }}>
                    <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '8px' }}>在籍工匠总数</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: '800', color: 'var(--primary)' }}>{artisanStats.total}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '8px' }}>涵盖 石艺师 / 巧石工 / 石初匠</div>
                </div>
                <div className="glass-card" style={{ padding: '24px' }}>
                    <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '8px' }}>高负荷预警人数</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: '800', color: artisanStats.highLoad > 0 ? '#ff4d4f' : '#52c41a' }}>{artisanStats.highLoad}</div>
                    <div style={{ fontSize: '0.75rem', color: artisanStats.highLoad > 0 ? '#ff4d4f' : '#52c41a', marginTop: '8px' }}>
                        {artisanStats.highLoad > 0 ? '建议及时协调订单分配' : '全员负荷处于健康区间'}
                    </div>
                </div>
                <div className="glass-card" style={{ padding: '24px' }}>
                    <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '8px' }}>总体负荷水平</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: '800', color: 'var(--primary)' }}>{artisanStats.averageLoad}%</div>
                    <div style={{ fontSize: '0.75rem', color: '#52c41a', marginTop: '8px' }}>产能利用处于健康区间</div>
                </div>
            </div>

            <div className="glass-card" style={{ background: 'rgba(255,255,255,0.3)', border: 'none', boxShadow: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>工匠即时状态看板</h3>
                    <select value={filterLevel} onChange={e => setFilterLevel(e.target.value)} style={{ padding: '8px 16px', borderRadius: '10px', border: '1px solid rgba(0,0,0,0.05)', background: 'white', fontSize: '0.9rem' }}>
                        <option>全部等级</option><option>石艺师</option><option>巧石工</option><option>石初匠</option>
                    </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '24px' }}>
                    {filteredArtisans.map(a => (
                        <div key={a.id} className="glass-card" style={{ padding: '24px', background: 'white', border: '1px solid rgba(0,0,0,0.03)', transition: 'all 0.3s' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                                <div style={{ display: 'flex', gap: '16px', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate(`/artisans/${a.id}`)}>
                                    <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'rgba(212, 175, 55, 0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Users size={28} />
                                    </div>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ fontWeight: '800', fontSize: '1.1rem' }}>{a.name}</span>
                                            <span className="tag tag-skilled" style={{ fontSize: '0.65rem', padding: '2px 8px' }}>{a.level}</span>
                                        </div>
                                        <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px' }}>
                                            当前处理中订单: {a.current_load || 0}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>标准时薪</div>
                                    <div style={{ fontWeight: '800', fontSize: '1.2rem', color: 'var(--primary)' }}>¥{a.hourly_rate}</div>
                                </div>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '8px' }}>
                                    <span style={{ color: '#64748b' }}>最大负荷容量: {a.max_load}</span>
                                    <span style={{ fontWeight: 'bold', color: (a.current_load / a.max_load) >= 0.8 ? '#ff4d4f' : '#52c41a' }}>
                                        负荷: {((a.current_load / a.max_load) * 100).toFixed(0)}%
                                    </span>
                                </div>
                                <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                                    <div style={{
                                        width: `${Math.min((a.current_load / a.max_load) * 100, 100)}%`,
                                        height: '100%',
                                        background: (a.current_load / a.max_load) >= 0.8 ? 'linear-gradient(90deg, #ff4d4f, #ff7875)' : 'linear-gradient(90deg, #52c41a, #95de64)',
                                        transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)'
                                    }}></div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '20px', minHeight: '26px' }}>
                                {(a.tags || '雕刻, 创意派').split(',').map((tag, idx) => (
                                    <span key={idx} style={{ fontSize: '0.7rem', padding: '4px 10px', background: '#f8f9fa', color: '#64748b', borderRadius: '6px', border: '1px solid #edf2f7' }}>
                                        {tag.trim()}
                                    </span>
                                ))}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
                                <button onClick={() => viewTasks(a)} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <ListChecks size={18} /> 调度明细
                                </button>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <button onClick={() => handleOpenModal(a)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', transition: 'color 0.2s' }} onMouseOver={e => e.currentTarget.style.color = 'var(--primary)'} onMouseOut={e => e.currentTarget.style.color = '#94a3b8'}><Edit size={18} /></button>
                                    <button onClick={() => handleDeleteArtisan(a.id)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', transition: 'color 0.2s' }} onMouseOver={e => e.currentTarget.style.color = '#ff4d4f'} onMouseOut={e => e.currentTarget.style.color = '#94a3b8'}><Trash2 size={18} /></button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Artisan Modal */}
            <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editMode ? "修改工匠档案" : "注册新工匠"} width="480px">
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>工匠姓名</label>
                        <input style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }} placeholder="输入真实姓名" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>职等</label>
                            <select style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }} value={formData.level} onChange={e => setFormData({ ...formData, level: e.target.value })}>
                                <option>石艺师</option><option>巧石工</option><option>石初匠</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>标准时薪</label>
                            <input type="number" style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }} value={formData.hourly_rate} onChange={e => setFormData({ ...formData, hourly_rate: e.target.value })} />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>最大负荷 (订单数)</label>
                        <input type="number" style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: 'white' }} value={formData.max_load} onChange={e => setFormData({ ...formData, max_load: parseInt(e.target.value) })} />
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
                                {formData.tags.split(',').filter(t => t.trim()).map((tag, idx) => (
                                    <span key={idx} style={{ padding: '4px 10px', background: 'var(--primary)', color: 'white', borderRadius: '6px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        {tag}
                                        <X size={12} style={{ cursor: 'pointer' }} onClick={() => {
                                            const newTags = formData.tags.split(',').filter(t => t.trim() !== tag.trim()).join(',');
                                            setFormData({ ...formData, tags: newTags });
                                        }} />
                                    </span>
                                ))}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '8px' }}>推荐标签：</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                                {allTags.filter(tagName => !formData.tags.includes(tagName)).map((tagName, idx) => (
                                    <span key={idx} onClick={() => {
                                        const current = formData.tags.split(',').filter(t => t.trim());
                                        if (!current.includes(tagName)) {
                                            setFormData({ ...formData, tags: [...current, tagName].join(',') });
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
                                                const current = formData.tags.split(',').filter(x => x.trim());
                                                setFormData({ ...formData, tags: [...current, t].join(',') });
                                                setCustomTagInput('');
                                            }
                                        }
                                    }}
                                />
                                <button className="btn-secondary" style={{ padding: '0 12px' }} onClick={() => {
                                    const t = customTagInput.trim();
                                    if (t) {
                                        const current = formData.tags.split(',').filter(x => x.trim());
                                        setFormData({ ...formData, tags: [...current, t].join(',') });
                                        setCustomTagInput('');
                                    }
                                }}><Plus size={16} /></button>
                            </div>
                        </div>
                    </div>

                    {!editMode && (
                        <div style={{ padding: '15px', background: 'rgba(212,175,55,0.05)', borderRadius: '12px', border: '1px solid rgba(212,175,55,0.1)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setFormData({ ...formData, createAccount: !formData.createAccount })}>
                                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                    <div style={{ width: '18px', height: '18px', borderRadius: '4px', border: '2px solid var(--primary)', background: formData.createAccount ? 'var(--primary)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {formData.createAccount && <CheckCircle2 size={12} color="white" />}
                                    </div>
                                    <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>同时开通系统账号</span>
                                </div>
                                <Power size={18} color={formData.createAccount ? 'var(--primary)' : '#94a3b8'} />
                            </div>
                            {formData.createAccount && (
                                <div style={{ marginTop: '12px', display: 'grid', gap: '10px' }}>
                                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}><Info size={14} /> 登录名默认设为工匠姓名：<strong>{formData.name || '--'}</strong></div>
                                    <input type="password" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', background: 'white' }} placeholder="预设初始密码 (默认 123456)" value={formData.accountPassword} onChange={e => setFormData({ ...formData, accountPassword: e.target.value })} />
                                </div>
                            )}
                        </div>
                    )}
                    <button className="btn-primary" onClick={handleSaveArtisan}>{editMode ? '保存修改' : '确认并注册'}</button>
                </div>
            </Modal>

            {/* Tasks Modal */}
            <Modal isOpen={showTasksModal} onClose={() => setShowTasksModal(false)} title={`${selectedArtisanName} - 调度明细`} width="700px">
                <div style={{ display: 'grid', gap: '15px' }}>
                    {selectedTasks.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>当前暂无正在处理的任务</div>
                    ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid #eee', textAlign: 'left' }}>
                                    <th style={{ padding: '12px' }}>订单号</th>
                                    <th>产品 / 型号</th>
                                    <th>优先级</th>
                                    <th>下单日期</th>
                                </tr>
                            </thead>
                            <tbody>
                                {selectedTasks.map(t => (
                                    <tr key={t.id} style={{ borderBottom: '1px solid #fafafa' }}>
                                        <td style={{ padding: '12px', fontWeight: 'bold' }}>#{t.id}</td>
                                        <td>
                                            <div style={{ fontSize: '0.9rem' }}>{t.spu_name}</div>
                                            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t.sku_name}</div>
                                        </td>
                                        <td>
                                            <span className="tag" style={{ background: t.priority === '紧急' ? 'rgba(255,77,79,0.1)' : 'rgba(0,0,0,0.05)', color: t.priority === '紧急' ? '#ff4d4f' : '#64748b' }}>
                                                {t.priority}
                                            </span>
                                        </td>
                                        <td style={{ fontSize: '0.85rem', color: '#64748b' }}>{new Date(t.order_date).toLocaleDateString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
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

export default ArtisansPage;
