import { buildVietQrUrl } from '../utils/format'
import { emitMockOrderEvent } from '../utils/signalrClient'

const STORAGE_KEY = 'roast_brew_mock_db_v1'
const delay = (ms = 160) => new Promise((r) => setTimeout(r, ms))
const ok = (data, message = 'OK') => ({ success: true, message, data })

const ORDER_TYPE_FROM_NUM = { 0: 'DineIn', 1: 'TakeAway', 2: 'Delivery' }
const PAYMENT_METHOD_FROM_NUM = { 0: 'Cash', 1: 'VietQR', 2: 'VNPay', 3: 'MoMo' }
const STATUS_FROM_NUM = {
  0: 'Pending',
  1: 'Confirmed',
  2: 'Brewing',
  3: 'Ready',
  4: 'Completed',
  5: 'Cancelled',
}
const TABLE_STATUS_FROM_NUM = { 0: 'Available', 1: 'Occupied', 2: 'Reserved' }

function seedDb() {
  const today = new Date()
  const isoDay = (offset) => {
    const d = new Date(today)
    d.setDate(d.getDate() - offset)
    return d.toISOString().slice(0, 10)
  }

  return {
    users: [
      {
        id: '11111111-1111-1111-1111-111111111111',
        fullName: 'Quản trị viên Roast & Brew',
        email: 'admin@coffeeshop.vn',
        phoneNumber: '0901234567',
        password: 'Admin@123',
        role: 'Admin',
        loyaltyPoints: 500,
        isActive: true,
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        fullName: 'Nhân viên Pha chế POS',
        email: 'staff@coffeeshop.vn',
        phoneNumber: '0912345678',
        password: 'Staff@123',
        role: 'Staff',
        loyaltyPoints: 150,
        isActive: true,
      },
      {
        id: '33333333-3333-3333-3333-333333333333',
        fullName: 'Nguyễn Văn Khách',
        email: 'customer@coffeeshop.vn',
        phoneNumber: '0987654321',
        password: 'Customer@123',
        role: 'Customer',
        loyaltyPoints: 240,
        isActive: true,
      },
    ],
    categories: [
      { id: 'c1000000-0000-0000-0000-000000000001', name: 'Cà phê đặc sản', description: 'Robusta & Arabica rang mộc', displayOrder: 1 },
      { id: 'c1000000-0000-0000-0000-000000000002', name: 'Trà trái cây', description: 'Trà ủ lạnh & trái cây tươi', displayOrder: 2 },
      { id: 'c1000000-0000-0000-0000-000000000003', name: 'Trà sữa & Matcha', description: 'Trà sữa đậm vị & Matcha Uji', displayOrder: 3 },
      { id: 'c1000000-0000-0000-0000-000000000004', name: 'Bánh ngọt', description: 'Bánh nướng mới mỗi sáng', displayOrder: 4 },
    ],
    toppings: [
      { id: 't1000000-0000-0000-0000-000000000001', name: 'Trân châu đường đen', price: 8000, isAvailable: true },
      { id: 't1000000-0000-0000-0000-000000000002', name: 'Kem phô mai Macchiato', price: 10000, isAvailable: true },
      { id: 't1000000-0000-0000-0000-000000000003', name: 'Thạch cà phê', price: 7000, isAvailable: true },
      { id: 't1000000-0000-0000-0000-000000000004', name: 'Shot Espresso thêm', price: 12000, isAvailable: true },
    ],
    products: [
      {
        id: 'p1000000-0000-0000-0000-000000000001',
        categoryId: 'c1000000-0000-0000-0000-000000000001',
        categoryName: 'Cà phê đặc sản',
        name: 'Cà phê Muối Huế',
        description: 'Cà phê phin đậm đà hòa quyện lớp kem muối béo mặn nhẹ đặc trưng.',
        imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
        isAvailable: true,
        variants: [
          { id: 'v101', sizeName: 'S', price: 35000, isDefault: false },
          { id: 'v102', sizeName: 'M', price: 41000, isDefault: true },
          { id: 'v103', sizeName: 'L', price: 47000, isDefault: false },
        ],
      },
      {
        id: 'p1000000-0000-0000-0000-000000000002',
        categoryId: 'c1000000-0000-0000-0000-000000000001',
        categoryName: 'Cà phê đặc sản',
        name: 'Bạc Xỉu Hạnh Nhân',
        description: 'Sữa tươi thanh béo, cốt cà phê thơm nhẹ cùng hương hạnh nhân nướng.',
        imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
        isAvailable: true,
        variants: [
          { id: 'v201', sizeName: 'S', price: 32000, isDefault: false },
          { id: 'v202', sizeName: 'M', price: 38000, isDefault: true },
          { id: 'v203', sizeName: 'L', price: 44000, isDefault: false },
        ],
      },
      {
        id: 'p1000000-0000-0000-0000-000000000003',
        categoryId: 'c1000000-0000-0000-0000-000000000001',
        categoryName: 'Cà phê đặc sản',
        name: 'Cold Brew Cam Sả',
        description: 'Cà phê ủ lạnh 18 giờ kết hợp cam vàng tươi và sả thanh mát.',
        imageUrl: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80',
        isAvailable: true,
        variants: [
          { id: 'v301', sizeName: 'M', price: 45000, isDefault: true },
          { id: 'v302', sizeName: 'L', price: 52000, isDefault: false },
        ],
      },
      {
        id: 'p1000000-0000-0000-0000-000000000004',
        categoryId: 'c1000000-0000-0000-0000-000000000002',
        categoryName: 'Trà trái cây',
        name: 'Trà Đào Cam Sả',
        description: 'Trà đen ủ thơm, đào miếng giòn ngọt cùng cam vàng và hương sả dịu.',
        imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
        isAvailable: true,
        variants: [
          { id: 'v401', sizeName: 'M', price: 39000, isDefault: true },
          { id: 'v402', sizeName: 'L', price: 45000, isDefault: false },
        ],
      },
      {
        id: 'p1000000-0000-0000-0000-000000000005',
        categoryId: 'c1000000-0000-0000-0000-000000000002',
        categoryName: 'Trà trái cây',
        name: 'Trà Vải Hoa Hồng',
        description: 'Trà lài thanh nhẹ kết hợp vải thiều mọng nước và syrup hoa hồng.',
        imageUrl: 'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?auto=format&fit=crop&w=600&q=80',
        isAvailable: false,
        variants: [
          { id: 'v501', sizeName: 'M', price: 42000, isDefault: true },
          { id: 'v502', sizeName: 'L', price: 48000, isDefault: false },
        ],
      },
      {
        id: 'p1000000-0000-0000-0000-000000000006',
        categoryId: 'c1000000-0000-0000-0000-000000000003',
        categoryName: 'Trà sữa & Matcha',
        name: 'Matcha Latte Uji Kem Muối',
        description: 'Bột trà xanh Uji nguyên chất đánh tay cùng sữa tươi và kem muối mịn.',
        imageUrl: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=600&q=80',
        isAvailable: true,
        variants: [
          { id: 'v601', sizeName: 'M', price: 46000, isDefault: true },
          { id: 'v602', sizeName: 'L', price: 54000, isDefault: false },
        ],
      },
      {
        id: 'p1000000-0000-0000-0000-000000000007',
        categoryId: 'c1000000-0000-0000-0000-000000000003',
        categoryName: 'Trà sữa & Matcha',
        name: 'Trà Sữa Ô Long Nướng',
        description: 'Hương trà ô long rang đậm vị, ít ngọt, hậu vị thơm kéo dài.',
        imageUrl: 'https://images.unsplash.com/photo-1558857563-b371033873b8?auto=format&fit=crop&w=600&q=80',
        isAvailable: true,
        variants: [
          { id: 'v701', sizeName: 'M', price: 38000, isDefault: true },
          { id: 'v702', sizeName: 'L', price: 44000, isDefault: false },
        ],
      },
      {
        id: 'p1000000-0000-0000-0000-000000000008',
        categoryId: 'c1000000-0000-0000-0000-000000000004',
        categoryName: 'Bánh ngọt',
        name: 'Croissant Bơ Pháp',
        description: 'Bánh sừng bò ngàn lớp giòn rụm, thơm nồng bơ lạt Pháp.',
        imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80',
        isAvailable: true,
        variants: [{ id: 'v801', sizeName: 'Tiêu chuẩn', price: 35000, isDefault: true }],
      },
    ],
    tables: [
      { id: 'tb-01', tableCode: 'B01', name: 'Bàn 01 (Cửa sổ)', capacity: 2, status: 'Available' },
      { id: 'tb-02', tableCode: 'B02', name: 'Bàn 02 (Cửa sổ)', capacity: 2, status: 'Occupied' },
      { id: 'tb-03', tableCode: 'B03', name: 'Bàn 03 (Trung tâm)', capacity: 4, status: 'Available' },
      { id: 'tb-04', tableCode: 'B04', name: 'Bàn 04 (Trung tâm)', capacity: 4, status: 'Reserved' },
      { id: 'tb-05', tableCode: 'B05', name: 'Bàn 05 (Sân vườn)', capacity: 6, status: 'Available' },
      { id: 'tb-06', tableCode: 'B06', name: 'Bàn 06 (Quầy Bar)', capacity: 2, status: 'Available' },
    ],
    vouchers: [
      {
        id: 'vch-1',
        code: 'CHAOQUAN10',
        description: 'Giảm 10% tối đa 30.000đ cho đơn từ 30.000đ',
        discountType: 'Percent',
        discountValue: 10,
        maxDiscount: 30000,
        minOrderValue: 30000,
        remainingQuantity: 50,
        isActive: true,
      },
      {
        id: 'vch-2',
        code: 'COFFEE20',
        description: 'Giảm trực tiếp 20.000đ cho đơn từ 80.000đ',
        discountType: 'Fixed',
        discountValue: 20000,
        maxDiscount: 20000,
        minOrderValue: 80000,
        remainingQuantity: 30,
        isActive: true,
      },
    ],
    orders: [
      {
        id: 'ord-1001',
        orderCode: 'RB-20261228-001',
        userId: '33333333-3333-3333-3333-333333333333',
        orderType: 'DineIn',
        status: 'Brewing',
        tableId: 'tb-02',
        tableName: 'Bàn 02 (Cửa sổ)',
        customerName: 'Nguyễn Văn Khách',
        customerPhone: '0987654321',
        deliveryAddress: null,
        subTotal: 89000,
        discountAmount: 8900,
        totalAmount: 80100,
        voucherCode: 'CHAOQUAN10',
        paymentMethod: 'VietQR',
        paymentStatus: 'Paid',
        note: 'Ít ngọt hơn chút',
        createdAt: new Date(Date.now() - 12 * 60000).toISOString(),
        items: [
          {
            id: 'oi-1',
            productId: 'p1000000-0000-0000-0000-000000000001',
            productVariantId: 'v102',
            productName: 'Cà phê Muối Huế',
            sizeName: 'M',
            unitPrice: 41000,
            quantity: 1,
            iceLevel: 70,
            sugarLevel: 50,
            note: 'Ít ngọt',
            toppings: [{ toppingName: 'Kem phô mai Macchiato', toppingPrice: 10000 }],
          },
          {
            id: 'oi-2',
            productId: 'p1000000-0000-0000-0000-000000000007',
            productVariantId: 'v701',
            productName: 'Trà Sữa Ô Long Nướng',
            sizeName: 'M',
            unitPrice: 38000,
            quantity: 1,
            iceLevel: 50,
            sugarLevel: 70,
            note: '',
            toppings: [],
          },
        ],
      },
      {
        id: 'ord-1002',
        orderCode: 'RB-20261228-002',
        userId: '33333333-3333-3333-3333-333333333333',
        orderType: 'TakeAway',
        status: 'Pending',
        tableId: null,
        tableName: null,
        customerName: 'Nguyễn Văn Khách',
        customerPhone: '0987654321',
        deliveryAddress: null,
        subTotal: 45000,
        discountAmount: 0,
        totalAmount: 45000,
        voucherCode: null,
        paymentMethod: 'Cash',
        paymentStatus: 'Unpaid',
        note: 'Để đá riêng',
        createdAt: new Date(Date.now() - 3 * 60000).toISOString(),
        items: [
          {
            id: 'oi-3',
            productId: 'p1000000-0000-0000-0000-000000000003',
            productVariantId: 'v301',
            productName: 'Cold Brew Cam Sả',
            sizeName: 'M',
            unitPrice: 45000,
            quantity: 1,
            iceLevel: 100,
            sugarLevel: 30,
            note: '',
            toppings: [],
          },
        ],
      },
    ],
    historicalRevenue: [
      { date: isoDay(6), revenue: 1120000, ordersCount: 22 },
      { date: isoDay(5), revenue: 1380000, ordersCount: 27 },
      { date: isoDay(4), revenue: 980000, ordersCount: 19 },
      { date: isoDay(3), revenue: 1540000, ordersCount: 31 },
      { date: isoDay(2), revenue: 1890000, ordersCount: 38 },
      { date: isoDay(1), revenue: 1620000, ordersCount: 33 },
    ],
  }
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const init = seedDb()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(init))
      return init
    }
    return JSON.parse(raw)
  } catch {
    return seedDb()
  }
}

function saveDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // ignore
  }
}

export const mockBackend = {
  async login({ email, password }) {
    await delay()
    const db = loadDb()
    const u = db.users.find((x) => x.email.toLowerCase() === String(email).toLowerCase())
    if (!u || u.password !== password) throw new Error('Email hoặc mật khẩu không chính xác.')
    if (!u.isActive) throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ Admin.')
    const { password: _, ...profile } = u
    return ok({
      accessToken: `mock-jwt-${u.id}-${Date.now()}`,
      refreshToken: `mock-refresh-${u.id}`,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      user: profile,
    })
  },

  async register({ fullName, email, phoneNumber, password }) {
    await delay()
    const db = loadDb()
    if (db.users.some((x) => x.email.toLowerCase() === String(email).toLowerCase())) {
      throw new Error('Email này đã được đăng ký.')
    }
    const newUser = {
      id: `u-${Date.now()}`,
      fullName,
      email,
      phoneNumber,
      password,
      role: 'Customer',
      loyaltyPoints: 20,
      isActive: true,
    }
    db.users.push(newUser)
    saveDb(db)
    const { password: _, ...profile } = newUser
    return ok({
      accessToken: `mock-jwt-${newUser.id}-${Date.now()}`,
      refreshToken: `mock-refresh-${newUser.id}`,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      user: profile,
    })
  },

  async logout() {
    await delay(80)
    return ok(true, 'Đã đăng xuất')
  },

  async updateProfile(userId, { fullName, phoneNumber }) {
    await delay()
    const db = loadDb()
    const u = db.users.find((x) => x.id === userId)
    if (!u) throw new Error('Không tìm thấy tài khoản.')
    u.fullName = fullName
    u.phoneNumber = phoneNumber
    saveDb(db)
    const { password: _, ...profile } = u
    return ok(profile)
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    await delay()
    const db = loadDb()
    const u = db.users.find((x) => x.id === userId)
    if (!u) throw new Error('Không tìm thấy tài khoản.')
    if (u.password !== currentPassword) throw new Error('Mật khẩu hiện tại không đúng.')
    u.password = newPassword
    saveDb(db)
    return ok(true, 'Đổi mật khẩu thành công.')
  },

  async getCategories() {
    await delay(80)
    const list = [...loadDb().categories].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
    return ok(list)
  },

  async getProducts(params = {}) {
    await delay(140)
    const { categoryId, search, sortBy, sort, page = 1, pageSize = 12 } = params
    const sortKey = sortBy || sort
    let list = [...loadDb().products]
    if (categoryId) list = list.filter((p) => p.categoryId === categoryId)
    if (search?.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)
      )
    }
    const getPrice = (p) =>
      p.variants?.length ? Math.min(...p.variants.map((v) => v.price || 0)) : 0
    if (sortKey === 'price_asc') list.sort((a, b) => getPrice(a) - getPrice(b))
    if (sortKey === 'price_desc') list.sort((a, b) => getPrice(b) - getPrice(a))
    if (sortKey === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'vi'))

    const totalCount = list.length
    const start = (page - 1) * pageSize
    const items = list.slice(start, start + pageSize)
    return ok({ items, totalCount, page, pageSize })
  },

  async getToppings() {
    await delay(80)
    return ok(loadDb().toppings)
  },

  async saveProduct(payload) {
    await delay()
    const db = loadDb()
    const cat = db.categories.find((c) => c.id === payload.categoryId)
    const variants = (payload.variants || []).map((v, idx) => ({
      id: v.id || `var-${Date.now()}-${idx}`,
      sizeName: v.sizeName,
      price: Number(v.price) || 0,
      isDefault: Boolean(v.isDefault),
    }))
    if (variants.length > 0 && !variants.some((v) => v.isDefault)) {
      variants[0].isDefault = true
    }

    if (payload.id) {
      db.products = db.products.map((p) =>
        p.id === payload.id
          ? {
              ...p,
              ...payload,
              categoryName: cat?.name || p.categoryName,
              variants,
            }
          : p
      )
    } else {
      db.products.unshift({
        id: `p-${Date.now()}`,
        categoryId: payload.categoryId,
        categoryName: cat?.name || '',
        name: payload.name,
        description: payload.description || '',
        imageUrl:
          payload.imageUrl ||
          'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80',
        isAvailable: payload.isAvailable ?? true,
        variants,
      })
    }
    saveDb(db)
    return ok(true)
  },

  async deleteProduct(id) {
    await delay()
    const db = loadDb()
    db.products = db.products.filter((p) => p.id !== id)
    saveDb(db)
    return ok(true)
  },

  async toggleAvailability(id) {
    await delay(100)
    const db = loadDb()
    const p = db.products.find((x) => x.id === id)
    if (!p) throw new Error('Không tìm thấy sản phẩm.')
    p.isAvailable = !p.isAvailable
    saveDb(db)
    return ok(p)
  },

  async saveCategory(cat) {
    await delay()
    const db = loadDb()
    if (cat.id) {
      db.categories = db.categories.map((c) => (c.id === cat.id ? { ...c, ...cat } : c))
    } else {
      db.categories.push({ ...cat, id: `cat-${Date.now()}` })
    }
    saveDb(db)
    return ok(true)
  },

  async deleteCategory(id) {
    await delay()
    const db = loadDb()
    db.categories = db.categories.filter((c) => c.id !== id)
    saveDb(db)
    return ok(true)
  },

  async saveTopping(top) {
    await delay()
    const db = loadDb()
    if (top.id) {
      db.toppings = db.toppings.map((t) => (t.id === top.id ? { ...t, ...top } : t))
    } else {
      db.toppings.push({ ...top, id: `top-${Date.now()}`, isAvailable: true })
    }
    saveDb(db)
    return ok(true)
  },

  async deleteTopping(id) {
    await delay()
    const db = loadDb()
    db.toppings = db.toppings.filter((t) => t.id !== id)
    saveDb(db)
    return ok(true)
  },

  async previewVoucher({ voucherCode, code: rawCode, subTotal }) {
    await delay(120)
    const db = loadDb()
    const code = String(voucherCode || rawCode || '').trim().toUpperCase()
    const v = db.vouchers.find((x) => x.code.toUpperCase() === code && x.isActive)
    if (!v) {
      throw new Error('Mã giảm giá không tồn tại hoặc đã hết hạn.')
    }
    if ((v.remainingQuantity ?? 0) <= 0) {
      throw new Error('Mã giảm giá đã hết lượt sử dụng.')
    }
    if (subTotal < (v.minOrderValue || 0)) {
      throw new Error(`Đơn tối thiểu ${v.minOrderValue.toLocaleString('vi-VN')}đ mới áp dụng được mã này.`)
    }
    let discount =
      v.discountType === 'Percent'
        ? Math.round((subTotal * v.discountValue) / 100)
        : v.discountValue
    if (v.maxDiscount) discount = Math.min(discount, v.maxDiscount)
    discount = Math.min(discount, subTotal)
    return ok({
      isValid: true,
      code: v.code,
      discountAmount: discount,
      finalAmount: subTotal - discount,
      message: `Áp dụng mã ${v.code} thành công!`,
    })
  },

  async createOrder(payload, currentUserId) {
    await delay(200)
    const db = loadDb()

    // Giải mã các món từ productVariantId & toppingIds đúng như Backend .NET
    const resolvedItems = (payload.items || []).map((reqItem, idx) => {
      let foundProduct = null
      let foundVariant = null
      for (const p of db.products) {
        const v = p.variants.find((x) => x.id === reqItem.productVariantId)
        if (v) {
          foundProduct = p
          foundVariant = v
          break
        }
      }
      const resolvedToppings = (reqItem.toppingIds || [])
        .map((tid) => db.toppings.find((t) => t.id === tid))
        .filter(Boolean)
        .map((t) => ({ toppingName: t.name, toppingPrice: t.price }))

      return {
        id: `oi-${Date.now()}-${idx}`,
        productId: foundProduct?.id || '',
        productVariantId: reqItem.productVariantId,
        productName: foundProduct?.name || reqItem.productName || 'Đồ uống',
        sizeName: foundVariant?.sizeName || reqItem.sizeName || 'M',
        unitPrice: foundVariant?.price ?? reqItem.unitPrice ?? 0,
        quantity: reqItem.quantity || 1,
        iceLevel: reqItem.iceLevel ?? 100,
        sugarLevel: reqItem.sugarLevel ?? 100,
        note: reqItem.note || '',
        toppings: resolvedToppings,
      }
    })

    const subTotal = resolvedItems.reduce((sum, item) => {
      const topSum = item.toppings.reduce((s, t) => s + t.toppingPrice, 0)
      return sum + (item.unitPrice + topSum) * item.quantity
    }, 0)

    let discountAmount = 0
    let appliedVoucher = null
    if (payload.voucherCode) {
      const checkRes = await this.previewVoucher({ voucherCode: payload.voucherCode, subTotal })
      if (!checkRes.data.isValid) throw new Error(checkRes.data.message)
      discountAmount = checkRes.data.discountAmount
      appliedVoucher = db.vouchers.find(
        (v) => v.code.toUpperCase() === payload.voucherCode.trim().toUpperCase()
      )
      if (appliedVoucher) appliedVoucher.remainingQuantity -= 1
    }

    const totalAmount = Math.max(0, subTotal - discountAmount)
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const orderCode = `RB-${todayStr}-${String(db.orders.length + 1).padStart(3, '0')}`
    const orderTypeStr = ORDER_TYPE_FROM_NUM[payload.orderType] || String(payload.orderType || 'DineIn')
    const paymentStr = PAYMENT_METHOD_FROM_NUM[payload.paymentMethod] || String(payload.paymentMethod || 'Cash')

    const table = payload.tableId ? db.tables.find((t) => t.id === payload.tableId) : null
    if (table && orderTypeStr === 'DineIn') table.status = 'Occupied'

    const newOrder = {
      id: `ord-${Date.now()}`,
      orderCode,
      userId: currentUserId || null,
      orderType: orderTypeStr,
      status: payload.isPosQuickOrder ? 'Confirmed' : 'Pending',
      tableId: table?.id || null,
      tableName: table?.name || null,
      customerName: payload.customerName || 'Khách vãng lai',
      customerPhone: payload.customerPhone || '',
      deliveryAddress: payload.deliveryAddress || null,
      subTotal,
      discountAmount,
      totalAmount,
      voucherCode: appliedVoucher?.code || null,
      paymentMethod: paymentStr,
      paymentStatus: payload.isPosQuickOrder && paymentStr === 'Cash' ? 'Paid' : 'Unpaid',
      qrImageUrl: paymentStr === 'VietQR' ? buildVietQrUrl({ amount: totalAmount, orderCode }) : null,
      note: payload.note || '',
      createdAt: new Date().toISOString(),
      items: resolvedItems,
    }

    if (currentUserId) {
      const u = db.users.find((x) => x.id === currentUserId)
      if (u) u.loyaltyPoints += Math.floor(totalAmount / 10000)
    }

    db.orders.unshift(newOrder)
    saveDb(db)
    emitMockOrderEvent('OrderCreated', newOrder)
    return ok(newOrder)
  },

  async getMyOrders(userId) {
    await delay(120)
    return ok(loadDb().orders.filter((o) => o.userId === userId))
  },

  async getOrders(params = {}) {
    await delay(120)
    let list = [...loadDb().orders]
    if (params.status) list = list.filter((o) => o.status === params.status)
    if (params.orderType) list = list.filter((o) => o.orderType === params.orderType)
    if (params.date) list = list.filter((o) => o.createdAt.slice(0, 10) === params.date)
    if (params.orderCode?.trim()) {
      const q = params.orderCode.trim().toLowerCase()
      list = list.filter(
        (o) =>
          o.orderCode.toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q)
      )
    }
    return ok(list)
  },

  async trackOrder(orderCode) {
    await delay(120)
    const code = String(orderCode || '').trim().toUpperCase()
    const order = loadDb().orders.find((o) => o.orderCode.toUpperCase() === code)
    if (!order) throw new Error(`Không tìm thấy đơn hàng với mã "${orderCode}".`)
    return ok(order)
  },

  async updateOrderStatus(id, statusInput) {
    await delay(120)
    const db = loadDb()
    const order = db.orders.find((o) => o.id === id)
    if (!order) throw new Error('Không tìm thấy đơn hàng.')
    const nextStatus = typeof statusInput === 'number' ? STATUS_FROM_NUM[statusInput] : statusInput
    const valid = {
      Pending: ['Confirmed', 'Cancelled'],
      Confirmed: ['Brewing', 'Cancelled'],
      Brewing: ['Ready'],
      Ready: ['Completed'],
      Completed: [],
      Cancelled: [],
    }
    if (!valid[order.status]?.includes(nextStatus)) {
      throw new Error(`Không thể chuyển trạng thái từ ${order.status} sang ${nextStatus}.`)
    }
    order.status = nextStatus
    saveDb(db)
    emitMockOrderEvent('OrderStatusUpdated', order)
    return ok(order)
  },

  async confirmPayment(id) {
    await delay(120)
    const db = loadDb()
    const order = db.orders.find((o) => o.id === id)
    if (!order) throw new Error('Không tìm thấy đơn hàng.')
    order.paymentStatus = 'Paid'
    order.paidAt = new Date().toISOString()
    saveDb(db)
    emitMockOrderEvent('OrderStatusUpdated', order)
    return ok(order)
  },

  async cancelOrder(id) {
    await delay(150)
    const db = loadDb()
    const order = db.orders.find((o) => o.id === id)
    if (!order) throw new Error('Không tìm thấy đơn hàng.')
    if (order.status !== 'Pending') {
      throw new Error('Chỉ có thể hủy đơn hàng đang ở trạng thái Chờ xác nhận.')
    }
    order.status = 'Cancelled'
    if (order.voucherCode) {
      const v = db.vouchers.find((x) => x.code === order.voucherCode)
      if (v) v.remainingQuantity += 1
    }
    if (order.tableId) {
      const t = db.tables.find((x) => x.id === order.tableId)
      if (t) t.status = 'Available'
    }
    saveDb(db)
    emitMockOrderEvent('OrderStatusUpdated', order)
    return ok(order)
  },

  async getTables() {
    await delay(80)
    return ok(loadDb().tables)
  },

  async saveTable(table) {
    await delay()
    const db = loadDb()
    if (table.id) {
      db.tables = db.tables.map((t) => (t.id === table.id ? { ...t, ...table } : t))
    } else {
      const num = db.tables.length + 1
      db.tables.push({
        id: `tb-${Date.now()}`,
        tableCode: table.tableCode || `B${String(num).padStart(2, '0')}`,
        name: table.name,
        capacity: Number(table.capacity) || 4,
        status: 'Available',
      })
    }
    saveDb(db)
    return ok(true)
  },

  async deleteTable(id) {
    await delay()
    const db = loadDb()
    db.tables = db.tables.filter((t) => t.id !== id)
    saveDb(db)
    return ok(true)
  },

  async updateTableStatus(id, statusNum) {
    await delay(100)
    const db = loadDb()
    const t = db.tables.find((x) => x.id === id)
    if (!t) throw new Error('Không tìm thấy bàn.')
    t.status = TABLE_STATUS_FROM_NUM[statusNum] || 'Available'
    saveDb(db)
    return ok(t)
  },

  async getVouchers() {
    await delay(80)
    return ok(loadDb().vouchers)
  },

  async saveVoucher(v) {
    await delay()
    const db = loadDb()
    if (v.id) {
      db.vouchers = db.vouchers.map((x) => (x.id === v.id ? { ...x, ...v } : x))
    } else {
      db.vouchers.unshift({ ...v, id: `vch-${Date.now()}` })
    }
    saveDb(db)
    return ok(true)
  },

  async deleteVoucher(id) {
    await delay()
    const db = loadDb()
    db.vouchers = db.vouchers.filter((x) => x.id !== id)
    saveDb(db)
    return ok(true)
  },

  async getUsers({ role = '', search = '' } = {}) {
    await delay(100)
    let list = loadDb().users.map(({ password: _, ...u }) => u)
    if (role) list = list.filter((u) => u.role === role)
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.phoneNumber || '').includes(q)
      )
    }
    return ok(list)
  },

  async createStaff(payload) {
    await delay()
    const db = loadDb()
    if (db.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase())) {
      throw new Error('Email nhân viên đã tồn tại.')
    }
    const staff = {
      id: `u-staff-${Date.now()}`,
      fullName: payload.fullName,
      email: payload.email,
      phoneNumber: payload.phoneNumber || '',
      password: payload.password || 'Staff@123',
      role: 'Staff',
      loyaltyPoints: 0,
      isActive: true,
    }
    db.users.push(staff)
    saveDb(db)
    const { password: _, ...profile } = staff
    return ok(profile)
  },

  async toggleUserActive(id) {
    await delay(100)
    const db = loadDb()
    const u = db.users.find((x) => x.id === id)
    if (!u) throw new Error('Không tìm thấy tài khoản.')
    u.isActive = !u.isActive
    saveDb(db)
    const { password: _, ...profile } = u
    return ok(profile)
  },

  async getSummary() {
    await delay(100)
    const db = loadDb()
    const todayStr = new Date().toISOString().slice(0, 10)
    const todayOrders = db.orders.filter(
      (o) => o.status !== 'Cancelled' && o.createdAt.slice(0, 10) === todayStr
    )
    return ok({
      todayOrdersCount: todayOrders.length,
      todayRevenue: todayOrders.reduce((s, o) => s + o.totalAmount, 0),
      pendingOrdersCount: db.orders.filter((o) =>
        ['Pending', 'Confirmed', 'Brewing'].includes(o.status)
      ).length,
      activeProductsCount: db.products.filter((p) => p.isAvailable).length,
    })
  },

  async getRevenue(days = 7) {
    await delay(120)
    const db = loadDb()
    const todayStr = new Date().toISOString().slice(0, 10)
    const todayOrders = db.orders.filter(
      (o) => o.status !== 'Cancelled' && o.createdAt.slice(0, 10) === todayStr
    )
    const data = [
      ...db.historicalRevenue,
      {
        date: todayStr,
        revenue: todayOrders.reduce((s, o) => s + o.totalAmount, 0),
        ordersCount: todayOrders.length,
      },
    ]
    return ok(data.slice(-days))
  },

  async getTopProducts(top = 5) {
    await delay(120)
    const db = loadDb()
    const map = new Map([
      ['Cà phê Muối Huế', { productName: 'Cà phê Muối Huế', totalQuantity: 42, totalRevenue: 1722000 }],
      ['Matcha Latte Uji Kem Muối', { productName: 'Matcha Latte Uji Kem Muối', totalQuantity: 35, totalRevenue: 1610000 }],
      ['Trà Đào Cam Sả', { productName: 'Trà Đào Cam Sả', totalQuantity: 31, totalRevenue: 1209000 }],
      ['Bạc Xỉu Hạnh Nhân', { productName: 'Bạc Xỉu Hạnh Nhân', totalQuantity: 28, totalRevenue: 1064000 }],
      ['Cold Brew Cam Sả', { productName: 'Cold Brew Cam Sả', totalQuantity: 22, totalRevenue: 990000 }],
    ])
    db.orders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        o.items.forEach((item) => {
          const topSum = (item.toppings || []).reduce((s, t) => s + (t.toppingPrice || 0), 0)
          const prev = map.get(item.productName) || { productName: item.productName, totalQuantity: 0, totalRevenue: 0 }
          prev.totalQuantity += item.quantity
          prev.totalRevenue += (item.unitPrice + topSum) * item.quantity
          map.set(item.productName, prev)
        })
      })
    return ok([...map.values()].sort((a, b) => b.totalQuantity - a.totalQuantity).slice(0, top))
  },
}
