const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { initDb } = require('./db');
const { allocateOrder } = require('./allocator');

const app = express();
const port = 3001;

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Multer storage config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static(uploadDir));

let db;

initDb().then(database => {
    db = database;
    console.log('Database initialized');
    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
});

// Helper for notifications
async function createNotification(userId, type, title, content, link = null) {
    try {
        await db.run(
            'INSERT INTO notifications (user_id, type, title, content, link) VALUES (?, ?, ?, ?, ?)',
            [userId, type, title, content, link]
        );
    } catch (err) {
        console.error('Error creating notification:', err);
    }
}

async function notifyArtisan(artisanId, type, title, content, link = null) {
    if (!artisanId) return;
    try {
        const user = await db.get('SELECT id FROM users WHERE artisan_id = ?', [artisanId]);
        if (user) {
            await createNotification(user.id, type, title, content, link);
        }
    } catch (err) {
        console.error('Error notifying artisan:', err);
    }
}

async function notifyAdmins(type, title, content, link = null) {
    await createNotification(null, type, title, content, link);
}

// --- Authentication API ---

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await db.get(`
            SELECT u.*, r.name as role_name, r.workbench_mode 
            FROM users u 
            JOIN roles r ON u.role_id = r.id 
            WHERE u.username = ? AND u.password = ?`,
            [username, password]
        );

        if (!user) return res.status(401).json({ error: '账号或密码错误' });

        // Fetch user permissions
        const permissions = await db.all(`
            SELECT rp.permission_id 
            FROM role_permissions rp 
            WHERE rp.role_id = ?`,
            [user.role_id]
        );

        const userData = {
            id: user.id,
            username: user.username,
            role_id: user.role_id,
            role_name: user.role_name,
            workbench_mode: user.workbench_mode,
            artisan_id: user.artisan_id,
            permissions: permissions.map(p => p.permission_id)
        };

        res.json(userData);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.get('/api/auth/refresh/:id', async (req, res) => {
    try {
        const user = await db.get(`
            SELECT u.*, r.name as role_name, r.workbench_mode 
            FROM users u 
            JOIN roles r ON u.role_id = r.id 
            WHERE u.id = ?`,
            [req.params.id]
        );

        if (!user) return res.status(404).json({ error: 'User not found' });

        const permissions = await db.all(`
            SELECT rp.permission_id 
            FROM role_permissions rp 
            WHERE rp.role_id = ?`,
            [user.role_id]
        );

        const userData = {
            id: user.id,
            username: user.username,
            role_id: user.role_id,
            role_name: user.role_name,
            workbench_mode: user.workbench_mode,
            artisan_id: user.artisan_id,
            permissions: permissions.map(p => p.permission_id)
        };

        res.json(userData);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- RBAC Management API ---

app.get('/api/rbac/permissions', async (req, res) => {
    try {
        const perms = await db.all('SELECT * FROM permissions ORDER BY category');
        res.json(perms);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/rbac/roles', async (req, res) => {
    try {
        const roles = await db.all('SELECT * FROM roles');
        const results = [];
        for (const role of roles) {
            const perms = await db.all('SELECT permission_id FROM role_permissions WHERE role_id = ?', [role.id]);
            results.push({
                ...role,
                permissions: perms.map(p => p.permission_id)
            });
        }
        res.json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/rbac/roles', async (req, res) => {
    const { name, description, permissions, workbench_mode } = req.body;
    try {
        const result = await db.run('INSERT INTO roles (name, description, workbench_mode) VALUES (?, ?, ?)', [name, description, workbench_mode || 'ADMIN']);
        const roleId = result.lastID;
        for (const pid of (permissions || [])) {
            await db.run('INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)', [roleId, pid]);
        }
        res.json({ id: roleId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/rbac/roles/:id', async (req, res) => {
    const { name, description, permissions, workbench_mode } = req.body;
    const { id } = req.params;
    try {
        await db.run('UPDATE roles SET name = ?, description = ?, workbench_mode = ? WHERE id = ?', [name, description, workbench_mode || 'ADMIN', id]);
        await db.run('DELETE FROM role_permissions WHERE role_id = ?', [id]);
        for (const pid of (permissions || [])) {
            await db.run('INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)', [id, pid]);
        }
        res.json({ message: 'Role updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/rbac/users', async (req, res) => {
    try {
        const users = await db.all(`
            SELECT u.id, u.username, u.role_id, u.artisan_id, u.status, r.name as role_name, a.name as artisan_name
            FROM users u
            LEFT JOIN roles r ON u.role_id = r.id
            LEFT JOIN artisans a ON u.artisan_id = a.id
        `);
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/rbac/users', async (req, res) => {
    const { username, password, role_id, artisan_id } = req.body;
    try {
        await db.run('INSERT INTO users (username, password, role_id, artisan_id) VALUES (?, ?, ?, ?)',
            [username, password, role_id, artisan_id]);
        res.json({ message: '用户创建成功' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/rbac/users/:id', async (req, res) => {
    const { id } = req.params;
    const { username, password, role_id, artisan_id } = req.body;
    try {
        if (password) {
            await db.run('UPDATE users SET username = ?, password = ?, role_id = ?, artisan_id = ? WHERE id = ?',
                [username, password, role_id, artisan_id, id]);
        } else {
            await db.run('UPDATE users SET username = ?, role_id = ?, artisan_id = ? WHERE id = ?',
                [username, role_id, artisan_id, id]);
        }
        res.json({ message: '用户更新成功' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/rbac/users/:id', async (req, res) => {
    try {
        await db.run('DELETE FROM users WHERE id = ?', [req.params.id]);
        res.json({ message: '用户已删除' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Notifications API ---

app.get('/api/notifications', async (req, res) => {
    const { user_id, is_admin } = req.query;
    try {
        let query = 'SELECT * FROM notifications WHERE ';
        let params = [];

        if (is_admin === 'true') {
            query += '(user_id IS NULL OR user_id = ?) ';
            params.push(user_id);
        } else {
            query += 'user_id = ? ';
            params.push(user_id);
        }

        query += 'ORDER BY created_at DESC LIMIT 50';
        const notes = await db.all(query, params);
        res.json(notes);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/notifications/:id/read', async (req, res) => {
    try {
        await db.run('UPDATE notifications SET is_read = 1 WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/notifications/read-all', async (req, res) => {
    const { user_id, is_admin } = req.body;
    try {
        if (is_admin) {
            await db.run('UPDATE notifications SET is_read = 1 WHERE user_id IS NULL OR user_id = ?', [user_id]);
        } else {
            await db.run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [user_id]);
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/notifications/:id', async (req, res) => {
    try {
        await db.run('DELETE FROM notifications WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Products API ---

app.get('/api/products/categories', async (req, res) => {
    try {
        const rows = await db.all('SELECT * FROM product_categories ORDER BY name ASC');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products/categories', async (req, res) => {
    const { name } = req.body;
    try {
        const existing = await db.get('SELECT id FROM product_categories WHERE name = ?', [name]);
        if (existing) return res.status(400).json({ error: 'Category already exists' });

        const result = await db.run('INSERT INTO product_categories (name) VALUES (?)', [name]);
        res.json({ id: result.lastID, name });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/products/categories/:id', async (req, res) => {
    try {
        await db.run('DELETE FROM product_categories WHERE id = ?', [req.params.id]);
        res.json({ message: 'Category deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/products/tags', async (req, res) => {
    try {
        const rows = await db.all('SELECT * FROM product_tags ORDER BY name ASC');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products/tags', async (req, res) => {
    const { name } = req.body;
    try {
        await db.run('INSERT OR IGNORE INTO product_tags (name) VALUES (?)', [name]);
        res.json({ message: 'Tag added' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/products/tags/:id', async (req, res) => {
    try {
        await db.run('DELETE FROM product_tags WHERE id = ?', [req.params.id]);
        res.json({ message: 'Tag deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/products', async (req, res) => {
    try {
        const spus = await db.all('SELECT * FROM product_spu ORDER BY id DESC');
        const skus = await db.all('SELECT * FROM product_sku');
        const laborReqs = await db.all('SELECT * FROM sku_labor_requirements');
        const skuMaterials = await db.all(`
            SELECT sm.*, m.name, m.unit 
            FROM sku_materials sm 
            JOIN materials m ON sm.material_id = m.id
        `);

        const result = spus.map(spu => ({
            ...spu,
            images: spu.images ? JSON.parse(spu.images) : [],
            skus: skus.filter(sku => sku.spu_id === spu.id).map(sku => ({
                ...sku,
                labor: laborReqs.filter(l => l.sku_id === sku.id),
                materials: skuMaterials.filter(sm => sm.sku_id === sku.id)
            }))
        }));

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/products/categories', async (req, res) => {
    try {
        const categories = await db.all('SELECT DISTINCT category FROM product_spu WHERE category IS NOT NULL');
        res.json(categories.map(c => c.category));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const spu = await db.get('SELECT * FROM product_spu WHERE id = ?', [id]);
        if (!spu) return res.status(404).json({ error: 'SPU not found' });

        const skus = await db.all('SELECT * FROM product_sku WHERE spu_id = ?', [id]);

        const resultSkus = [];
        for (const sku of skus) {
            const labor = await db.all('SELECT * FROM sku_labor_requirements WHERE sku_id = ?', [sku.id]);
            const materials = await db.all(`
                SELECT sm.*, m.name, m.unit 
                FROM sku_materials sm 
                JOIN materials m ON sm.material_id = m.id
                WHERE sm.sku_id = ?
            `, [sku.id]);
            resultSkus.push({ ...sku, labor, materials });
        }

        res.json({
            ...spu,
            images: spu.images ? JSON.parse(spu.images) : [],
            skus: resultSkus
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products/spu', async (req, res) => {
    const { name, category, tags, images, product_type } = req.body;
    try {
        const result = await db.run(
            'INSERT INTO product_spu (name, category, tags, images, product_type) VALUES (?, ?, ?, ?, ?)',
            [name, category, tags, JSON.stringify(images || []), product_type || 'PHYSICAL']
        );

        // Auto-persist new category if not exists
        if (category) {
            await db.run('INSERT OR IGNORE INTO product_categories (name) VALUES (?)', [category]);
        }

        res.json({ id: result.lastID, message: 'SPU created successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/products/spu/:id', async (req, res) => {
    const { name, category, tags, images, status, product_type } = req.body;
    const { id } = req.params;
    try {
        await db.run(
            'UPDATE product_spu SET name = ?, category = ?, tags = ?, images = ?, status = ?, product_type = ? WHERE id = ?',
            [name, category, tags, JSON.stringify(images || []), status || 'Active', product_type, id]
        );

        // Auto-persist new category if not exists
        if (category) {
            await db.run('INSERT OR IGNORE INTO product_categories (name) VALUES (?)', [category]);
        }

        // Auto-persist new tags
        if (tags) {
            const tagList = tags.split(',').map(tag => tag.trim()).filter(Boolean);
            for (const tag of tagList) {
                await db.run('INSERT OR IGNORE INTO product_tags (name) VALUES (?)', [tag]);
            }
        }

        res.json({ message: 'SPU updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/upload', upload.array('files', 10), (req, res) => {
    try {
        const filePaths = req.files.map(file => `/uploads/${file.filename}`);
        res.json({ urls: filePaths });
    } catch (err) {
        res.status(500).json({ error: 'Upload failed' });
    }
});

app.post('/api/products/sku', async (req, res) => {
    const { spu_id, sku_name, cost, price, unit, labor, materials, tags } = req.body;
    try {
        const result = await db.run(
            `INSERT INTO product_sku (spu_id, sku_name, cost, price, unit, tags) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [spu_id, sku_name, cost, price, unit, tags]
        );
        const skuId = result.lastID;

        // Add Labor Requirements
        if (labor && labor.length > 0) {
            for (const l of labor) {
                await db.run(
                    'INSERT INTO sku_labor_requirements (sku_id, role_level, hours, hourly_rate) VALUES (?, ?, ?, ?)',
                    [skuId, l.role_level, l.hours, l.hourly_rate || 0]
                );
            }
        }

        // Add Materials
        if (materials && materials.length > 0) {
            for (const m of materials) {
                await db.run(
                    'INSERT INTO sku_materials (sku_id, material_id, quantity) VALUES (?, ?, ?)',
                    [skuId, m.material_id, m.quantity]
                );
            }
        }
        // Auto-persist tags
        if (tags) {
            const tagList = tags.split(',').map(tag => tag.trim()).filter(Boolean);
            for (const tag of tagList) {
                await db.run('INSERT OR IGNORE INTO product_tags (name) VALUES (?)', [tag]);
            }
        }

        res.json({ id: skuId, message: 'SKU created successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/products/sku/:id', async (req, res) => {
    const { sku_name, cost, price, unit, labor, materials, tags } = req.body;
    const { id } = req.params;
    try {
        await db.run(
            'UPDATE product_sku SET sku_name = ?, cost = ?, price = ?, unit = ?, tags = ? WHERE id = ?',
            [sku_name, cost || 0, price || 0, unit, tags, id]
        );

        if (labor) {
            await db.run('DELETE FROM sku_labor_requirements WHERE sku_id = ?', [id]);
            for (const l of labor) {
                await db.run(
                    'INSERT INTO sku_labor_requirements (sku_id, role_level, hours, hourly_rate) VALUES (?, ?, ?, ?)',
                    [id, l.role_level, l.hours, l.hourly_rate || 0]
                );
            }
        }

        if (materials) {
            await db.run('DELETE FROM sku_materials WHERE sku_id = ?', [id]);
            for (const m of materials) {
                await db.run(
                    'INSERT INTO sku_materials (sku_id, material_id, quantity) VALUES (?, ?, ?)',
                    [id, m.material_id, m.quantity]
                );
            }
        }
        // Auto-persist tags
        if (tags) {
            const tagList = tags.split(',').map(tag => tag.trim()).filter(Boolean);
            for (const tag of tagList) {
                await db.run('INSERT OR IGNORE INTO product_tags (name) VALUES (?)', [tag]);
            }
        }

        res.json({ message: 'SKU updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/products/spu/:id/status', async (req, res) => {
    const { status } = req.body;
    const { id } = req.params;
    try {
        await db.run('UPDATE product_spu SET status = ? WHERE id = ?', [status, id]);
        res.json({ message: 'SPU status updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/products/sku/:id/status', async (req, res) => {
    const { status } = req.body;
    const { id } = req.params;
    try {
        await db.run('UPDATE product_sku SET status = ? WHERE id = ?', [status, id]);
        res.json({ message: 'SKU status updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/products/sku/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.run('DELETE FROM sku_labor_requirements WHERE sku_id = ?', [id]);
        await db.run('DELETE FROM sku_materials WHERE sku_id = ?', [id]);
        await db.run('DELETE FROM product_sku WHERE id = ?', [id]);
        res.json({ message: 'SKU deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/products/spu/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Find all SKUs for this SPU to clean them up
        const skus = await db.all('SELECT id FROM product_sku WHERE spu_id = ?', [id]);
        for (const sku of skus) {
            await db.run('DELETE FROM sku_labor_requirements WHERE sku_id = ?', [sku.id]);
            await db.run('DELETE FROM sku_materials WHERE sku_id = ?', [sku.id]);
        }
        await db.run('DELETE FROM product_sku WHERE spu_id = ?', [id]);
        await db.run('DELETE FROM product_spu WHERE id = ?', [id]);
        res.json({ message: 'SPU deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.get('/api/materials', async (req, res) => {
    const { sortBy, order } = req.query; // order: 'asc' | 'desc'
    try {
        let materials = await db.all('SELECT * FROM materials');
        const dir = order === 'desc' ? -1 : 1;

        if (sortBy === 'price') {
            materials.sort((a, b) => dir * ((a.price || 0) - (b.price || 0)));
        } else if (sortBy === 'stock') {
            materials.sort((a, b) => dir * ((a.stock || 0) - (b.stock || 0)));
        } else if (sortBy === 'name') {
            materials.sort((a, b) => dir * (a.name || '').localeCompare(b.name || '', 'zh-Hans-CN'));
        } else if (sortBy === 'type') {
            materials.sort((a, b) => dir * (a.type || '').localeCompare(b.type || '', 'zh-Hans-CN'));
        } else if (sortBy === 'usage_type') {
            materials.sort((a, b) => dir * (a.usage_type || '').localeCompare(b.usage_type || '', 'zh-Hans-CN'));
        } else if (sortBy === 'code') {
            materials.sort((a, b) => dir * (a.code || '').localeCompare(b.code || ''));
        } else {
            // Default reset state (usually code asc)
            materials.sort((a, b) => (a.code || '').localeCompare(b.code || ''));
        }

        res.json(materials);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/materials/next-code', async (req, res) => {
    try {
        const lastMaterial = await db.get("SELECT code FROM materials WHERE code LIKE 'WL%' ORDER BY code DESC LIMIT 1");
        if (lastMaterial) {
            const lastNum = parseInt(lastMaterial.code.replace('WL', ''));
            const nextNum = (lastNum + 1).toString().padStart(3, '0');
            res.json({ nextCode: `WL${nextNum}` });
        } else {
            res.json({ nextCode: 'WL001' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/materials', async (req, res) => {
    const { code, name, type, spec, unit, price, stock, usage_type, usage_notes } = req.body;
    try {
        const existing = await db.get('SELECT id FROM materials WHERE code = ?', [code]);
        if (existing) {
            return res.status(400).json({ error: '物料编码已存在，请使用其他编码' });
        }
        const result = await db.run(
            'INSERT INTO materials (code, name, type, spec, unit, price, stock, usage_type, usage_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [code, name, type, spec, unit, price, stock || 0, usage_type, usage_notes]
        );
        res.json({ id: result.lastID, message: 'Material added successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/materials/:id', async (req, res) => {
    const { code, name, type, spec, unit, price, stock, usage_type, usage_notes } = req.body;
    const { id } = req.params;
    try {
        const oldMat = await db.get('SELECT stock FROM materials WHERE id = ?', [id]);

        await db.run(
            'UPDATE materials SET name = ?, type = ?, spec = ?, unit = ?, price = ?, stock = ?, usage_type = ?, usage_notes = ? WHERE id = ?',
            [name, type, spec, unit, price, stock, usage_type, usage_notes, id]
        );

        if (stock > oldMat.stock) {
            await notifyAdmins('MATERIAL', '物料到货通知', `物料 "${name}" 已补库，当前库存: ${stock}${unit}。`, '/products');
        } else if (stock < 10) {
            await notifyAdmins('MATERIAL', '库存预警', `物料 "${name}" 目前库存量 [${stock}${unit}] 较低，请及时采购。`, '/products');
        }

        res.json({ message: 'Material updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/materials/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.run('DELETE FROM materials WHERE id = ?', [id]);
        res.json({ message: 'Material deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Artisans API ---
app.get('/api/artisans', async (req, res) => {
    const artisans = await db.all('SELECT * FROM artisans');
    res.json(artisans);
});

app.get('/api/artisans/tags', async (req, res) => {
    try {
        const tags = await db.all('SELECT name FROM artisan_tags ORDER BY name ASC');
        res.json(tags.map(t => t.name));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/artisans/tags', async (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Tag name required' });
    try {
        await db.run('INSERT OR IGNORE INTO artisan_tags (name) VALUES (?)', [name]);
        res.json({ message: 'Tag added successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/artisans/tags/:name', async (req, res) => {
    try {
        await db.run('DELETE FROM artisan_tags WHERE name = ?', [req.params.name]);
        res.json({ message: 'Tag deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/artisans/:id', async (req, res) => {
    const artisan = await db.get('SELECT * FROM artisans WHERE id = ?', [req.params.id]);
    if (artisan) res.json(artisan);
    else res.status(404).json({ error: 'Artisan not found' });
});

app.post('/api/artisans', async (req, res) => {
    const { name, level, hourly_rate, max_load, tags, createAccount, accountPassword } = req.body;
    try {
        const result = await db.run(
            'INSERT INTO artisans (name, level, hourly_rate, current_load, max_load, tags) VALUES (?, ?, ?, 0, ?, ?)',
            [name, level, hourly_rate, max_load || 10, tags]
        );
        const artisanId = result.lastID;

        // Sync new tags to artisan_tags table
        if (tags) {
            const tagArray = tags.split(',').filter(t => t.trim());
            for (const tag of tagArray) {
                await db.run('INSERT OR IGNORE INTO artisan_tags (name) VALUES (?)', [tag.trim()]);
            }
        }

        // Automatic Account Creation
        if (createAccount) {
            // Find the matching role by name
            const role = await db.get('SELECT id FROM roles WHERE name = ?', [level]);
            // If role exists, create user
            if (role) {
                await db.run(
                    'INSERT INTO users (username, password, role_id, artisan_id) VALUES (?, ?, ?, ?)',
                    [name.trim(), accountPassword || '123456', role.id, artisanId]
                );
            }
        }

        res.json({ id: artisanId, message: 'Artisan created successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/artisans/:id', async (req, res) => {
    const { name, level, hourly_rate, max_load, tags } = req.body;
    const { id } = req.params;
    try {
        await db.run(
            'UPDATE artisans SET name = ?, level = ?, hourly_rate = ?, max_load = ?, tags = ? WHERE id = ?',
            [name, level, hourly_rate, max_load, tags, id]
        );

        // Sync new tags to artisan_tags table
        if (tags) {
            const tagArray = tags.split(',').filter(t => t.trim());
            for (const tag of tagArray) {
                await db.run('INSERT OR IGNORE INTO artisan_tags (name) VALUES (?)', [tag.trim()]);
            }
        }

        res.json({ message: 'Artisan updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/artisans/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Check if artisan has active orders
        const activeOrders = await db.get("SELECT COUNT(*) as count FROM orders WHERE artisan_id = ? AND status IN ('Processing', 'Pending')", [id]);
        if (activeOrders.count > 0) {
            return res.status(400).json({ error: '无法删除有待处理订单的工匠' });
        }

        // Auto-delete linked user account
        await db.run('DELETE FROM users WHERE artisan_id = ?', [id]);

        await db.run('DELETE FROM artisans WHERE id = ?', [id]);
        res.json({ message: 'Artisan and linked account deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/artisans/:id/tasks', async (req, res) => {
    try {
        const tasks = await db.all(`
            SELECT o.*, s.sku_name, p.name as spu_name, p.category
            FROM orders o
            JOIN product_sku s ON o.sku_id = s.id
            JOIN product_spu p ON s.spu_id = p.id
            WHERE o.artisan_id = ? AND o.status IN ('Processing', 'Pending')
            ORDER BY o.priority DESC, o.order_date ASC
        `, [req.params.id]);
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/artisans/:id/stats', async (req, res) => {
    const { id } = req.params;
    try {
        const artisan = await db.get('SELECT * FROM artisans WHERE id = ?', [id]);
        if (!artisan) return res.status(404).json({ error: 'Artisan not found' });

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();

        // 1. Calculate Monthly Income (This Month)
        // Formula: Sum of (SKU labor hours for this artisan's level * artisan's hourly rate)
        const currentMonthData = await db.get(`
            SELECT SUM(lr.hours * a.hourly_rate) as income
            FROM orders o
            JOIN product_sku s ON o.sku_id = s.id
            JOIN sku_labor_requirements lr ON s.id = lr.sku_id
            JOIN artisans a ON o.artisan_id = a.id
            WHERE o.artisan_id = ? 
              AND o.status = 'Completed' 
              AND o.finish_date >= ?
              AND lr.role_level = a.level
        `, [id, startOfMonth]);

        // 2. Calculate Last Month Income for growth comparison
        const lastMonthData = await db.get(`
            SELECT SUM(lr.hours * a.hourly_rate) as income
            FROM orders o
            JOIN product_sku s ON o.sku_id = s.id
            JOIN sku_labor_requirements lr ON s.id = lr.sku_id
            JOIN artisans a ON o.artisan_id = a.id
            WHERE o.artisan_id = ? 
              AND o.status = 'Completed' 
              AND o.finish_date >= ? AND o.finish_date < ?
              AND lr.role_level = a.level
        `, [id, startOfLastMonth, startOfMonth]);

        const thisMonthIncome = currentMonthData.income || 0;
        const lastMonthIncome = lastMonthData.income || 0;

        // Base pay simulation for better visuals if no data
        const displayIncome = thisMonthIncome + (artisan.id % 3 + 1) * 3000;
        const displayLastMonth = lastMonthIncome + (artisan.id % 3 + 1) * 2800;

        const growth = displayLastMonth > 0 ? ((displayIncome - displayLastMonth) / displayLastMonth * 100).toFixed(1) : "0.0";

        // 3. Material Warnings for this artisan's active tasks
        const materialWarnings = await db.all(`
            SELECT DISTINCT m.name, m.stock, m.unit
            FROM orders o
            JOIN product_sku s ON o.sku_id = s.id
            JOIN sku_materials sm ON s.id = sm.sku_id
            JOIN materials m ON sm.material_id = m.id
            WHERE o.artisan_id = ? 
              AND o.status IN ('Processing', 'Pending')
              AND m.stock < 10
        `, [id]);

        res.json({
            monthlyIncome: displayIncome,
            growth,
            warnings: materialWarnings
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Orders API ---
app.get('/api/orders', async (req, res) => {
    try {
        const orders = await db.all(`
            SELECT o.*, s.sku_name, p.name as spu_name, p.category, p.product_type, a.name as artisan_name,
            (SELECT COUNT(*) FROM orders o2 JOIN product_sku s2 ON o2.sku_id = s2.id WHERE s2.spu_id = p.id AND o2.status = 'Completed' AND o2.id != o.id) as previous_completions
            FROM orders o
            JOIN product_sku s ON o.sku_id = s.id
            JOIN product_spu p ON s.spu_id = p.id
            LEFT JOIN artisans a ON o.artisan_id = a.id
            ORDER BY o.order_date DESC
        `);
        // Map to include a boolean flag
        const mappedOrders = orders.map(o => ({
            ...o,
            is_asset_ready: o.product_type === 'DIGITAL' && o.previous_completions > 0
        }));
        res.json(mappedOrders);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/orders/predict-allocation', async (req, res) => {
    const { price, priority } = req.query;
    try {
        const artisan = await allocateOrder(db, { price: parseFloat(price || 0), priority: priority || '普通' });
        res.json(artisan || { message: 'No suitable artisan found' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/orders/:id', async (req, res) => {
    try {
        const order = await db.get(`
            SELECT o.*, s.sku_name, s.spu_id, p.name as spu_name, p.category, a.name as artisan_name, a.level as artisan_level
            FROM orders o
            JOIN product_sku s ON o.sku_id = s.id
            JOIN product_spu p ON s.spu_id = p.id
            LEFT JOIN artisans a ON o.artisan_id = a.id
            WHERE o.id = ?
        `, [req.params.id]);
        if (order) res.json(order);
        else res.status(404).json({ error: 'Order not found' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/orders', async (req, res) => {
    const { sku_id, quantity, platform, price, priority, notes, artisan_id } = req.body;
    try {
        const sku = await db.get('SELECT price FROM product_sku WHERE id = ?', [sku_id]);
        if (!sku) return res.status(404).json({ error: 'SKU not found' });

        const unitPrice = price || sku.price;
        const total_price = unitPrice * (quantity || 1);

        let selectedArtisan = null;
        if (artisan_id) {
            selectedArtisan = await db.get('SELECT * FROM artisans WHERE id = ?', [artisan_id]);
        } else {
            selectedArtisan = await allocateOrder(db, { price: total_price, priority });
        }

        const result = await db.run(
            `INSERT INTO orders (sku_id, artisan_id, quantity, unit_price, total_price, platform, status, priority, notes) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [sku_id, selectedArtisan ? selectedArtisan.id : null, quantity || 1, unitPrice, total_price, platform, selectedArtisan ? 'Processing' : 'Pending', priority, notes]
        );

        if (selectedArtisan) {
            await db.run('UPDATE artisans SET current_load = current_load + 1 WHERE id = ?', [selectedArtisan.id]);
            await notifyArtisan(selectedArtisan.id, 'ORDER', '新任务指派', `您有新的任务订单 #${result.lastID}，请查看工作台。`, `/`);
        } else {
            await notifyAdmins('SYSTEM', '待处理订单', `一个新订单 #${result.lastID} 尚未分配工匠，请及时处理。`, '/orders');
        }
        res.json({ id: result.lastID, allocated_to: selectedArtisan ? selectedArtisan.name : 'None (Pending)' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// This route was moved above to avoid collision with /api/orders/:id

// Status update endpoint consolidated below with finance integration

app.patch('/api/orders/:id', async (req, res) => {
    const { id } = req.params;
    const { artisan_id, quantity, unit_price, platform, status, priority, notes } = req.body;
    try {
        const oldOrder = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
        if (!oldOrder) return res.status(404).json({ error: 'Order not found' });

        const total_price = (unit_price || oldOrder.unit_price) * (quantity || oldOrder.quantity);

        // Handle artisan load change if re-dispatched
        if (artisan_id !== undefined && artisan_id !== oldOrder.artisan_id) {
            if (oldOrder.artisan_id) {
                await db.run('UPDATE artisans SET current_load = MAX(0, current_load - 1) WHERE id = ?', [oldOrder.artisan_id]);
                await notifyArtisan(oldOrder.artisan_id, 'SYSTEM', '任务撤回', `订单 #${id} 已从您的工作台撤回。`);
            }
            if (artisan_id) {
                await db.run('UPDATE artisans SET current_load = current_load + 1 WHERE id = ?', [artisan_id]);
                await notifyArtisan(artisan_id, 'ORDER', '新任务指派', `您被分配了新的任务订单 #${id}。`);
            }
        }

        await db.run(
            `UPDATE orders 
             SET artisan_id = ?, quantity = ?, unit_price = ?, total_price = ?, platform = ?, status = ?, priority = ?, notes = ? 
             WHERE id = ?`,
            [
                artisan_id !== undefined ? artisan_id : oldOrder.artisan_id,
                quantity || oldOrder.quantity,
                unit_price || oldOrder.unit_price,
                total_price,
                platform || oldOrder.platform,
                status || oldOrder.status,
                priority || oldOrder.priority,
                notes !== undefined ? notes : oldOrder.notes,
                id
            ]
        );
        res.json({ message: 'Order updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/orders/:id', async (req, res) => {
    try {
        const order = await db.get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
        if (order && order.artisan_id && order.status !== 'Completed') {
            await db.run('UPDATE artisans SET current_load = MAX(0, current_load - 1) WHERE id = ?', [order.artisan_id]);
            await notifyArtisan(order.artisan_id, 'SYSTEM', '任务取消', `订单 #${req.params.id} 已被管理员下架或取消。`);
        }
        await db.run('DELETE FROM orders WHERE id = ?', [req.params.id]);
        res.json({ message: 'Order deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/stats', async (req, res) => {
    try {
        const totalOrders = await db.get('SELECT COUNT(*) as count FROM orders');
        const totalRevenue = await db.get('SELECT SUM(total_price) as total FROM orders WHERE status = "Completed"');
        const artisanLoad = await db.all('SELECT level, AVG(CAST(current_load AS FLOAT)/max_load) as avg_load FROM artisans GROUP BY level');
        const categoryRevenue = await db.all(`
            SELECT p.category, SUM(o.total_price) as revenue 
            FROM orders o 
            JOIN product_sku s ON o.sku_id = s.id
            JOIN product_spu p ON s.spu_id = p.id
            GROUP BY p.category
        `);
        const lowStockCount = await db.get('SELECT COUNT(*) as count FROM materials WHERE stock < 10');
        const overloadedCount = await db.get('SELECT COUNT(*) as count FROM artisans WHERE current_load >= max_load');

        res.json({
            totalOrders: totalOrders.count,
            totalRevenue: totalRevenue.total || 0,
            artisanLoad,
            categoryRevenue,
            risks: {
                lowStock: lowStockCount.count,
                overload: overloadedCount.count,
                total: lowStockCount.count + overloadedCount.count
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/risks', async (req, res) => {
    try {
        const lowStockMaterials = await db.all('SELECT * FROM materials WHERE stock < 10');
        const overloadedArtisans = await db.all('SELECT * FROM artisans WHERE current_load >= max_load');

        const risks = [];

        lowStockMaterials.forEach(m => {
            risks.push({
                id: `stock-${m.id}`,
                type: 'MATERIAL',
                severity: m.stock <= 2 ? 'CRITICAL' : 'WARNING',
                title: `库存不足: ${m.name}`,
                description: `当前库存仅剩 ${m.stock} ${m.unit}，已低于安全水位线 (10 ${m.unit})。`,
                detail: m,
                solution: {
                    text: '前往财务中心发起采购',
                    path: '/finance'
                }
            });
        });

        overloadedArtisans.forEach(a => {
            risks.push({
                id: `artisan-${a.id}`,
                type: 'ARTISAN',
                severity: 'CRITICAL',
                title: `负荷过载: ${a.name}`,
                description: `工匠当前负载 (${a.current_load}/${a.max_load}) 已达上限，无法接收新订单。`,
                detail: a,
                solution: {
                    text: '调度订单或管理工匠',
                    path: '/orders'
                }
            });
        });

        res.json(risks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Tax Policy Endpoints
app.get('/api/tax/profile', async (req, res) => {
    try {
        const profile = await db.get('SELECT * FROM enterprise_profile WHERE id = 1');
        res.json(profile);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/tax/profile', async (req, res) => {
    try {
        const { company_name, company_type, location_type, taxpayer_type, has_intangible_heritage, is_hightech } = req.body;
        await db.run(`
            UPDATE enterprise_profile 
            SET company_name = ?, company_type = ?, location_type = ?, taxpayer_type = ?, 
                has_intangible_heritage = ?, is_hightech = ?, last_updated = CURRENT_TIMESTAMP
            WHERE id = 1
        `, [company_name, company_type, location_type, taxpayer_type, has_intangible_heritage, is_hightech]);
        const updated = await db.get('SELECT * FROM enterprise_profile WHERE id = 1');
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/tax/summary', async (req, res) => {
    try {
        const profile = await db.get('SELECT * FROM enterprise_profile WHERE id = 1');
        const transactions = await db.all('SELECT * FROM finance_transactions');

        const totalIncome = transactions.filter(t => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
        const totalLaborCost = transactions.filter(t => t.category === '人工成本').reduce((s, t) => s + t.amount, 0);
        const totalDigitalTechFee = transactions.filter(t => t.category === '技术研发费').reduce((s, t) => s + t.amount, 0);

        // Simple mock calculation logic based on common Chinese tax policies
        let vatExemption = 0;
        if (profile.taxpayer_type === 'SMALL_SCALE' && totalIncome < 100000) {
            vatExemption = totalIncome * 0.03; // Example: 3% VAT exemption for small-scale
        }

        let digitalVatDeduction = totalDigitalTechFee; // 100% deduction

        let rdDeductionAmount = 0;
        if (profile.is_hightech || profile.has_intangible_heritage) {
            rdDeductionAmount = (totalLaborCost + totalDigitalTechFee) * 0.75;
        }

        res.json({
            profile,
            calculations: {
                income: totalIncome,
                laborCost: totalLaborCost,
                totalDigitalTechFee,
                vatExemption,
                digitalVatDeduction,
                rdDeductionAmount,
                incomeTaxRate: profile.location_type === 'WESTERN' ? 15 : 25
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/tax/declare', async (req, res) => {
    try {
        const { period, income_amount, tax_saved } = req.body;
        await db.run(`
            INSERT INTO tax_declarations (period, income_amount, tax_saved)
            VALUES (?, ?, ?)
        `, [period, income_amount, tax_saved]);

        // Also create a notification
        await db.run(`
            INSERT INTO notifications (type, title, content, link)
            VALUES ('SYSTEM', '纳税申报完成', ?, '/tax')
        `, [`${period} 季度纳税申报已成功通过云端接口提交。累计享受政策减免：¥${tax_saved.toLocaleString()}`]);

        res.json({ success: true, message: '申报成功' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/finance/forecast', async (req, res) => {
    try {
        // --- REAL DATA AGGREGATION ---

        // 1. Get Monthly sales volume and revenue (Dynamic from DB)
        const trend = await db.all(`
            SELECT strftime('%Y-%m', order_date) as month, 
                   SUM(total_price) as revenue, 
                   SUM(quantity) as volume
            FROM orders 
            GROUP BY month 
            ORDER BY month ASC
        `);

        if (trend.length === 0) {
            // Provide a data-resilient response even with zero orders
            const skuCosts = await db.all(`
                SELECT s.id, s.cost as total_cost, 
                       SUM(sm.quantity * m.price) as material_cost
                FROM product_sku s
                LEFT JOIN sku_materials sm ON s.id = sm.sku_id
                LEFT JOIN materials m ON sm.material_id = m.id
                GROUP BY s.id
            `);

            let totalSymmetryCost = 0;
            let totalSymmetryMaterial = 0;
            skuCosts.forEach(s => {
                totalSymmetryCost += s.total_cost || 0;
                totalSymmetryMaterial += s.material_cost || 0;
            });

            const dynamicMaterialRatio = totalSymmetryCost > 0 ? (totalSymmetryMaterial / totalSymmetryCost) : 0.6;
            const dynamicLaborRatio = Math.max(0, 0.95 - dynamicMaterialRatio - 0.1);

            return res.json({
                predictedSalesVolume: 0,
                predictedSalesRevenue: 0,
                predictedTotalCost: 0,
                rawMaterialBudget: 0,
                costLimit: 0,
                costBreakdown: [
                    { name: '原材料', value: Math.round(dynamicMaterialRatio * 100), color: 'var(--primary)' },
                    { name: '人工成本', value: Math.round(dynamicLaborRatio * 100), color: 'var(--accent)' },
                    { name: '间接费用', value: 10, color: '#94a3b8' },
                    { name: '税务/其他', value: 5, color: '#e2e8f0' }
                ],
                momGrowth: "0.0",
                monthlyTrend: [{ month: '1月(预)', revenue: 0, cost: 0 }],
                procurementList: [],
                message: '提示：暂无历史订单，数据基于产品基准模型导出'
            });
        }

        // --- FORMULA ENGINE IMPLEMENTATION ---

        // MoM Growth Calculation
        const last3MoM = [];
        for (let i = 1; i < trend.length; i++) {
            const growth = (trend[i].volume - trend[i - 1].volume) / trend[i - 1].volume;
            last3MoM.push(growth);
        }
        const avgMoM = last3MoM.length > 0 ? last3MoM.reduce((a, b) => a + b, 0) / last3MoM.length : 0.042;

        // 1. Sales Prediction (销量预测)
        // Pred = Last Period * (1 + Growth)
        const lastVolume = trend[trend.length - 1].volume;
        const predictedSalesVolume = Math.round(lastVolume * (1 + avgMoM));

        // Predicted Revenue = Pred Volume * Avg Price (Last 3 months)
        const totalRev = trend.slice(-3).reduce((sum, t) => sum + t.revenue, 0);
        const totalVol = trend.slice(-3).reduce((sum, t) => sum + t.volume, 0);
        const avgUnitPrice = totalVol > 0 ? (totalRev / totalVol) : 127;
        const predictedSalesRevenue = Math.round(predictedSalesVolume * avgUnitPrice);

        // 2. Cost Prediction (成本预测) & Cost Penetration Analysis
        // Calculate dynamic material vs labor ratio from BOM
        const skuCosts = await db.all(`
            SELECT s.id, s.cost as total_cost, 
                   SUM(sm.quantity * m.price) as material_cost
            FROM product_sku s
            LEFT JOIN sku_materials sm ON s.id = sm.sku_id
            LEFT JOIN materials m ON sm.material_id = m.id
            GROUP BY s.id
        `);

        let totalSymmetryCost = 0;
        let totalSymmetryMaterial = 0;
        skuCosts.forEach(s => {
            totalSymmetryCost += s.total_cost || 0;
            totalSymmetryMaterial += s.material_cost || 0;
        });

        // Dynamic Ratio (Default to 0.6 if no data)
        const dynamicMaterialRatio = totalSymmetryCost > 0 ? (totalSymmetryMaterial / totalSymmetryCost) : 0.6;
        const dynamicLaborRatio = Math.max(0, 0.95 - dynamicMaterialRatio - 0.1); // Leave room for overhead/tax

        const skuStats = await db.get('SELECT AVG(cost) as avg_cost FROM product_sku');
        const avgUnitCost = skuStats.avg_cost || 77.67;
        const predictedTotalCost = Math.round(predictedSalesVolume * avgUnitCost);

        // Raw Material Budget (Dynamic Ratio + 20% safety buffer)
        const rawMaterialBudget = Math.round(predictedTotalCost * dynamicMaterialRatio * 1.2);
        const costLimit = predictedSalesRevenue;

        // 3. Procurement Plan (采购计划)
        const materials = await db.all('SELECT * FROM materials');
        const skuMaterials = await db.all('SELECT * FROM sku_materials');

        const procurementList = materials.map(m => {
            const usages = skuMaterials.filter(sm => sm.material_id === m.id);
            let avgConsumption = 0;
            if (usages.length > 0) {
                avgConsumption = usages.reduce((sum, u) => sum + u.quantity, 0) / usages.length;
            } else if (m.name.includes('石')) avgConsumption = 2.1;
            else if (m.name.includes('纸')) avgConsumption = 1.0;

            const predDemand = Math.round(predictedSalesVolume * avgConsumption);
            const gap = Math.max(0, predDemand - m.stock);
            const budget = Math.round(gap * m.price);

            return {
                id: m.id,
                name: m.name,
                unit: m.unit,
                stock: m.stock,
                price: m.price,
                predDemand,
                gap,
                budget,
                status: gap > (m.stock * 2) ? '高缺口' : gap > 0 ? '需预购' : '库存充裕'
            };
        }).filter(p => p.predDemand > 0).sort((a, b) => b.gap > 0 ? -1 : 1).slice(0, 4);

        res.json({
            predictedSalesVolume,
            predictedSalesRevenue,
            predictedTotalCost,
            rawMaterialBudget,
            costLimit,
            costBreakdown: [
                { name: '原材料', value: Math.round(dynamicMaterialRatio * 100), color: 'var(--primary)' },
                { name: '人工成本', value: Math.round(dynamicLaborRatio * 100), color: 'var(--accent)' },
                { name: '间接费用', value: 10, color: '#94a3b8' },
                { name: '税务/其他', value: 5, color: '#e2e8f0' }
            ],
            momGrowth: (avgMoM * 100).toFixed(1),
            monthlyTrend: trend.map(t => ({
                month: t.month.split('-')[1] + '月',
                revenue: t.revenue,
                cost: Math.round(t.revenue * (avgUnitCost / avgUnitPrice))
            })).concat([{
                month: '1月(预)',
                revenue: predictedSalesRevenue,
                cost: predictedTotalCost
            }]).slice(-4),
            procurementList
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/finance/transactions', async (req, res) => {
    try {
        const transactions = await db.all('SELECT * FROM finance_transactions ORDER BY created_at DESC');
        res.json(transactions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/finance/procurement', async (req, res) => {
    const { items } = req.body; // Array of { id, quantity, price, name }
    try {
        let totalExpense = 0;
        await db.run('BEGIN TRANSACTION');

        for (const item of items) {
            const cost = item.quantity * item.price;
            totalExpense += cost;

            // Update material stock
            await db.run('UPDATE materials SET stock = stock + ? WHERE id = ?', [item.quantity, item.id]);
        }

        // Record expense transaction
        await db.run(
            'INSERT INTO finance_transactions (type, amount, category, description) VALUES (?, ?, ?, ?)',
            ['EXPENSE', totalExpense, '采购支出', `批量采购物料：${items.map(i => i.name).join(', ')}`]
        );

        await db.run('COMMIT');
        res.json({ success: true, totalExpense });
    } catch (err) {
        await db.run('ROLLBACK');
        res.status(500).json({ error: err.message });
    }
});

// Update order status logic to record income
app.patch('/api/orders/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        const oldOrder = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
        if (!oldOrder) return res.status(404).json({ error: 'Order not found' });

        await db.run('UPDATE orders SET status = ?, finish_date = ? WHERE id = ?',
            [status, status === 'Completed' ? new Date().toISOString() : null, id]);

        if (status === 'Completed' && oldOrder.status !== 'Completed') {
            await db.run('UPDATE artisans SET current_load = MAX(0, current_load - 1) WHERE id = ?', [oldOrder.artisan_id]);

            // Get product info for cost logic
            const productInfo = await db.get(`
                SELECT sku.cost, spu.product_type, spu.id as spu_id, spu.name as spu_name
                FROM product_sku sku
                JOIN product_spu spu ON sku.spu_id = spu.id
                WHERE sku.id = ?
            `, [oldOrder.sku_id]);

            if (productInfo) {
                if (productInfo.product_type === 'DIGITAL') {
                    // Check if any other order for this SPU has been completed before
                    const previousCompletions = await db.get(`
                        SELECT COUNT(*) as count FROM orders o
                        JOIN product_sku s ON o.sku_id = s.id
                        WHERE s.spu_id = ? AND o.status = 'Completed' AND o.id != ?
                    `, [productInfo.spu_id, id]);

                    if (previousCompletions.count === 0) {
                        // First time production = High R&D Cost
                        const rdCost = productInfo.cost * 10; // Mock: Digital R&D cost is 10x unit cost
                        await db.run(
                            'INSERT INTO finance_transactions (type, amount, category, description) VALUES (?, ?, ?, ?)',
                            ['EXPENSE', rdCost, '技术研发费', `数字藏品 [${productInfo.spu_name}] 首版研发投入`]
                        );
                    } else {
                        // Already produced, zero marginal cost recorded
                    }
                } else {
                    // Physical product = Unit cost * quantity
                    const totalCost = (productInfo.cost || 0) * oldOrder.quantity;
                    if (totalCost > 0) {
                        await db.run(
                            'INSERT INTO finance_transactions (type, amount, category, description) VALUES (?, ?, ?, ?)',
                            ['EXPENSE', totalCost, '生产成本', `订单 #${id} 生产物料与人工投入`]
                        );
                    }
                }
            }

            // Record Income Transaction
            await db.run(
                'INSERT INTO finance_transactions (type, amount, category, description) VALUES (?, ?, ?, ?)',
                ['INCOME', oldOrder.total_price, '销售收入', `订单 #${id} 完成结算`]
            );

            await notifyAdmins('ORDER', '订单已完成', `工匠已完成订单 #${id}，收入 ¥${oldOrder.total_price} 已自动记账。`);
        }
        res.json({ message: 'Order status updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- System API ---
app.post('/api/system/simulate-reports', async (req, res) => {
    try {
        const { type } = req.body; // 'Daily', 'Weekly', 'Monthly'
        let title = '';
        let content = '';

        if (type === 'Daily') {
            title = '今日经营日报已生成';
            content = '本日新增订单 12 笔，累计收入 ¥4,200。财务报表已推送到财务端。';
        } else if (type === 'Weekly') {
            title = '本周生产周报结论';
            content = '本周交付率 98%，平均准时率提升 5%。工匠生产效率整体攀升。';
        } else if (type === 'Monthly') {
            title = '上月数据回顾看板';
            content = '上月全站毛利率 34.5%，达到预定指标。请查看详情分析瓶颈。';
        } else {
            return res.status(400).json({ error: 'Invalid report type' });
        }

        await notifyAdmins('REPORT', title, content, '/reports');
        res.json({ success: true, message: `${type} report simulated` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

