/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * MySQL 数据访问层：连接池、建表、旧数据迁移及业务测试数据初始化。
 */
const yqh_fs = require('fs');
const yqh_path = require('path');
const yqh_crypto = require('crypto');
const yqh_mysql = require('mysql2/promise');
const yqh_config = require('../config');

let yqh_pool;

function yqh_hashPassword(yqh_password, yqh_salt) {
  const yqh_actualSalt = yqh_salt || yqh_crypto.randomBytes(16).toString('hex');
  const yqh_hash = yqh_crypto.scryptSync(String(yqh_password), yqh_actualSalt, 64).toString('hex');
  return { salt: yqh_actualSalt, hash: yqh_hash };
}

function yqh_mapRow(yqh_row) {
  if (!yqh_row) return undefined;
  const yqh_mapped = {};
  Object.keys(yqh_row).forEach(yqh_key => {
    yqh_mapped[yqh_key.startsWith('yqh_') ? yqh_key.slice(4) : yqh_key] = yqh_row[yqh_key];
  });
  return yqh_mapped;
}

const yqh_db = {
  prepare(yqh_sql) {
    return {
      async get(...yqh_args) {
        const [yqh_rows] = await yqh_pool.query(yqh_sql, yqh_args);
        return yqh_mapRow(yqh_rows[0]);
      },
      async all(...yqh_args) {
        const [yqh_rows] = await yqh_pool.query(yqh_sql, yqh_args);
        return yqh_rows.map(yqh_mapRow);
      },
      async run(...yqh_args) {
        const [yqh_result] = await yqh_pool.query(yqh_sql, yqh_args);
        return {
          lastInsertRowid: Number(yqh_result.insertId || 0),
          changes: Number(yqh_result.affectedRows || 0)
        };
      }
    };
  }
};

const yqh_schema = [
  `CREATE TABLE IF NOT EXISTS yqh_users (
    yqh_id INT PRIMARY KEY AUTO_INCREMENT,
    yqh_username VARCHAR(50) NOT NULL UNIQUE,
    yqh_phone VARCHAR(20) UNIQUE,
    yqh_password_hash CHAR(128) NOT NULL,
    yqh_salt CHAR(32) NOT NULL,
    yqh_nickname VARCHAR(50),
    yqh_role VARCHAR(20) NOT NULL DEFAULT 'user',
    yqh_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS yqh_tokens (
    yqh_token CHAR(64) PRIMARY KEY,
    yqh_user_id INT NOT NULL,
    yqh_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    yqh_expires_at DATETIME NOT NULL,
    INDEX yqh_tokens_user_index (yqh_user_id),
    CONSTRAINT yqh_tokens_user_fk FOREIGN KEY (yqh_user_id) REFERENCES yqh_users(yqh_id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS yqh_categories (
    yqh_id INT PRIMARY KEY AUTO_INCREMENT,
    yqh_name VARCHAR(100) NOT NULL,
    yqh_icon VARCHAR(50),
    yqh_description VARCHAR(255),
    yqh_sort INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS yqh_products (
    yqh_id INT PRIMARY KEY AUTO_INCREMENT,
    yqh_title VARCHAR(255) NOT NULL,
    yqh_price DECIMAL(10,2) NOT NULL,
    yqh_origin_price DECIMAL(10,2),
    yqh_sales VARCHAR(50),
    yqh_sales_num INT NOT NULL DEFAULT 0,
    yqh_img VARCHAR(100),
    yqh_tag VARCHAR(100),
    yqh_shop VARCHAR(255),
    yqh_category_id INT,
    yqh_stock INT NOT NULL DEFAULT 999,
    yqh_status TINYINT NOT NULL DEFAULT 1,
    yqh_description TEXT,
    yqh_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX yqh_products_category_index (yqh_category_id),
    CONSTRAINT yqh_products_category_fk FOREIGN KEY (yqh_category_id) REFERENCES yqh_categories(yqh_id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS yqh_orders (
    yqh_id INT PRIMARY KEY AUTO_INCREMENT,
    yqh_order_no VARCHAR(40) NOT NULL UNIQUE,
    yqh_user_id INT,
    yqh_product_id INT,
    yqh_qty INT NOT NULL DEFAULT 1,
    yqh_amount DECIMAL(12,2) NOT NULL,
    yqh_status VARCHAR(30) NOT NULL DEFAULT '已完成',
    yqh_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX yqh_orders_user_index (yqh_user_id),
    INDEX yqh_orders_product_index (yqh_product_id),
    CONSTRAINT yqh_orders_user_fk FOREIGN KEY (yqh_user_id) REFERENCES yqh_users(yqh_id) ON DELETE SET NULL,
    CONSTRAINT yqh_orders_product_fk FOREIGN KEY (yqh_product_id) REFERENCES yqh_products(yqh_id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS yqh_sessions (
    yqh_id VARCHAR(36) PRIMARY KEY,
    yqh_title VARCHAR(100),
    yqh_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    yqh_updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS yqh_messages (
    yqh_id VARCHAR(36) PRIMARY KEY,
    yqh_session_id VARCHAR(36) NOT NULL,
    yqh_role VARCHAR(20) NOT NULL,
    yqh_content TEXT,
    yqh_citations LONGTEXT,
    yqh_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX yqh_messages_session_index (yqh_session_id),
    CONSTRAINT yqh_messages_session_fk FOREIGN KEY (yqh_session_id) REFERENCES yqh_sessions(yqh_id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS yqh_kb_documents (
    yqh_id VARCHAR(36) PRIMARY KEY,
    yqh_name VARCHAR(255) NOT NULL,
    yqh_type VARCHAR(20),
    yqh_size BIGINT DEFAULT 0,
    yqh_chunk_count INT DEFAULT 0,
    yqh_status VARCHAR(20) DEFAULT 'ready',
    yqh_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS yqh_kb_chunks (
    yqh_id VARCHAR(36) PRIMARY KEY,
    yqh_doc_id VARCHAR(36) NOT NULL,
    yqh_doc_name VARCHAR(255),
    yqh_chunk_index INT NOT NULL DEFAULT 0,
    yqh_content MEDIUMTEXT NOT NULL,
    yqh_embedding LONGTEXT,
    INDEX yqh_chunks_document_index (yqh_doc_id),
    CONSTRAINT yqh_chunks_document_fk FOREIGN KEY (yqh_doc_id) REFERENCES yqh_kb_documents(yqh_id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

function yqh_readJson(yqh_file) {
  try { return JSON.parse(yqh_fs.readFileSync(yqh_file, 'utf8')); } catch (yqh_error) { return null; }
}

function yqh_date(yqh_value) {
  const yqh_parsed = yqh_value ? new Date(yqh_value) : new Date();
  return Number.isNaN(yqh_parsed.getTime()) ? new Date() : yqh_parsed;
}

function yqh_salesNumber(yqh_sales) {
  const yqh_number = parseFloat(String(yqh_sales || '0'));
  return Math.round((Number.isNaN(yqh_number) ? 0 : yqh_number) * (String(yqh_sales).includes('万') ? 10000 : 1));
}

async function yqh_count(yqh_table) {
  const yqh_row = await yqh_db.prepare('SELECT COUNT(*) AS n FROM ' + yqh_table).get();
  return Number(yqh_row.n);
}

async function yqh_migrateSqlite() {
  /* yu_* 为旧版 SQLite 中真实存在的历史表名，仅作为迁移来源读取；当前 MySQL 表统一使用 yqh_*。 */
  const yqh_file = yqh_path.join(__dirname, '..', 'data', 'jd.sqlite');
  if (!yqh_fs.existsSync(yqh_file)) return;
  const { DatabaseSync: YqhDatabaseSync } = require('node:sqlite');
  const yqh_legacy = new YqhDatabaseSync(yqh_file, { readOnly: true });
  const yqh_rows = yqh_sql => {
    try { return yqh_legacy.prepare(yqh_sql).all(); } catch (yqh_error) { return []; }
  };
  try {
    if (await yqh_count('yqh_users') === 0) {
      for (const yqh_row of yqh_rows('SELECT * FROM yu_users')) {
        await yqh_db.prepare(`INSERT IGNORE INTO yqh_users
          (yqh_id,yqh_username,yqh_phone,yqh_password_hash,yqh_salt,yqh_nickname,yqh_role,yqh_created_at)
          VALUES (?,?,?,?,?,?,?,?)`).run(yqh_row.id, yqh_row.username, yqh_row.phone, yqh_row.password_hash,
          yqh_row.salt, yqh_row.nickname, yqh_row.role, yqh_date(yqh_row.created_at));
      }
    }
    if (await yqh_count('yqh_categories') === 0) {
      for (const yqh_row of yqh_rows('SELECT * FROM yu_categories')) {
        await yqh_db.prepare(`INSERT IGNORE INTO yqh_categories
          (yqh_id,yqh_name,yqh_icon,yqh_description,yqh_sort) VALUES (?,?,?,?,?)`)
          .run(yqh_row.id, yqh_row.name, yqh_row.icon, yqh_row.description, yqh_row.sort);
      }
    }
    if (await yqh_count('yqh_products') === 0) {
      for (const yqh_row of yqh_rows('SELECT * FROM yu_products')) {
        await yqh_db.prepare(`INSERT IGNORE INTO yqh_products
          (yqh_id,yqh_title,yqh_price,yqh_origin_price,yqh_sales,yqh_sales_num,yqh_img,yqh_tag,yqh_shop,
           yqh_category_id,yqh_stock,yqh_status,yqh_description,yqh_created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(yqh_row.id, yqh_row.title, yqh_row.price,
          yqh_row.origin_price, yqh_row.sales, yqh_row.sales_num, yqh_row.img, yqh_row.tag, yqh_row.shop,
          yqh_row.category_id, yqh_row.stock, yqh_row.status, yqh_row.description, yqh_date(yqh_row.created_at));
      }
    }
    if (await yqh_count('yqh_orders') === 0) {
      for (const yqh_row of yqh_rows('SELECT * FROM yu_orders')) {
        await yqh_db.prepare(`INSERT IGNORE INTO yqh_orders
          (yqh_id,yqh_order_no,yqh_user_id,yqh_product_id,yqh_qty,yqh_amount,yqh_status,yqh_created_at)
          VALUES (?,?,?,?,?,?,?,?)`).run(yqh_row.id, yqh_row.order_no, yqh_row.user_id, yqh_row.product_id,
          yqh_row.qty, yqh_row.amount, yqh_row.status, yqh_date(yqh_row.created_at));
      }
    }
    if (await yqh_count('yqh_sessions') === 0) {
      for (const yqh_row of yqh_rows('SELECT * FROM yu_sessions')) {
        await yqh_db.prepare(`INSERT IGNORE INTO yqh_sessions
          (yqh_id,yqh_title,yqh_created_at,yqh_updated_at) VALUES (?,?,?,?)`)
          .run(yqh_row.id, yqh_row.title, yqh_date(yqh_row.created_at), yqh_date(yqh_row.updated_at));
      }
    }
    if (await yqh_count('yqh_messages') === 0) {
      for (const yqh_row of yqh_rows('SELECT * FROM yu_messages')) {
        await yqh_db.prepare(`INSERT IGNORE INTO yqh_messages
          (yqh_id,yqh_session_id,yqh_role,yqh_content,yqh_citations,yqh_created_at) VALUES (?,?,?,?,?,?)`)
          .run(yqh_row.id, yqh_row.session_id, yqh_row.role, yqh_row.content, yqh_row.citations, yqh_date(yqh_row.created_at));
      }
    }
    if (await yqh_count('yqh_kb_documents') === 0) {
      for (const yqh_row of yqh_rows('SELECT * FROM yu_kb_documents')) {
        await yqh_db.prepare(`INSERT IGNORE INTO yqh_kb_documents
          (yqh_id,yqh_name,yqh_type,yqh_size,yqh_chunk_count,yqh_status,yqh_created_at) VALUES (?,?,?,?,?,?,?)`)
          .run(yqh_row.id, yqh_row.name, yqh_row.type, yqh_row.size, yqh_row.chunk_count, yqh_row.status, yqh_date(yqh_row.created_at));
      }
    }
    if (await yqh_count('yqh_kb_chunks') === 0) {
      for (const yqh_row of yqh_rows('SELECT * FROM yu_kb_chunks')) {
        await yqh_db.prepare(`INSERT IGNORE INTO yqh_kb_chunks
          (yqh_id,yqh_doc_id,yqh_doc_name,yqh_chunk_index,yqh_content,yqh_embedding) VALUES (?,?,?,?,?,?)`)
          .run(yqh_row.id, yqh_row.doc_id, yqh_row.doc_name, yqh_row.chunk_index, yqh_row.content, yqh_row.embedding);
      }
    }
  } finally {
    yqh_legacy.close();
  }
}

async function yqh_seedUsers() {
  const yqh_users = [
    ['admin', '13800000000', '于清华', 'admin', 'admin123'],
    ['demo', '13900000000', '京东用户', 'user', '123456'],
    ['yqh_chen', '13700000001', '陈晨', 'user', '123456'],
    ['yqh_liu', '13700000002', '刘洋', 'user', '123456'],
    ['yqh_wang', '13700000003', '王敏', 'user', '123456'],
    ['yqh_zhao', '13700000004', '赵磊', 'user', '123456'],
    ['yqh_sun', '13700000005', '孙悦', 'user', '123456'],
    ['yqh_zhou', '13700000006', '周宁', 'user', '123456']
  ];
  for (const [yqh_username, yqh_phone, yqh_nickname, yqh_role, yqh_password] of yqh_users) {
    const yqh_exists = await yqh_db.prepare('SELECT yqh_id FROM yqh_users WHERE yqh_username = ? OR yqh_phone = ?').get(yqh_username, yqh_phone);
    if (yqh_exists) continue;
    const yqh_pwd = yqh_hashPassword(yqh_password);
    await yqh_db.prepare(`INSERT INTO yqh_users
      (yqh_username,yqh_phone,yqh_password_hash,yqh_salt,yqh_nickname,yqh_role) VALUES (?,?,?,?,?,?)`)
      .run(yqh_username, yqh_phone, yqh_pwd.hash, yqh_pwd.salt, yqh_nickname, yqh_role);
  }
}

async function yqh_seedCatalog() {
  if (await yqh_count('yqh_categories') === 0) {
    const yqh_json = yqh_readJson(yqh_path.join(__dirname, '..', '..', 'frontend', 'data', 'categories.json'));
    for (const [yqh_index, yqh_item] of ((yqh_json && yqh_json.data) || []).entries()) {
      await yqh_db.prepare('INSERT INTO yqh_categories (yqh_id,yqh_name,yqh_icon,yqh_description,yqh_sort) VALUES (?,?,?,?,?)')
        .run(yqh_item.id, yqh_item.name, yqh_item.icon || '', yqh_item.desc || yqh_item.description || '', yqh_index + 1);
    }
  }
  if (await yqh_count('yqh_products') > 0) return;
  const yqh_categories = await yqh_db.prepare('SELECT yqh_id, yqh_name FROM yqh_categories').all();
  const yqh_categoryId = yqh_name => {
    const yqh_hit = yqh_categories.find(yqh_item => yqh_item.name === yqh_name);
    return yqh_hit ? yqh_hit.id : (yqh_categories[0] ? yqh_categories[0].id : null);
  };
  const yqh_extra = [
    { title: '小米 移动电源 10000mAh 22.5W 快充', price: 89, origin: 129, sales: '6万+', img: 'cube', tag: '国家补贴', shop: '小米京东自营旗舰店', cat: '手机数码' },
    { title: '美的 电热水壶 1.7L 304不锈钢 家用', price: 79, origin: 109, sales: '4万+', img: 'stand', tag: '满99减10', shop: '美的京东自营旗舰店', cat: '家用电器' },
    { title: '乐事 薯片 原味 70g 休闲零食', price: 6.5, origin: 8.9, sales: '30万+', img: 'food', tag: '秒送', shop: '乐事官方旗舰店', cat: '食品生鲜' },
    { title: '帮宝适 纸尿裤 L码 20片 超薄透气', price: 59, origin: 89, sales: '8万+', img: 'tissue-vinda', tag: '母婴专享', shop: '帮宝适京东自营旗舰店', cat: '母婴玩具' },
    { title: '云南白药 牙膏 150g 清新口气', price: 24.9, origin: 32.9, sales: '12万+', img: 'cleanser', tag: '买二送一', shop: '云南白药京东自营旗舰店', cat: '医药健康' },
    { title: '阿迪达斯 男子运动T恤 透气速干', price: 129, origin: 199, sales: '1万+', img: 'tk-clothes', tag: '服饰新品', shop: '阿迪达斯官方旗舰店', cat: '服饰鞋包' },
    { title: '雀巢 咖啡 1+2 原味 30条 盒装', price: 39.9, origin: 49.9, sales: '9万+', img: 'tk-milk', tag: '囤货价', shop: '雀巢京东自营旗舰店', cat: '食品生鲜' }
  ];
  const yqh_json = yqh_readJson(yqh_path.join(__dirname, '..', '..', 'frontend', 'data', 'products.json'));
  const yqh_products = [...((yqh_json && yqh_json.data) || []), ...yqh_extra];
  for (const yqh_item of yqh_products) {
    const yqh_description = `${yqh_item.title}。京东自营正品保障，支持 7 天无理由退货、闪电退款与上门换新；全国大部分地区次日达，满 99 元包邮。规格参数、包装清单与售后说明详见商品详情。`;
    await yqh_db.prepare(`INSERT INTO yqh_products
      (yqh_title,yqh_price,yqh_origin_price,yqh_sales,yqh_sales_num,yqh_img,yqh_tag,yqh_shop,yqh_category_id,yqh_stock,yqh_status,yqh_description)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(yqh_item.title, yqh_item.price, yqh_item.origin, yqh_item.sales,
      yqh_salesNumber(yqh_item.sales), yqh_item.img, yqh_item.tag, yqh_item.shop, yqh_categoryId(yqh_item.cat), 999, 1, yqh_description);
  }
}

async function yqh_seedOrdersAndTokens() {
  if (await yqh_count('yqh_orders') < 8) {
    const yqh_products = await yqh_db.prepare('SELECT yqh_id, yqh_price FROM yqh_products').all();
    const yqh_users = await yqh_db.prepare('SELECT yqh_id FROM yqh_users ORDER BY yqh_id').all();
    for (let yqh_index = 0; yqh_index < 16; yqh_index++) {
      const yqh_product = yqh_products[yqh_index % yqh_products.length];
      const yqh_qty = yqh_index % 3 + 1;
      const yqh_day = new Date(Date.now() - (yqh_index % 7) * 86400000);
      await yqh_db.prepare(`INSERT IGNORE INTO yqh_orders
        (yqh_order_no,yqh_user_id,yqh_product_id,yqh_qty,yqh_amount,yqh_status,yqh_created_at)
        VALUES (?,?,?,?,?,?,?)`).run('YQHSEED' + String(yqh_index + 1).padStart(6, '0'),
        yqh_users[yqh_index % yqh_users.length].id, yqh_product.id, yqh_qty,
        Number((yqh_product.price * yqh_qty).toFixed(2)), '已完成', yqh_day);
    }
  }
  const yqh_users = await yqh_db.prepare('SELECT yqh_id FROM yqh_users ORDER BY yqh_id LIMIT 8').all();
  for (let yqh_index = 0; yqh_index < 8; yqh_index++) {
    const yqh_token = yqh_crypto.createHash('sha256').update('yqh_expired_demo_' + yqh_index).digest('hex');
    await yqh_db.prepare(`INSERT IGNORE INTO yqh_tokens
      (yqh_token,yqh_user_id,yqh_created_at,yqh_expires_at) VALUES (?,?,?,?)`)
      .run(yqh_token, yqh_users[yqh_index].id, new Date('2020-01-01T00:00:00Z'), new Date('2020-01-02T00:00:00Z'));
  }
}

async function yqh_seedKnowledge() {
  const yqh_topics = [
    ['配送时效说明', '京东商城配送需要多久？', '京东自营商品在全国大部分地区支持次日达，部分城市支持当日达。实际送达时间以结算页和订单物流信息为准，偏远地区及大件商品可能延长。'],
    ['退换货政策', '商品不满意如何退货？', '符合要求的商品支持签收次日起 7 天无理由退货。请保持商品、配件和包装完整，在我的订单中申请售后；激活后影响二次销售的商品可能不适用。'],
    ['闪电退款说明', '退货后多久收到退款？', '符合条件的自营订单可享受闪电退款。快递取件后系统先行退款，实际到账时间受支付方式影响，原路退回银行卡可能需要 1 至 3 个工作日。'],
    ['价格保护规则', '买完后商品降价怎么办？', '带有价格保护标识的商品可在规定期限内申请价保。进入我的订单选择价格保护，系统自动计算差额；优惠券、秒杀等特殊价格以页面规则为准。'],
    ['正品保障服务', '如何确认商品是正品？', '京东自营商品由京东直接采购和销售，提供正规发票及正品保障。品牌旗舰店商品由品牌授权商家经营，可查看店铺资质和商品溯源信息。'],
    ['运费与包邮', '订单满多少可以包邮？', '京东自营商品通常满 99 元基础运费减免，不满金额按页面显示收取运费。生鲜、大件、偏远地区及第三方商家商品可能适用不同运费规则。'],
    ['发票申请指南', '怎样开具电子发票？', '下单时可在结算页填写发票抬头，已完成的订单可在订单详情中申请补开。电子发票开具后可在线查看、下载或发送到预留邮箱。'],
    ['账户安全须知', '如何保护京东账户安全？', '请设置高强度密码并绑定本人手机号，不要向他人泄露短信验证码。京东客服不会索要支付密码，发现异常登录应及时修改密码并联系官方客服。']
  ];
  for (let yqh_index = 0; yqh_index < yqh_topics.length; yqh_index++) {
    const yqh_number = String(yqh_index + 1).padStart(2, '0');
    const [yqh_title, yqh_question, yqh_content] = yqh_topics[yqh_index];
    const yqh_sessionId = 'yqh-seed-session-' + yqh_number;
    const yqh_documentId = 'yqh-seed-document-' + yqh_number;
    const yqh_created = new Date(Date.now() - (8 - yqh_index) * 3600000);
    await yqh_db.prepare('INSERT IGNORE INTO yqh_sessions (yqh_id,yqh_title,yqh_created_at,yqh_updated_at) VALUES (?,?,?,?)')
      .run(yqh_sessionId, yqh_title, yqh_created, yqh_created);
    await yqh_db.prepare('INSERT IGNORE INTO yqh_messages (yqh_id,yqh_session_id,yqh_role,yqh_content,yqh_created_at) VALUES (?,?,?,?,?)')
      .run('yqh-seed-message-' + yqh_number, yqh_sessionId, 'user', yqh_question, yqh_created);
    await yqh_db.prepare('INSERT IGNORE INTO yqh_kb_documents (yqh_id,yqh_name,yqh_type,yqh_size,yqh_chunk_count,yqh_status,yqh_created_at) VALUES (?,?,?,?,?,?,?)')
      .run(yqh_documentId, yqh_title + '.md', 'md', Buffer.byteLength(yqh_content), 1, 'pending', yqh_created);
    await yqh_db.prepare('INSERT IGNORE INTO yqh_kb_chunks (yqh_id,yqh_doc_id,yqh_doc_name,yqh_chunk_index,yqh_content,yqh_embedding) VALUES (?,?,?,?,?,?)')
      .run('yqh-seed-chunk-' + yqh_number, yqh_documentId, yqh_title + '.md', 0, yqh_content, null);
  }
}

async function yqh_initialize() {
  if (!yqh_config.DB_USER || !yqh_config.DB_NAME) throw new Error('请在 backend/.env 配置 DB_USER、DB_PASSWORD、DB_HOST、DB_NAME');
  if (!/^[A-Za-z0-9_]+$/.test(yqh_config.DB_NAME)) throw new Error('DB_NAME 只能包含字母、数字和下划线');
  const yqh_connection = await yqh_mysql.createConnection({
    host: yqh_config.DB_HOST,
    port: yqh_config.DB_PORT,
    user: yqh_config.DB_USER,
    password: yqh_config.DB_PASSWORD,
    allowPublicKeyRetrieval: true
  });
  await yqh_connection.query(`CREATE DATABASE IF NOT EXISTS \`${yqh_config.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await yqh_connection.end();
  yqh_pool = yqh_mysql.createPool({
    host: yqh_config.DB_HOST,
    port: yqh_config.DB_PORT,
    user: yqh_config.DB_USER,
    password: yqh_config.DB_PASSWORD,
    database: yqh_config.DB_NAME,
    allowPublicKeyRetrieval: true,
    waitForConnections: true,
    connectionLimit: 10,
    decimalNumbers: true,
    dateStrings: true
  });
  for (const yqh_sql of yqh_schema) await yqh_pool.query(yqh_sql);
  await yqh_migrateSqlite();
  await yqh_seedUsers();
  await yqh_seedCatalog();
  await yqh_seedOrdersAndTokens();
  await yqh_seedKnowledge();
  const yqh_tables = ['yqh_users', 'yqh_tokens', 'yqh_categories', 'yqh_products', 'yqh_orders', 'yqh_sessions', 'yqh_messages', 'yqh_kb_documents', 'yqh_kb_chunks'];
  for (const yqh_table of yqh_tables) {
    if (await yqh_count(yqh_table) < 8) throw new Error(yqh_table + ' 测试数据不足 8 条');
  }
  console.log('[DB] MySQL 已连接，9 张 yqh_ 表及测试数据已就绪');
}

const yqh_ready = yqh_initialize();
module.exports = { db: yqh_db, hashPassword: yqh_hashPassword, ready: yqh_ready };
