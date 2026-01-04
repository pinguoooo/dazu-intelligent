const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

async function initDb() {
    const db = await open({
        filename: path.join(__dirname, 'dazu.db'),
        driver: sqlite3.Database
    });

    await db.exec(`
        -- SPU (Standard Product Unit)
        CREATE TABLE IF NOT EXISTS product_spu (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT,
            status TEXT DEFAULT 'Active',
            tags TEXT,
            images TEXT,
            product_type TEXT DEFAULT 'PHYSICAL' -- 'PHYSICAL' or 'DIGITAL'
        );

        -- SKU (Stock Keeping Unit)
        CREATE TABLE IF NOT EXISTS product_sku (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            spu_id INTEGER,
            sku_name TEXT, 
            cost REAL DEFAULT 0,
            price REAL DEFAULT 0,
            unit TEXT DEFAULT '件',
            status TEXT DEFAULT 'Listed',
            tags TEXT,
            FOREIGN KEY (spu_id) REFERENCES product_spu (id)
        );

        -- Labor requirements for each SKU (Multiple roles per product)
        CREATE TABLE IF NOT EXISTS sku_labor_requirements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku_id INTEGER,
            role_level TEXT, -- '石艺师', '巧石工', '石初匠'
            hours REAL DEFAULT 0,
            hourly_rate REAL DEFAULT 0,
            FOREIGN KEY (sku_id) REFERENCES product_sku (id)
        );

        CREATE TABLE IF NOT EXISTS materials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT,
            name TEXT,
            type TEXT, 
            spec TEXT,
            unit TEXT,
            price REAL,
            stock REAL DEFAULT 0,
            usage_type TEXT,
            usage_notes TEXT
        );

        CREATE TABLE IF NOT EXISTS sku_materials (
            sku_id INTEGER,
            material_id INTEGER,
            quantity REAL,
            FOREIGN KEY (sku_id) REFERENCES product_sku (id),
            FOREIGN KEY (material_id) REFERENCES materials (id),
            PRIMARY KEY (sku_id, material_id)
        );

        CREATE TABLE IF NOT EXISTS artisans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            level TEXT,
            hourly_rate REAL,
            current_load INTEGER DEFAULT 0,
            max_load INTEGER DEFAULT 10,
            tags TEXT
        );

        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku_id INTEGER,
            artisan_id INTEGER, -- Assigned primary artisan
            quantity INTEGER DEFAULT 1,
            unit_price REAL,
            total_price REAL,
            platform TEXT,
            status TEXT,
            priority TEXT,
            notes TEXT,
            order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            finish_date DATETIME,
            FOREIGN KEY (sku_id) REFERENCES product_sku (id),
            FOREIGN KEY (artisan_id) REFERENCES artisans (id)
        );

        CREATE TABLE IF NOT EXISTS artisan_tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL
        );

        CREATE TABLE IF NOT EXISTS product_categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL
        );

        CREATE TABLE IF NOT EXISTS product_tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL
        );

        -- RBAC System
        CREATE TABLE IF NOT EXISTS permissions (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS roles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            description TEXT,
            workbench_mode TEXT DEFAULT 'ADMIN' -- 'ADMIN' or 'ARTISAN'
        );

        CREATE TABLE IF NOT EXISTS role_permissions (
            role_id INTEGER,
            permission_id TEXT,
            PRIMARY KEY (role_id, permission_id),
            FOREIGN KEY (role_id) REFERENCES roles (id),
            FOREIGN KEY (permission_id) REFERENCES permissions (id)
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role_id INTEGER,
            artisan_id INTEGER, -- Optional: link to artisan for self-view permissions
            status TEXT DEFAULT 'Active',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (role_id) REFERENCES roles (id),
            FOREIGN KEY (artisan_id) REFERENCES artisans (id)
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER, -- NULL means global/system-wide (for admins)
            type TEXT NOT NULL, -- 'ORDER', 'MATERIAL', 'REPORT', 'SYSTEM'
            title TEXT NOT NULL,
            content TEXT,
            is_read INTEGER DEFAULT 0,
            link TEXT, -- Optional path to navigate
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        );

        CREATE TABLE IF NOT EXISTS finance_transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL, -- 'INCOME', 'EXPENSE'
            amount REAL NOT NULL,
            category TEXT, -- '销售收入', '采购支出', '人工成本', '其它'
            description TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS enterprise_profile (
            id INTEGER PRIMARY KEY DEFAULT 1,
            company_name TEXT DEFAULT '大足石韵工坊',
            company_type TEXT DEFAULT 'LIMITED', -- 'LIMITED' (有限公司), 'INDIVIDUAL' (个体工商户)
            location_type TEXT DEFAULT 'WESTERN', -- 'WESTERN', 'OTHER'
            taxpayer_type TEXT DEFAULT 'SMALL_SCALE', -- 'SMALL_SCALE', 'GENERAL'
            has_intangible_heritage INTEGER DEFAULT 1,
            is_hightech INTEGER DEFAULT 1,
            last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS tax_declarations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            period TEXT NOT NULL, -- e.g., '2026-Q1'
            income_amount REAL,
            tax_saved REAL,
            declared_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'COMPLETED'
        );
    `);

    // Seed enterprise profile if empty
    const profile = await db.get('SELECT * FROM enterprise_profile WHERE id = 1');
    if (!profile) {
        await db.run('INSERT INTO enterprise_profile (id, company_name) VALUES (1, "大足石韵工坊")');
    }

    // Seed Permissions
    const initialPermissions = [
        // Menu Visibility
        { id: 'MENU_DASHBOARD', name: '数据概览菜单', category: '菜单导航' },
        { id: 'MENU_ORDERS', name: '订单调度菜单', category: '菜单导航' },
        { id: 'MENU_PRODUCTS', name: '产品物料菜单', category: '菜单导航' },
        { id: 'MENU_ARTISAN', name: '工匠管理菜单', category: '菜单导航' },
        { id: 'MENU_FINANCE', name: '财务采购菜单', category: '菜单导航' },
        { id: 'MENU_TAX', name: '税务政策菜单', category: '菜单导航' },
        { id: 'MENU_SETTINGS', name: '权限设置菜单', category: '菜单导航' },

        // Data Access
        { id: 'ORDER_VIEW_ALL', name: '查看全部订单', category: '订单权限' },
        { id: 'ORDER_VIEW_SELF', name: '仅查看自己订单', category: '订单权限' },
        { id: 'ORDER_EDIT', name: '创建/编辑订单', category: '订单权限' },
        { id: 'FINANCE_READ_GLOBAL', name: '查看全站财务数据', category: '财务权限' },
        { id: 'FINANCE_READ_SELF', name: '仅查看个人工时成本', category: '财务权限' },
        { id: 'TAX_ENTERPRISE_VIEW', name: '查看企业税务总览', category: '税务权限' },
        { id: 'ARTISAN_MANAGE', name: '管理工匠档案', category: '工匠权限' },
        { id: 'MENU_ARTISAN_DASHBOARD', name: '工匠工作台面板', category: '工匠权限' },
        { id: 'PRODUCT_MANAGE', name: '管理产品/物料', category: '产品权限' },
        { id: 'SYSTEM_ADMIN', name: '系统全权限', category: '系统' }
    ];

    for (const p of initialPermissions) {
        await db.run('INSERT OR IGNORE INTO permissions (id, name, category) VALUES (?, ?, ?)', [p.id, p.name, p.category]);
    }

    // Seed Roles & Bind Permissions
    const rolesToSeed = [
        {
            name: '企业管理者',
            perms: initialPermissions.map(p => p.id)
        },
        {
            name: '石艺师',
            perms: ['MENU_DASHBOARD', 'MENU_ORDERS', 'ORDER_VIEW_SELF', 'FINANCE_READ_SELF', 'MENU_TAX', 'TAX_ENTERPRISE_VIEW']
        },
        {
            name: '巧石工',
            perms: ['MENU_DASHBOARD', 'MENU_ORDERS', 'ORDER_VIEW_SELF', 'FINANCE_READ_SELF']
        },
        {
            name: '石初匠',
            perms: ['MENU_DASHBOARD', 'MENU_ORDERS', 'ORDER_VIEW_SELF', 'FINANCE_READ_SELF']
        }
    ];

    for (const r of rolesToSeed) {
        await db.run('INSERT OR IGNORE INTO roles (name) VALUES (?)', [r.name]);
        const role = await db.get('SELECT id FROM roles WHERE name = ?', [r.name]);
        for (const pid of r.perms) {
            await db.run('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)', [role.id, pid]);
        }
    }

    // Create default Admin user
    const adminExists = await db.get('SELECT id FROM users WHERE username = ?', ['admin']);
    if (!adminExists) {
        const managerRole = await db.get('SELECT id FROM roles WHERE name = ?', ['企业管理者']);
        await db.run('INSERT INTO users (username, password, role_id) VALUES (?, ?, ?)', ['admin', 'admin123', managerRole.id]);
    }

    // Migration for artisan_tags seed
    try {
        const tagCount = await db.get('SELECT COUNT(*) as count FROM artisan_tags');
        if (tagCount.count === 0) {
            const initialTags = ['雕刻', '抛光', '细心', '速度快', '老师傅', '高级工', '创意派', '稳重', '效率极高'];
            for (const tag of initialTags) {
                await db.run('INSERT INTO artisan_tags (name) VALUES (?)', [tag]);
            }
        }
    } catch (e) {
        console.error('Migration for tags failed', e);
    }

    // Migration for product_categories seed
    try {
        const catCount = await db.get('SELECT COUNT(*) as count FROM product_categories');
        if (catCount.count === 0) {
            const initialCats = ['石刻复刻', '非遗手作', '文化衍生', '数字文创', '大足文创', '高端礼品'];
            for (const cat of initialCats) {
                await db.run('INSERT INTO product_categories (name) VALUES (?)', [cat]);
            }
        }
    } catch (e) {
        console.error('Migration for categories failed', e);
    }

    // Migration for product_tags seed
    try {
        const tagCount = await db.get('SELECT COUNT(*) as count FROM product_tags');
        if (tagCount.count === 0) {
            const initialTags = ['经典', '热门', '礼品', '非遗', '手工', '爆款', '定制', '文创', '石刻'];
            for (const tag of initialTags) {
                await db.run('INSERT INTO product_tags (name) VALUES (?)', [tag]);
            }
        }
    } catch (e) {
        console.error('Migration for product tags failed', e);
    }

    // Migrations
    try { await db.exec("ALTER TABLE roles ADD COLUMN workbench_mode TEXT DEFAULT 'ADMIN'"); } catch (e) { }

    const materialCols = await db.all('PRAGMA table_info(materials)');
    const hasCode = materialCols.some(c => c.name === 'code');
    if (!hasCode) {
        try {
            await db.exec('ALTER TABLE materials ADD COLUMN code TEXT');
            await db.exec('ALTER TABLE materials ADD COLUMN usage_type TEXT');
            await db.exec('ALTER TABLE materials ADD COLUMN usage_notes TEXT');
        } catch (e) {
            console.error('Migration failed', e);
        }
    }

    try {
        await db.exec('ALTER TABLE product_sku ADD COLUMN tags TEXT');
    } catch (e) { }

    try {
        await db.exec('ALTER TABLE product_spu ADD COLUMN images TEXT'); // JSON array of strings
    } catch (e) { }

    try {
        await db.exec('ALTER TABLE enterprise_profile ADD COLUMN company_type TEXT DEFAULT "LIMITED"');
    } catch (e) { }

    try {
        await db.exec('ALTER TABLE product_spu ADD COLUMN product_type TEXT DEFAULT "PHYSICAL"');
    } catch (e) { }

    // Seed Data
    const materialCount = await db.get('SELECT COUNT(*) as count FROM materials');
    if (materialCount.count <= 4) { // Replace existing default materials or if empty
        await db.run('DELETE FROM materials');
        await db.run('DELETE FROM sku_materials');

        const materialsToSeed = [
            ['WL001', '宣纸', 'Raw', '拓印专用，半生熟', '张', 3.5, 500, '手工技艺类（拓片）', '单张拓片用 1 张'],
            ['WL002', '墨汁', 'Auxiliary', '天然松烟墨', '瓶', 15.0, 50, '手工技艺类（拓片）', '1 瓶可用于 50 张拓片'],
            ['WL003', '青砂石', 'Raw', '雕刻专用，硬度适中', 'kg', 8.0, 200, '手工技艺类（石雕模型、印章、镇纸）', '1 个 10cm 石雕模型用 2kg'],
            ['WL004', '装裱框', 'Auxiliary', '木质，适配拓片尺寸', '个', 8.0, 100, '手工技艺类（装裱款拓片）', '单幅装裱款拓片用 1 个'],
            ['WL005', '黄铜片', 'Raw', '0.3mm 厚，防锈预处理', '片', 10.0, 300, '技艺传承类（书签）', '单张书签用 1 片'],
            ['WL006', '特制红纸', 'Raw', '剪纸专用，韧性强', '张', 2.0, 400, '技艺传承类（窗花）', '1 套窗花用 1 张'],
            ['WL007', '牛皮', 'Raw', '薄款，雕刻适配', '平方分米', 5.0, 150, '技艺传承类（皮影）', '1 套皮影用 2 平方分米'],
            ['WL008', '装裱卡纸', 'Auxiliary', '白色，25cm×25cm', '张', 3.0, 200, '技艺传承类（窗花、皮影）', '1 套窗花 / 皮影用 1 张'],
            ['WL009', '棉布', 'Raw', '刺绣专用，纯色', '平方分米', 2.0, 200, '技艺传承类（刺绣贴片）', '小贴片用 1 平方分米，大贴片用 2 平方分米'],
            ['WL010', '树脂原料', 'Raw', '环保树脂，模具浇筑', 'kg', 12.0, 80, '日常实用类（盲盒）', '1 盒盲盒用 0.5kg'],
            ['WL011', '帆布', 'Raw', '16 安，耐磨', '个', 18.0, 120, '日常实用类（帆布包）', '单肩款 18 元 / 个，双肩款 22 元 / 个'],
            ['WL012', '陶瓷杯胚', 'Raw', '白瓷，无图案', '个', 12.0, 150, '日常实用类（陶瓷杯）', '单只陶瓷杯用 1 个'],
            ['WL013', '不锈钢杯身', 'Raw', '304 材质，300ml', '个', 40.0, 80, '日常实用类（保温杯）', '单只保温杯用 1 个'],
            ['WL014', '金属胚', 'Raw', '钥匙扣专用，锌合金', '个', 5.0, 300, '日常实用类（钥匙扣）', '单只钥匙扣用 1 个'],
            ['WL015', 'PVC 材质', 'Raw', '磁贴专用，防水', '张', 4.0, 250, '日常实用类（冰箱贴）', '单张冰箱贴用 1 张'],
            ['WL016', '印刷油墨', 'Auxiliary', '环保水性墨', '瓶', 10.0, 30, '日常实用类（帆布包、杯类印花）', '1 瓶可印 50 件产品'],
            ['WL017', '包装纸盒', 'Auxiliary', '定制款，适配各产品尺寸', '个', 1.5, 500, '全品类（包装）', '通用包装，1 件产品用 1 个']
        ];

        for (const m of materialsToSeed) {
            await db.run(
                'INSERT INTO materials (code, name, type, spec, unit, price, stock, usage_type, usage_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                m
            );
        }

        const spuCount = await db.get('SELECT COUNT(*) as count FROM product_spu');
        if (spuCount.count === 0) {
            // Seed 1 SPU
            const resSpu1 = await db.run(`INSERT INTO product_spu (name, category, tags) VALUES ('千手观音拓片', '石刻复刻', 'classic,popular')`);
            const spuId1 = resSpu1.lastID;

            // Seed 1 SKU
            const resSku1 = await db.run(`INSERT INTO product_sku (spu_id, sku_name, cost, price, unit) VALUES (?, '精装版 (含框)', 25.5, 120, '套')`, [spuId1]);
            const skuId1 = resSku1.lastID;

            // Seed Labor for SKU1
            await db.run(`INSERT INTO sku_labor_requirements (sku_id, role_level, hours, hourly_rate) VALUES (?, '石艺师', 1, 100)`, [skuId1]);
            await db.run(`INSERT INTO sku_labor_requirements (sku_id, role_level, hours, hourly_rate) VALUES (?, '巧石工', 2, 50)`, [skuId1]);

            // Map materials from seeded IDs
            const mat1 = await db.get('SELECT id FROM materials WHERE code = "WL001"');
            const mat2 = await db.get('SELECT id FROM materials WHERE code = "WL002"');
            const mat4 = await db.get('SELECT id FROM materials WHERE code = "WL004"');

            if (mat1) await db.run(`INSERT INTO sku_materials (sku_id, material_id, quantity) VALUES (?, ?, 1)`, [skuId1, mat1.id]);
            if (mat2) await db.run(`INSERT INTO sku_materials (sku_id, material_id, quantity) VALUES (?, ?, 0.02)`, [skuId1, mat2.id]);
            if (mat4) await db.run(`INSERT INTO sku_materials (sku_id, material_id, quantity) VALUES (?, ?, 1)`, [skuId1, mat4.id]);
        }
    }

    const artisanCount = await db.get('SELECT COUNT(*) as count FROM artisans');
    if (artisanCount.count === 0) {
        await db.run(`INSERT INTO artisans (name, level, hourly_rate, max_load, tags) VALUES 
            ('张师傅', '石艺师', 100, 5, 'master'),
            ('李师傅', '巧石工', 50, 8, 'skilled'),
            ('王小弟', '石初匠', 20, 12, 'apprentice')
        `);
    }

    return db;
}

module.exports = { initDb };
