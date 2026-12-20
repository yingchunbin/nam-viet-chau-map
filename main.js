(() => {
  'use strict';
  let meridianHelper = null;

  const FALLBACK_REALM_NAMES = [
    'Phàm Nhân',
    'Luyện Khí',
    'Trúc Cơ',
    'Kim Đan',
    'Nguyên Anh',
    'Hóa Thần',
    'Luyện Hư',
    'Hợp Thể',
    'Đại Thừa',
  ];

  const getRealmName = (ttApi, realmIdx) => {
    const idx = Math.max(0, Math.round(realmIdx ?? 0));
    try {
      const dynamic = ttApi?.core?.['kernel/realms']?.canhGioi?.(idx)?.ten;
      if (typeof dynamic === 'string' && dynamic) return dynamic;
    } catch {}
    return FALLBACK_REALM_NAMES[idx] ?? `Cảnh giới ${idx}`;
  };

  const syncPlaceDetailsVisibility = (el, visible, openWhenVisible = false) => {
    if (!el) return;
    const apply = () => {
      el.style.display = visible ? '' : 'none';
      const detailsEl = el.closest?.('details');
      if (detailsEl) {
        detailsEl.style.display = visible ? '' : 'none';
        if (visible && openWhenVisible) detailsEl.open = true;
        const container = detailsEl.closest?.('.mod-khoi-noi');
        if (container) {
          const anyVisible = Array.from(container.children).some((ch) => ch.style.display !== 'none');
          container.style.display = anyVisible ? '' : 'none';
        }
        return true;
      }
      return false;
    };
    if (!apply() && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => apply());
    }
  };

  const REGION_BY_KEY = {
    dai_viet: 'Bắc Bộ',
    bac_bo: 'Bắc Bộ',
    hoan_thuan: 'Trung Bộ',
    trung_bo: 'Trung Bộ',
    tay_nguyen: 'Tây Nguyên',
    gia_dinh: 'Nam Bộ',
    nam_bo: 'Nam Bộ',
    nam_hai: 'Nam Hải',
    hai_dao: 'Nam Hải',
  };

  const getWorld = (ttApi, st) =>
    st?.world ?? st?.run?.world ?? ttApi?.game?.env?.world ?? ttApi?.world;

  const getSlotAndPlace = (world, slotId, diaDanhId) => {
    if (!world) return { sl: undefined, dd: undefined };
    let sl;
    if (slotId) {
      if (typeof world.slotById?.get === 'function') {
        sl = world.slotById.get(slotId);
      } else if (typeof world.hasSlot === 'function' && typeof world.slot === 'function') {
        sl = world.hasSlot(slotId) ? world.slot(slotId) : undefined;
      } else if (typeof world.slots?.get === 'function') {
        sl = world.slots.get(slotId);
      } else if (Array.isArray(world.slots)) {
        sl = world.slots.find((s) => s?.id === slotId);
      } else if (world.slots && typeof world.slots === 'object') {
        sl = world.slots[slotId];
      }
    }

    const ddId = diaDanhId ?? sl?.diaDanh ?? sl?.dia_danh;
    let dd;
    if (ddId) {
      if (typeof world.diaDanh === 'function') {
        dd = world.diaDanh(ddId);
      } else if (typeof world.diaDanhById?.get === 'function') {
        dd = world.diaDanhById.get(ddId);
      } else {
        const places = world.diaDanh ?? world.places;
        if (typeof places?.get === 'function') {
          dd = places.get(ddId);
        } else if (Array.isArray(places)) {
          dd = places.find((p) => p?.id === ddId);
        } else if (places && typeof places === 'object') {
          dd = places[ddId];
        }
      }
    }
    return { sl, dd };
  };

  const getRegionName = (x, y, tho, regionKey) => {
    if (typeof regionKey === 'string' && REGION_BY_KEY[regionKey]) {
      return REGION_BY_KEY[regionKey];
    }
    if (tho === 'dong') return 'Nam Hải';
    if (typeof y !== 'number') return 'Nam Việt Châu';
    if (y < 1100) return 'Bắc Bộ';
    if (y < 2450) {
      if (typeof x === 'number' && y >= 1550 && x >= 1150 && x <= 1800) {
        return 'Tây Nguyên';
      }
      return 'Trung Bộ';
    }
    return 'Nam Bộ';
  };

  const safeState = (ttApi) => {
    try {
      return ttApi?.state?.() ?? null;
    } catch {
      return null;
    }
  };

  const iterMap = (col) => {
    if (!col) return [];
    if (typeof col.values === 'function') return col.values();
    return Object.values(col);
  };



  // --- Wave 74: Tab thông tin "Nam Việt" trong panel Nhân Giới (Lớp | Địa điểm | Chỉ hướng | Nam Việt) ---
  // Chỉ cần thêm 1 phần tử vào đầu mảng NV_MAP_CHANGELOG mỗi khi có bản cập nhật mới.
  const NV_MAP_CHANGELOG = [
    {
      version: 'v1.5.3',
      date: '',
      open: true,
      items: [
        'Sửa lỗi nút Tự (tự động giao đấu) bị ẩn trên màn hình máy tính khi vào Tỉ thí giao hữu.',
        'Mở rộng khung Hồ Sơ và lưới Kinh mạch trên máy tính cho thoáng hơn, đồng thời căn chỉnh gọn gàng hàng 4 nút hành động góc trái.',
      ],
    },
    {
      version: 'v1.5.2',
      date: '',
      open: false,
      items: [
        'Sửa hiển thị biểu tượng cho các công pháp, tâm pháp như Dẫn Khí Quyết trong lưới Kinh mạch của Hồ Sơ.',
        'Hiển thị đúng tên tiếng Việt của Xuất thân, Thể chất, Linh căn, Đạo thống và Đạo lộ trong mục Căn cơ.',
        'Lưới Kinh mạch tự động co giãn theo từng thể chất và cảnh giới (kể cả Luyện Hư, Hợp Thể, Đại Thừa) trên màn hình điện thoại.',
        'Mặc định bật sẵn Tự (tự động giao đấu) khi vào Tỉ thí giao hữu — có thể bật/tắt bất cứ lúc nào; không có Tốc chiến.',
      ],
    },
    {
      version: 'v1.5.1',
      date: '',
      open: false,
      items: [
        'Sửa lỗi hiển thị lưới Kinh mạch 9×9 trong Hồ Sơ — hiện đủ ô màu hệ, huyệt 丹 trung tâm, vị trí và biểu tượng từng món đồ đã khảm.',
        'Bổ sung nút Tự (tự động ra chiêu) trong màn hình Tỉ thí giao hữu; không có Tốc chiến.',
      ],
    },
    {
      version: 'v1.5.0',
      date: '',
      open: false,
      items: [
        'Khắc phục lỗi nút Bắt đầu không sáng khi đối phương đã bấm Sẵn sàng trong lôi đài Tỉ thí giao hữu.',
        'Nâng cấp Hồ Sơ → Căn cơ với đầy đủ thông tin cơ bản, tư chất và 7 chỉ số gốc theo phong cách giấy cổ.',
        'Nâng cấp Hồ Sơ → Kinh mạch thành lưới huyệt đạo trực quan kèm dải Trang bị chỉ xem — chạm vào từng bảo vật để xem thẻ chi tiết.',
      ],
    },
    {
      version: 'v1.4.1',
      date: '',
      open: false,
      items: [
        'Mở thẳng lôi đài Tỉ thí giao hữu theo đúng màn giao chiến thủy mặc của trò chơi gốc (giữ trọn hiệu ứng chiêu thức, lượt đánh và không mất đồ hay thương thế).',
        'Tự động thu gọn khung truyền âm khi bước vào lôi đài để quan sát trọn vẹn trận đấu.',
      ],
    },
    {
      version: 'v1.4.0',
      date: '',
      open: false,
      items: [
        'Nâng cấp Hồ Sơ đạo hữu theo giao diện giấy cổ 2 thẻ (Căn cơ | Kinh mạch) chỉ xem: hiển thị đầy đủ chỉ số, lưới huyệt đạo và thẻ chi tiết bảo vật khi chạm vào mảnh đã khảm.',
        'Sửa hiển thị phẩm cấp bảo vật (Phàm, Hoàng, Huyền, Địa, Thiên, Tiên, Hư, Đạo, Thượng Tiên phẩm) cho chính xác.',
        'Mở đường kết nối lôi đài Tỉ thí giao hữu theo chuẩn giao chiến gốc của trò chơi (giữ nguyên độ an toàn không mất đồ hay thương thế).',
      ],
    },
    {
      version: 'v1.3.0',
      date: '',
      open: false,
      items: [
        'Nâng cấp Hồ Sơ đạo hữu: chạm trực tiếp vào từng Mảnh đã khảm trong Kinh mạch để xem nhanh phẩm cấp, hệ, thuộc tính thực tế và mô tả.',
        'Cải tiến Tỉ thí giao hữu bám sát chỉ số thực chiến và bổ sung chế độ Tự động theo nhịp để vừa giao đấu vừa theo dõi trọn vẹn diễn biến.',
      ],
    },
    {
      version: 'v1.2.0',
      date: '',
      open: false,
      items: [
        'Mở tính năng Tỉ thí giao hữu theo lượt trong Kênh Thế Giới (Giang Hồ) — không ảnh hưởng sinh tử hay hành trang chính.',
        'Nâng cấp Hồ Sơ đạo hữu: hiển thị đầy đủ tiểu cảnh giới, toàn bộ chiêu thức, các vật phẩm đã khảm trong Kinh mạch, Ngự linh và chiến tích tỉ thí.',
        'Ẩn nhãn cảnh giới trên dòng trò chuyện để khung truyền âm gọn gàng; xem cảnh giới đầy đủ trong Hồ Sơ.',
      ],
    },
    {
      version: 'v1.1.2',
      date: '',
      open: false,
      items: [
        'Khắc phục lỗi hồ sơ đạo hữu hiển thị thiếu chỉ số khi xem thông tin trong Kênh Thế Giới (Giang Hồ).',
        'Hiển thị đầy đủ Khí huyết, Pháp lực, Tốc độ, Hộ thể, Linh lực, Chiêu thức, Kinh mạch và Ngự linh.',
      ],
    },
    {
      version: 'v1.1.1',
      date: '',
      open: false,
      items: [
        'Sửa lỗi xem thông tin đạo hữu và nhắn mật trong Kênh Thế Giới (Giang Hồ).',
        'Hỗ trợ trọn vẹn nhắn mật với tên đạo hữu có khoảng trắng và xem nhanh hồ sơ bản thân.',
        'Chuyển nút Giang Hồ lên cùng hàng với Bế quan, Đột phá, Luyện chế để không che thanh thao tác bản đồ.',
        'Khắc phục lỗi hiển thị nhầm tên "Đạo hữu" và thêm mã định danh #XXXX cố định bên cạnh tên để tránh trùng đạo hiệu.',
      ],
    },
    {
      version: 'v1.1.0',
      date: '',
      open: false,
      items: [
        'Khai mở Kênh Thế Giới (Giang Hồ) — các đạo hữu Nam Việt nay có thể truyền âm trò chuyện, xem thông tin và nhắn mật ngay trong giao diện game.',
        'Chạm vào tên đạo hữu trong khung truyền âm để Xem thông tin hồ sơ hoặc Nhắn mật.',
        'Có thể bật hoặc tắt tùy ý trong phần cài đặt bản mở rộng. Chỉ áp dụng riêng cho bản đồ Nam Việt Tu Tiên.',
      ],
    },
    {
      version: 'v1.0.1',
      date: '',
      open: false,
      items: [
        'Tối ưu cân bằng toàn diện từ Phàm Nhân đến Đại Thừa, chỉnh mượt sức mạnh yêu thú và thủ lĩnh ở 3 đại cảnh giới mới (Luyện Hư, Hợp Thể, Đại Thừa).',
        'Điều chỉnh tỷ lệ đột phá 3 đại cảnh giới mới thành 4% / 3% / 2%, đồng thời cân đối lại đan phương và đan đột phá.',
        'Đóng chênh lệch mua – bán bất hợp lý giữa các vùng miền và Hắc Thị, vẫn giữ đặc trưng sản vật từng nơi.',
        'Đồng bộ lại phần thưởng Thiên Cơ Lệnh, Cửu Trùng Huyền Tháp và giá trị ghép mảnh Sơn Hà Tàng Bảo Đồ.',
      ],
    },
    {
      version: 'v1.0.0',
      date: '',
      open: false,
      items: [
        'Tích hợp trọn vẹn Mục Dã Lão Nhân, Cửu Trùng Huyền Tháp và Sơn Hà Tàng Bảo Đồ theo giao diện gốc của game.',
        'Bổ sung thanh tiến độ nhiệm vụ ngay trên bản đồ, bấm vào để xem nhanh chi tiết và hướng dẫn.',
        'Cân bằng lại thưởng Thiên Cơ Lệnh và mở rộng cửa hàng Đổi bảo vật.',
        'Khắc phục các lỗi hiển thị trên điện thoại.',
      ],
    },
  ];


  // --- Kênh Thế Giới (Giang Hồ) - Bước 1 (Client WebSocket + UI giấy cổ) ---
  const setupGiangHoWorldChat = (tt, mod) => {
    try {
      if (typeof document === 'undefined' || tt?.__nvGiangHoBound) return;
      if (mod?.options?.giang_ho_online === false) return;
      tt.__nvGiangHoBound = true;

      const MOD_ID = 'nam_viet';
      const MAP_ID = 'nam_viet';
      const MOD_VERSION = String(mod?.version || '1.5.3');
      const DEFAULT_WS_URL = 'wss://nam-viet-giang-ho.yingchun-bin-yb.workers.dev/ws';
      const MAX_MESSAGES = 30;
      const MAX_LEN = 250;
      const RATE_LIMIT_MS = 2000;
      const STORAGE_CID_KEY = 'nv_giang_ho_cid';
      const STORAGE_TAGS_KEY = 'nv_gh_tags_v1';
      const STORAGE_DUEL_STATS_KEY = 'nv_gh_duel_stats_v1';
      const SUB_REALM_LABELS = ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Đại viên mãn'];
      const GRADE_SHORT = {
        pham: 'Phàm',
        hoang: 'Hoàng',
        huyen: 'Huyền',
        dia: 'Địa',
        thien: 'Thiên',
        tien: 'Tiên',
        hu: 'Hư',
        dao: 'Đạo',
        thuong_tien: 'Thượng Tiên',
      };
      const GRADE_NUM_SHORT = ['', 'Phàm', 'Hoàng', 'Huyền', 'Địa', 'Thiên', 'Tiên', 'Hư', 'Đạo', 'Thượng Tiên'];
      const gradeShortOf = (g) => {
        if (typeof g === 'number' && Number.isInteger(g) && g >= 1 && g < GRADE_NUM_SHORT.length) {
          return GRADE_NUM_SHORT[g];
        }
        const s = String(g ?? '').trim();
        if (/^\d+$/.test(s)) {
          const idx = Number(s);
          if (idx >= 1 && idx < GRADE_NUM_SHORT.length) return GRADE_NUM_SHORT[idx];
        }
        return GRADE_SHORT[s] || s;
      };

      const readDuelStats = (rawName) => {
        const key = String(rawName || '').trim();
        if (!key) return { w: 0, l: 0 };
        try {
          const parsed = JSON.parse(localStorage.getItem(STORAGE_DUEL_STATS_KEY) || '{}');
          const rec = parsed && typeof parsed === 'object' ? parsed[key] : null;
          return {
            w: Math.max(0, Math.floor(Number(rec?.w) || 0)),
            l: Math.max(0, Math.floor(Number(rec?.l) || 0)),
          };
        } catch {
          return { w: 0, l: 0 };
        }
      };

      const recordDuelResult = (rawName, won) => {
        const key = String(rawName || '').trim();
        if (!key) return { w: 0, l: 0 };
        try {
          const parsed = JSON.parse(localStorage.getItem(STORAGE_DUEL_STATS_KEY) || '{}');
          const map = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
          const cur = readDuelStats(key);
          const next = { w: cur.w + (won ? 1 : 0), l: cur.l + (won ? 0 : 1) };
          map[key] = next;
          localStorage.setItem(STORAGE_DUEL_STATS_KEY, JSON.stringify(map));
          return next;
        } catch {
          return { w: won ? 1 : 0, l: won ? 0 : 1 };
        }
      };
      const MAX_NAME_LEN = 40;

      const isPlaceholderName = (n) => {
        const s = String(n || '').trim().toLowerCase();
        return !s || s === 'đạo hữu' || s === 'dao huu' || s === 'vô danh' || s === 'vo danh';
      };

      const genFourDigitTag = () => {
        try {
          if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
            const arr = new Uint32Array(1);
            crypto.getRandomValues(arr);
            return String(1000 + (arr[0] % 9000));
          }
        } catch {}
        return String(1000 + Math.floor(Math.random() * 9000));
      };

      const getOrCreatePlayerTag = (rawName) => {
        const key = String(rawName || '').trim();
        if (isPlaceholderName(key)) return '';
        try {
          const parsed = JSON.parse(localStorage.getItem(STORAGE_TAGS_KEY) || '{}');
          const map = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
          const existing = String(map[key] || '');
          if (/^\d{4}$/.test(existing)) return existing;
          const tag = genFourDigitTag();
          map[key] = tag;
          localStorage.setItem(STORAGE_TAGS_KEY, JSON.stringify(map));
          return tag;
        } catch {
          return genFourDigitTag();
        }
      };

      const readRawPlayerName = (nv) => {
        const candidates = [];
        try {
          const domEl = document.querySelector('.hud-trang-thai .hud-danh > .ten:not(.hud-danh-rong)');
          const domTxt = String(domEl?.textContent || '').trim();
          if (domTxt) candidates.push(domTxt);
        } catch {}
        if (nv && typeof nv === 'object') {
          if (nv.hoTen) candidates.push(String(nv.hoTen).trim());
          if (nv.fullName) candidates.push(String(nv.fullName).trim());
          const ho = String(nv.ho || '').trim();
          const ten = String(nv.ten || '').trim();
          if (ho && ten) candidates.push(ten.startsWith(ho) ? ten : `${ho} ${ten}`);
          if (ten) candidates.push(ten);
          if (nv.name) candidates.push(String(nv.name).trim());
        }
        for (const c of candidates) {
          const clean = c.replace(/\s+/g, ' ').replace(/#\d{4}$/, '').trim();
          if (!isPlaceholderName(clean)) return clean;
        }
        return '';
      };

      const formatTaggedName = (rawName) => {
        const clean = String(rawName || '').replace(/\s+/g, ' ').replace(/#\d{4}$/, '').trim();
        if (isPlaceholderName(clean)) return 'Đạo Hữu';
        const tag = getOrCreatePlayerTag(clean);
        if (!tag) return clean.slice(0, MAX_NAME_LEN);
        const suffix = `#${tag}`;
        const maxBase = Math.max(1, MAX_NAME_LEN - suffix.length);
        return `${clean.slice(0, maxBase)}${suffix}`;
      };

      const appendTaggedName = (container, fullName) => {
        const str = String(fullName || 'Đạo Hữu');
        const m = str.match(/^(.*)(#\d{4})$/);
        if (m && m[1]) {
          container.appendChild(document.createTextNode(m[1]));
          const tagEl = document.createElement('span');
          tagEl.className = 'nv-gh-tag';
          tagEl.textContent = m[2];
          container.appendChild(tagEl);
        } else {
          container.appendChild(document.createTextNode(str));
        }
      };

      const isNamVietActive = () => {
        if (mod?.id && mod.id !== MOD_ID) return false;
        const st = safeState(tt);
        const curMap = st?.content?.map?.id ?? st?.run?.mapId ?? st?.world?.mapId;
        if (curMap && String(curMap) !== MAP_ID) return false;
        return true;
      };

      const getClientId = () => {
        try {
          let id = localStorage.getItem(STORAGE_CID_KEY);
          if (!id) {
            id = 'nv_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
            localStorage.setItem(STORAGE_CID_KEY, id);
          }
          return id;
        } catch {
          return 'nv_' + Math.random().toString(36).slice(2, 10);
        }
      };

      const readServerUrl = () => DEFAULT_WS_URL;

      const isValidWsUrl = (u) => /^wss?:\/\/[^\s]+$/i.test(String(u || '').trim());

      const readPlayerSnapshot = (includeCombat = false) => {
        const st = safeState(tt);
        const nv = st?.run?.nhanVat;
        const content = st?.content || tt?.content;
        const cg = Number(nv?.canhGioi ?? 0);
        const tieu = Math.max(0, Math.min(3, Math.floor(Number(nv?.tieuCanhGioi ?? 0))));
        const shortRealm = (typeof getRealmName === 'function' ? getRealmName(tt, cg) : '') || `CG ${cg}`;
        let fullRealm = cg === 0 ? shortRealm : `${shortRealm} ${SUB_REALM_LABELS[tieu] || ''}`.trim();
        try {
          const domRealmEl = document.querySelector('.hud-trang-thai .hud-danh > .chu-do:not(.hud-danh-rong)');
          const domRealm = String(domRealmEl?.textContent || '').trim();
          if (domRealm) fullRealm = domRealm;
        } catch {}

        const rawName = readRawPlayerName(nv);
        const name = rawName ? formatTaggedName(rawName) : 'Đạo Hữu';
        const fmtNum = (n) => {
          try { return Math.round(n).toLocaleString('vi-VN'); } catch { return String(Math.round(n)); }
        };
        const fmtPair = (cur, max) => {
          if (Number.isFinite(cur) && Number.isFinite(max)) return `${fmtNum(cur)} / ${fmtNum(max)}`;
          if (Number.isFinite(cur)) return fmtNum(cur);
          if (Number.isFinite(max)) return fmtNum(max);
          return '—';
        };
        let sheet = null;
        try {
          const sheetEntry = globalThis.__tuTienPatch?.['core/combat/sheet'];
          if (sheetEntry && typeof sheetEntry[1] === 'function' && nv && content) {
            const exports = sheetEntry[1]();
            const names = String(sheetEntry[0] || '').split(',').map((x) => x.trim());
            const pIdx = names.indexOf('playerSheet');
            const playerSheetFn = pIdx >= 0 ? exports[pIdx] : null;
            if (typeof playerSheetFn === 'function') sheet = playerSheetFn(nv, content);
          }
        } catch {}

        let hudHp = '';
        if (!sheet) {
          try {
            const bars = document.querySelectorAll('.hud-trang-thai .hud-thanh');
            for (const bar of bars) {
              if (String(bar.textContent || '').includes('Khí huyết')) {
                const nums = String(bar.textContent || '').match(/[\d.,]+\s*\/\s*[\d.,]+/);
                if (nums && nums[0]) { hudHp = nums[0].trim(); break; }
              }
            }
          } catch {}
        }

        const numMaxHp = sheet && Number.isFinite(Number(sheet.maxHp)) ? Math.max(1, Math.round(Number(sheet.maxHp))) : 100;
        const numCurHp = sheet && Number.isFinite(Number(sheet.hpOnEntry ?? sheet.maxHp)) ? Math.max(1, Math.round(Number(sheet.hpOnEntry ?? sheet.maxHp))) : numMaxHp;
        const numSpell = sheet && Number.isFinite(Number(sheet.spellPower)) ? Math.max(1, Math.round(Number(sheet.spellPower))) : 20;
        const numSpeed = sheet && Number.isFinite(Number(sheet.speed)) ? Math.max(1, Math.round(Number(sheet.speed))) : 10;
        const numGuard = sheet && Number.isFinite(Number(sheet.guard)) ? Math.max(0, Math.min(0.75, Number(sheet.guard))) : 0;
        const numSpTurn = sheet && Number.isFinite(Number(sheet.spiritPerTurn)) ? Math.max(0, Math.round(Number(sheet.spiritPerTurn))) : 10;
        const numSpMax = sheet && Number.isFinite(Number(sheet.spiritMax)) ? Math.max(10, Math.round(Number(sheet.spiritMax))) : 60;

        const khiHuyet = sheet
          ? fmtPair(numCurHp, numMaxHp)
          : (hudHp || fmtPair(Number(nv?.khiHuyet), Number(nv?.khiHuyetToiDa ?? nv?.chiSo?.khiHuyet)));
        const phapLuc = sheet && Number.isFinite(Number(sheet.spellPower)) ? fmtNum(Number(sheet.spellPower)) : '—';
        const tocDo = sheet && Number.isFinite(Number(sheet.speed)) ? fmtNum(Number(sheet.speed)) : '—';
        const hoThe = sheet && Number.isFinite(Number(sheet.guard)) ? `${Math.round(Number(sheet.guard) * 100)}%` : '—';
        const linhLuc = sheet && (Number.isFinite(Number(sheet.spiritPerTurn)) || Number.isFinite(Number(sheet.spiritMax)))
          ? fmtPair(numSpTurn, numSpMax)
          : '—';

        const skillsArr = Array.isArray(sheet?.skills) ? sheet.skills : [];
        const skillNames = skillsArr.map((sk) => String(sk?.ten || sk?.name || '').trim()).filter(Boolean);
        let chieuThuc = '0 thức';
        if (skillNames.length > 0) {
          const shown = skillNames.slice(0, 8);
          chieuThuc = `${skillNames.length} thức: ${shown.join(', ')}${skillNames.length > shown.length ? '…' : ''}`;
        }

        const kmArr = Array.isArray(nv?.kinhMach?.trangThai) ? nv.kinhMach.trangThai : [];
        const kmOpen = kmArr.filter((s) => s === 'thong').length;
        const kinhMach = kmArr.length > 0 ? `${kmOpen}/${kmArr.length} huyệt thông` : '—';

        const TYPE_SHORT = {
          cong_phap: 'Công pháp',
          phap_khi: 'Pháp khí',
          than_thong: 'Thần thông',
          bi_phap: 'Bí pháp',
          tran_van: 'Trận văn',
          linh_phu: 'Linh phù',
          yeu_dan: 'Yêu đan',
          dan_duoc: 'Đan dược',
        };
        const ELEM_SHORT = {
          kim: 'Kim', moc: 'Mộc', thuy: 'Thủy', hoa: 'Hỏa', tho: 'Thổ',
          loi: 'Lôi', bang: 'Băng', phong: 'Phong', am: 'Ám', vo_sac: 'Vô sắc',
        };
        const STAT_LABELS = {
          khi_huyet: 'Khí huyết',
          phap_luc: 'Pháp lực',
          ho_the: 'Hộ thể',
          than_phap: 'Thân pháp',
          than_thuc: 'Thần thức',
          linh_luc: 'Linh lực',
          can_cot: 'Căn cốt',
          ngo_tinh: 'Ngộ tính',
          the_uy_luc: 'Uy lực thể',
        };
        const manhArr = Array.isArray(nv?.kinhMach?.manh) ? nv.kinhMach.manh : [];
        const seenManh = new Set();
        const manhLabels = [];
        const kinhMachItemDetails = [];
        for (const piece of manhArr) {
          const itemId = String(piece?.item || '');
          if (!itemId || seenManh.has(itemId)) continue;
          seenManh.add(itemId);
          const def = content?.items?.get?.(itemId);
          const iName = String(def?.ten || '').trim();
          if (!iName) continue;
          const gShort = gradeShortOf(def?.pham_cap);
          manhLabels.push(gShort ? `${iName} (${gShort})` : iName);

          const loai = TYPE_SHORT[String(def?.loai || '')] || String(def?.loai || 'Bảo vật');
          const heRaw = Array.isArray(def?.he) ? def.he : (def?.he ? [def.he] : []);
          const he = heRaw.map((h) => ELEM_SHORT[String(h)] || String(h)).filter(Boolean).join(' / ');
          const itemStats = [];
          const linkedSkill = skillsArr.find((sk) => String(sk?.id || '').startsWith(itemId + '#') || sk?.ten === iName);
          if (linkedSkill) {
            if (Number.isFinite(Number(linkedSkill.uy))) {
              itemStats.push({ label: 'Uy lực thực', value: fmtNum(Number(linkedSkill.uy)) });
            }
            if (Number.isFinite(Number(linkedSkill.phi))) {
              itemStats.push({ label: 'Tiêu hao', value: `${Math.round(Number(linkedSkill.phi))} linh` });
            }
            if (Number.isFinite(Number(linkedSkill.hoi)) && Number(linkedSkill.hoi) > 0) {
              itemStats.push({ label: 'Hồi chiêu', value: `${Math.round(Number(linkedSkill.hoi))} lượt` });
            }
          }
          const biDong = def?.bi_dong && typeof def.bi_dong === 'object' ? def.bi_dong : null;
          if (biDong) {
            for (const [bk, bv] of Object.entries(biDong)) {
              const bNum = Number(bv);
              if (!Number.isFinite(bNum) || bNum === 0) continue;
              const lbl = STAT_LABELS[bk] || bk;
              const valStr = Math.abs(bNum) < 5 && (bk === 'khi_huyet' || bk === 'phap_luc' || bk === 'ho_the' || bk === 'the_uy_luc')
                ? `${bNum > 0 ? '+' : ''}${Math.round(bNum * 100)}%`
                : `${bNum > 0 ? '+' : ''}${bNum}`;
              itemStats.push({ label: lbl, value: valStr });
              if (itemStats.length >= 6) break;
            }
          }
          const heSoVal = def?.he_so ?? def?.heSo;
          kinhMachItemDetails.push({
            name: iName.slice(0, 36),
            pham: gShort ? `${gShort} phẩm` : '—',
            loai: loai.slice(0, 20),
            he: he.slice(0, 20),
            heSo: Number.isFinite(Number(heSoVal)) ? String(heSoVal) : '',
            moTa: String(def?.mo_ta || '').trim().slice(0, 140),
            stats: itemStats.slice(0, 6),
          });
          if (manhLabels.length >= 10) break;
        }
        const kinhMachItems = manhLabels.length > 0
          ? `${manhLabels.join(', ')}${seenManh.size > manhLabels.length ? '…' : ''}`
          : 'Chưa khảm';

        let nguLinh = 'Chưa mang';
        try {
          const petEntry = globalThis.__tuTienPatch?.['core/familiar/pet'];
          let eqPet = null;
          if (petEntry && typeof petEntry[1] === 'function' && st) {
            const exports = petEntry[1]();
            const names = String(petEntry[0] || '').split(',').map((x) => x.trim());
            const eqIdx = names.indexOf('equippedPet');
            const eqFn = eqIdx >= 0 ? exports[eqIdx] : null;
            if (typeof eqFn === 'function') eqPet = eqFn(st);
          }
          if (eqPet) {
            const def = content?.items?.get?.(eqPet.id);
            const pName = String(eqPet.ten || eqPet.name || def?.ten || '').trim() || 'Linh thú';
            const gShort = gradeShortOf(def?.pham_cap ?? eqPet.pham_cap);
            nguLinh = gShort ? `${pName} (${gShort})` : pName;
          }
        } catch {}

        const dStats = readDuelStats(rawName);
        const duelRecord = `${dStats.w} thắng · ${dStats.l} thua`;

        const chiSoSrc = nv?.chiSo && typeof nv.chiSo === 'object' ? nv.chiSo : {};
        const getBaseArtFns = () => {
          try {
            const artEntry = globalThis.__tuTienPatch?.['hud/art/assets'];
            if (artEntry && typeof artEntry[1] === 'function') {
              const names = String(artEntry[0] || '').split(',').map((x) => x.trim());
              const vals = artEntry[1]();
              const iconIdx = names.indexOf('itemIcon');
              const artIdx = names.indexOf('itemArt');
              return {
                itemIcon: iconIdx >= 0 && typeof vals[iconIdx] === 'function' ? vals[iconIdx] : null,
                itemArt: artIdx >= 0 && typeof vals[artIdx] === 'function' ? vals[artIdx] : null,
              };
            }
          } catch {}
          return { itemIcon: null, itemArt: null };
        };
        const baseArtFns = getBaseArtFns();
        const resolveIconUrl = (def, itemId) => {
          const idStr = String(itemId || def?.id || '');
          if (baseArtFns.itemArt && def) {
            try {
              const artObj = baseArtFns.itemArt(def, content);
              if (artObj && typeof artObj.src === 'string' && artObj.src) return artObj.src;
            } catch {}
          }
          if (idStr && baseArtFns.itemIcon) {
            try {
              const url = baseArtFns.itemIcon(idStr);
              if (typeof url === 'string' && url) return url;
            } catch {}
          }
          const ic = typeof def?.anh === 'string' ? def.anh : (typeof def?.icon === 'string' ? def.icon : '');
          if (!ic) return '';
          if (/^https?:|^data:|^\//.test(ic)) return ic;
          try {
            if (typeof mod?.assetUrl === 'function') return mod.assetUrl(ic);
          } catch {}
          return '';
        };
        const mapDetailFromDef = (itemId, extra) => {
          const def = content?.items?.get?.(itemId);
          const iName = String(def?.ten || '').trim();
          if (!iName) return null;
          const gNum = Number(def?.pham_cap);
          const gShort = gradeShortOf(def?.pham_cap);
          const loai = TYPE_SHORT[String(def?.loai || '')] || String(def?.loai || 'Bảo vật');
          const heRaw = Array.isArray(def?.he) ? def.he : (def?.he ? [def.he] : []);
          const he = heRaw.map((h) => ELEM_SHORT[String(h)] || String(h)).filter(Boolean).join(' / ');
          const itemStats = [];
          const linkedSkill = skillsArr.find((sk) => String(sk?.id || '').startsWith(itemId + '#') || sk?.ten === iName);
          if (linkedSkill) {
            if (Number.isFinite(Number(linkedSkill.uy))) itemStats.push({ label: 'Uy lực thực', value: fmtNum(Number(linkedSkill.uy)) });
            if (Number.isFinite(Number(linkedSkill.phi))) itemStats.push({ label: 'Tiêu hao', value: `${Math.round(Number(linkedSkill.phi))} linh` });
            if (Number.isFinite(Number(linkedSkill.hoi)) && Number(linkedSkill.hoi) > 0) itemStats.push({ label: 'Hồi chiêu', value: `${Math.round(Number(linkedSkill.hoi))} lượt` });
          }
          const biDong = def?.bi_dong && typeof def.bi_dong === 'object' ? def.bi_dong : null;
          if (biDong) {
            for (const [bk, bv] of Object.entries(biDong)) {
              const bNum = Number(bv);
              if (!Number.isFinite(bNum) || bNum === 0) continue;
              const lbl = STAT_LABELS[bk] || bk;
              const valStr = Math.abs(bNum) < 5 && (bk === 'khi_huyet' || bk === 'phap_luc' || bk === 'ho_the' || bk === 'the_uy_luc')
                ? `${bNum > 0 ? '+' : ''}${Math.round(bNum * 100)}%`
                : `${bNum > 0 ? '+' : ''}${bNum}`;
              itemStats.push({ label: lbl, value: valStr });
              if (itemStats.length >= 6) break;
            }
          }
          const heSoVal = def?.he_so ?? def?.heSo;
          return {
            id: String(itemId).slice(0, 64),
            name: iName.slice(0, 36),
            pham: gShort ? `${gShort} phẩm` : '—',
            gradeNum: Number.isFinite(gNum) ? Math.floor(gNum) : 1,
            loai: loai.slice(0, 20),
            he: he.slice(0, 20),
            heSo: Number.isFinite(Number(heSoVal)) ? String(heSoVal) : '',
            moTa: String(def?.mo_ta || '').trim().slice(0, 140),
            icon: resolveIconUrl(def, itemId),
            stats: itemStats.slice(0, 6),
            ...(extra || {}),
          };
        };

        const DEFAULT_KM_VUNG = [
          -1,-1, 4, 4, 4, 4, 5,-1,-1,
          -1, 3, 3, 2, 2, 2, 3, 3,-1,
           5, 3, 2, 1, 1, 1, 2, 3, 5,
           4, 2, 1, 0, 0, 0, 1, 2, 4,
           4, 2, 1, 0, 0, 0, 1, 2, 4,
           4, 2, 1, 0, 0, 0, 1, 2, 4,
           5, 3, 2, 1, 1, 1, 2, 3, 5,
          -1, 3, 3, 2, 2, 2, 3, 3,-1,
          -1,-1, 5, 4, 4, 4, 5,-1,-1,
        ];
        let kmGrid = null;
        try {
          const kmCore = tt?.core?.['character/kinh_mach'];
          let khuon = null;
          try { khuon = kmCore?.khuonCua?.(content, nv); } catch {}
          const rawW = Number(khuon?.rong ?? khuon?.w);
          const rawH = Number(khuon?.cao ?? khuon?.h);
          const hasKhuon = khuon && rawW > 0 && rawH > 0 && Array.isArray(khuon.vung) && khuon.vung.length === rawW * rawH;
          const gridW = hasKhuon ? rawW : 9;
          const gridH = hasKhuon ? rawH : 9;
          const vungArr = hasKhuon ? khuon.vung : DEFAULT_KM_VUNG;
          const danDienIdx = hasKhuon && Number.isFinite(Number(khuon.danDien)) ? Number(khuon.danDien) : 40;
          const totalCells = gridW * gridH;
          const gocArr = Array.isArray(nv?.kinhMach?.huyetGoc)
            ? nv.kinhMach.huyetGoc
            : (hasKhuon && Array.isArray(khuon.huyet) ? khuon.huyet.flatMap((v, i) => (v ? [i] : [])) : []);
          const gocSet = new Set(gocArr);
          const themSet = new Set(Array.isArray(nv?.kinhMach?.huyetThem) ? nv.kinhMach.huyetThem : []);
          const cells = [];
          const mauOut = [];
          const rawMau = Array.isArray(nv?.kinhMach?.mau) ? nv.kinhMach.mau : [];
          for (let i = 0; i < totalCells; i++) {
            const v = vungArr[i];
            if (v === undefined || v === null || v < 0) cells.push(null);
            else if (i === danDienIdx) cells.push('d');
            else {
              const isOpen = kmArr[i] === 'thong' || (!kmArr.length && v === 0);
              const isDot = gocSet.has(i) || themSet.has(i);
              cells.push((isOpen ? 'o' : 'b') + (isDot ? '*' : ''));
            }
            const m = rawMau[i];
            mauOut.push(typeof m === 'string' ? m.slice(0, 8) : '');
          }
          const calcShapeCells = (shapeArr, px, py, xoay) => {
            if (!Array.isArray(shapeArr) || !shapeArr.length) return null;
            let pts = [];
            shapeArr.forEach((row, ry) => {
              [...String(row || '')].forEach((ch, rx) => {
                if (ch !== '.') pts.push([rx, ry]);
              });
            });
            if (!pts.length) return null;
            const rot = ((Number(xoay) || 0) % 4 + 4) % 4;
            for (let r = 0; r < rot; r++) pts = pts.map(([a, b]) => [-b, a]);
            const mX = Math.min(...pts.map((q) => q[0]));
            const mY = Math.min(...pts.map((q) => q[1]));
            const out = [];
            for (const [a, b] of pts) {
              const cx = (Number(px) || 0) + (a - mX);
              const cy = (Number(py) || 0) + (b - mY);
              if (cx < 0 || cy < 0 || cx >= gridW || cy >= gridH) return null;
              out.push(cy * gridW + cx);
            }
            return out;
          };
          const placed = [];
          for (const p of manhArr.slice(0, 16)) {
            const itemId = String(p?.item || '');
            if (!itemId) continue;
            const def = content?.items?.get?.(itemId);
            let oArr = null;
            if (hasKhuon && def && typeof kmCore?.oCuaManh === 'function') {
              try { oArr = kmCore.oCuaManh(khuon, p, def); } catch {}
            }
            if (!Array.isArray(oArr) || !oArr.length) {
              if (Array.isArray(p?.o) && p.o.length) oArr = p.o;
              else if (def?.hinh && Number.isFinite(Number(p?.x)) && Number.isFinite(Number(p?.y))) {
                oArr = calcShapeCells(def.hinh, p.x, p.y, p.xoay);
              }
            }
            if (!Array.isArray(oArr) || !oArr.length) continue;
            let minX = gridW, maxX = -1, minY = gridH, maxY = -1;
            for (const idx of oArr) {
              const cx = idx % gridW;
              const cy = Math.floor(idx / gridW);
              if (cx < minX) minX = cx;
              if (cx > maxX) maxX = cx;
              if (cy < minY) minY = cy;
              if (cy > maxY) maxY = cy;
            }
            if (maxX < minX || maxY < minY) continue;
            const det = mapDetailFromDef(itemId, { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 });
            if (det) placed.push(det);
          }
          kmGrid = { w: gridW, h: gridH, cells, mau: mauOut, placed };
        } catch {}

        const trangBiSlots = [
          ['tru_vat', 'Trữ vật'],
          ['di_hoa', 'Dị hỏa'],
          ['luyen_dan', 'Đan lô'],
          ['che_phu', 'Phù bút'],
          ['luyen_bao', 'Đỉnh'],
          ['tran_phap', 'Trận bút'],
        ];
        const trangBi = [];
        const tbObj = nv?.trangBi && typeof nv.trangBi === 'object' ? nv.trangBi : {};
        for (const [k, label] of trangBiSlots) {
          const itemId = typeof tbObj[k] === 'string' ? tbObj[k] : (tbObj[k]?.id || '');
          const det = itemId ? mapDetailFromDef(itemId) : null;
          trangBi.push({ key: k, label, item: det });
        }

        const remoteNv = {
          canhGioi: cg,
          tieuCanhGioi: tieu,
          fullRealm,
          tuVi: Number.isFinite(Number(nv?.tuVi)) ? Math.round(Number(nv.tuVi) * 10) / 10 : undefined,
          duongTu: nv?.path === 'ta' ? 'Tà đạo' : (nv?.path === 'chinh' ? 'Chính đạo' : ''),
          daoThong: (() => {
            const raw = String(nv?.daoThong || '');
            if (!raw) return '';
            const dDef = content?.daoThong?.get?.(raw) || content?.daoThong?.get?.(`dao_thong.${raw}`);
            if (dDef?.ten) return String(dDef.ten);
            return /^[a-z0-9_.]+$/i.test(raw) ? '' : raw;
          })(),
          daoLo: (() => {
            const diffMap = { normal: 'Trung Đạo', hardcore: 'Khổ Đạo', oneLife: 'Độc Kiếp' };
            const raw = String(nv?.daoLo || st?.run?.difficulty || '');
            if (diffMap[raw]) return diffMap[raw];
            return /^[a-z0-9_.]+$/i.test(raw) ? '' : raw;
          })(),
          xuatThan: (() => {
            const raw = String(nv?.xuatThan || '');
            if (!raw) return '';
            const oDef = content?.origins?.get?.(raw) || content?.origins?.get?.(`origin.${raw.replace(/^origin\./, '')}`);
            if (oDef?.ten) return String(oDef.ten);
            return /^[a-z0-9_.]+$/i.test(raw) ? '' : raw;
          })(),
          linhCan: (() => {
            if (nv?.linhCan && typeof nv.linhCan === 'object') {
              if (nv.linhCan.ten) return String(nv.linhCan.ten);
              const ph = String(nv.linhCan.pham || '');
              const lcDef = ph ? (content?.linhCan?.get?.(ph) || content?.linhCan?.get?.(`linh_can.${ph.replace(/^linh_can\./, '')}`)) : null;
              if (lcDef?.ten) return String(lcDef.ten);
              return '';
            }
            const raw = String(nv?.linhCan || '');
            if (!raw) return '';
            const lcDef = content?.linhCan?.get?.(raw) || content?.linhCan?.get?.(`linh_can.${raw.replace(/^linh_can\./, '')}`);
            if (lcDef?.ten) return String(lcDef.ten);
            return /^[a-z0-9_.]+$/i.test(raw) ? '' : raw;
          })(),
          theChat: (() => {
            const raw = typeof nv?.theChat === 'string' ? nv.theChat : String(nv?.theChat?.id || '');
            if (typeof nv?.theChat === 'object' && nv.theChat?.ten) return String(nv.theChat.ten);
            if (!raw) return '';
            const tcDef = content?.theChat?.get?.(raw) || content?.theChat?.get?.(`the_chat.${raw.replace(/^the_chat\./, '')}`);
            if (tcDef?.ten) return String(tcDef.ten);
            return /^[a-z0-9_.]+$/i.test(raw) ? '' : raw;
          })(),
          tuoi: Number.isFinite(Number(nv?.tuoi)) ? Math.floor(Number(nv.tuoi)) : undefined,
          thuongThe: Number.isFinite(Number(nv?.thuongThe)) ? Math.floor(Number(nv.thuongThe)) : 0,
          linhThach: Number.isFinite(Number(nv?.linhThach)) ? Math.floor(Number(nv.linhThach)) : undefined,
          chiSo: {
            than_thuc: chiSoSrc.than_thuc ?? nv?.thanThuc,
            ngo_tinh: chiSoSrc.ngo_tinh ?? nv?.ngoTinh,
            khi_van: chiSoSrc.khi_van ?? nv?.khiVan,
            than_phap: chiSoSrc.than_phap ?? nv?.thanPhap,
            can_cot: chiSoSrc.can_cot ?? nv?.canCot,
            dao_tam: chiSoSrc.dao_tam ?? nv?.daoTam,
            tam_ma: chiSoSrc.tam_ma ?? nv?.tamMa,
          },
          kmTotal: kmArr.length,
          kmOpen,
          kmPieces: kinhMachItemDetails,
          kmGrid,
          trangBi,
          nguLinh,
          duelRecord,
        };

        const result = {
          id: getClientId(),
          rawName,
          name,
          realm: shortRealm,
          fullRealm,
          remoteNv,
          stats: {
            realm: fullRealm,
            khiHuyet,
            phapLuc,
            tocDo,
            hoThe,
            linhLuc,
            chieuThuc,
            kinhMach,
            kinhMachItems,
            kinhMachItemDetails,
            nguLinh,
            duelRecord,
          },
        };

        if (includeCombat) {
          const combatSkills = [];
          for (const sk of skillsArr.slice(0, 8)) {
            const sName = String(sk?.ten || sk?.name || '').trim();
            if (!sName) continue;
            const rawDmg = Number(sk?.uy ?? sk?.uyLuc ?? numSpell);
            const rawCost = Number(sk?.phi ?? 10);
            const rawCd = Number(sk?.hoi ?? 0);
            const rawHe = Array.isArray(sk?.he) ? sk.he : (sk?.he ? [sk.he] : []);
            combatSkills.push({
              name: sName.slice(0, 28),
              dmg: Math.max(1, Math.round(Number.isFinite(rawDmg) ? rawDmg : numSpell)),
              cost: Math.max(0, Math.round(Number.isFinite(rawCost) ? rawCost : 10)),
              cd: Math.max(0, Math.round(Number.isFinite(rawCd) ? rawCd : 0)),
              he: rawHe.map((h) => ELEM_SHORT[String(h)] || String(h)).filter(Boolean).join('/').slice(0, 14),
            });
          }
          if (!combatSkills.length) {
            combatSkills.push({ name: 'Quyền Cước', dmg: Math.max(10, Math.round(numSpell * 0.8)), cost: 0 });
          }
          result.combat = {
            maxHp: numMaxHp,
            hp: numCurHp,
            spellPower: numSpell,
            speed: numSpeed,
            guard: numGuard,
            spiritPerTurn: numSpTurn,
            spiritMax: numSpMax,
            skills: combatSkills,
          };
        }

        return result;
      };

      const ensureStyle = () => {
        if (document.getElementById('nv-gh-style')) return;
        const st = document.createElement('style');
        st.id = 'nv-gh-style';
        st.textContent = `
          .hud-hanh-dong.nv-gh-row {
            display: flex !important;
            flex-wrap: nowrap !important;
            gap: 4px !important;
            align-items: stretch !important;
          }
          .hud-hanh-dong.nv-gh-row > * {
            flex: 1 1 0 !important;
            min-width: 0 !important;
          }
          .hud-hanh-dong.nv-gh-row button {
            width: 100% !important;
            min-width: 0 !important;
            padding-left: 4px !important;
            padding-right: 4px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            font-size: 12.5px !important;
          }
          #nv-gh-btn {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 4px !important;
            cursor: pointer !important;
            pointer-events: auto !important;
          }
          #nv-gh-btn[aria-expanded="true"] {
            border-color: #7d241c !important;
            color: #7d241c !important;
          }
          #nv-pvp-auto-btn {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 4px !important;
            font-family: inherit;
            cursor: pointer;
            transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
          }
          @media (min-width: 900px) {
            .nv-gh-inspect-card {
              width: min(420px, 100%) !important;
            }
            .nv-gh-km-board {
              max-width: 340px !important;
            }
            .hud-trang-thai .hud-hanh-dong button,
            .hud-trang-thai .hud-hanh-dong #nv-gh-btn {
              font-size: 11.5px !important;
              padding-left: 4px !important;
              padding-right: 4px !important;
            }
          }
          #nv-pvp-auto-btn[aria-pressed="true"] {
            background: #7d241c !important;
            color: #f6ecd7 !important;
            border-color: #d4a64a !important;
            box-shadow: 0 0 0 1px rgba(212, 166, 74, 0.55) inset;
          }
          .nv-gh-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #9b8b74;
            flex: 0 0 auto;
          }
          .nv-gh-dot.online { background: #3f7a4c; }
          @media (max-width: 420px) {
            .hud-hanh-dong.nv-gh-row { gap: 3px !important; }
            .hud-hanh-dong.nv-gh-row button {
              font-size: 11.5px !important;
              padding-left: 2px !important;
              padding-right: 2px !important;
            }
            .nv-gh-dot { width: 6px; height: 6px; }
          }
          #nv-gh-panel {
            position: fixed;
            left: 12px;
            top: 236px;
            z-index: 25;
            width: min(360px, calc(100vw - 24px));
            height: min(410px, calc(100dvh - 256px));
            display: none;
            flex-direction: column;
            box-sizing: border-box;
            background: var(--giay, #f5efe0);
            border: 1px solid #a99270;
            border-radius: 8px;
            box-shadow: 0 6px 20px rgba(34, 20, 10, 0.28);
            color: #3d2b1a;
            overflow: hidden;
            pointer-events: auto !important;
          }
          #nv-gh-panel.open { display: flex; }
          @media (max-width: 899px) {
            #nv-gh-panel {
              width: calc(100vw - 24px);
              height: min(390px, calc(100dvh - 348px));
            }
          }
          .nv-gh-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 7px 10px;
            border-bottom: 1px solid #c9b595;
            background: rgba(232, 219, 194, 0.65);
            flex: 0 0 auto;
          }
          .nv-gh-title {
            font-size: 13px;
            font-weight: 700;
            color: #7d241c;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .nv-gh-head-actions {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            flex: 0 0 auto;
          }
          .nv-gh-badge {
            font-size: 11px;
            color: #5c4630;
            padding: 2px 6px;
            border: 1px solid #c8b392;
            border-radius: 999px;
            background: rgba(255, 252, 244, 0.75);
            white-space: nowrap;
          }
          .nv-gh-icon-btn {
            border: 1px solid #c2ab86;
            background: rgba(255, 251, 242, 0.85);
            color: #5c2a1e;
            border-radius: 4px;
            width: 24px;
            height: 24px;
            line-height: 1;
            font-size: 13px;
            cursor: pointer;
            padding: 0;
          }
          .nv-gh-status {
            padding: 4px 10px;
            font-size: 11.5px;
            color: #6d5840;
            border-bottom: 1px solid #e0d3bc;
            background: rgba(249, 244, 233, 0.9);
            flex: 0 0 auto;
          }
          .nv-gh-list {
            flex: 1 1 auto;
            min-height: 0;
            overflow-y: auto;
            overflow-x: hidden;
            padding: 8px 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            -webkit-overflow-scrolling: touch;
          }
          .nv-gh-msg {
            font-size: 12.5px;
            line-height: 1.38;
            word-break: break-word;
          }
          .nv-gh-msg.whisper {
            background: rgba(125, 36, 28, 0.06);
            padding: 3px 6px;
            border-radius: 4px;
            border-left: 2px solid #9e3d33;
          }
          .nv-gh-msg.sys {
            font-size: 11.5px;
            color: #77634d;
            font-style: italic;
          }
          .nv-gh-realm {
            color: #8a5e2f;
            font-weight: 600;
            margin-right: 4px;
          }
          .nv-gh-tag {
            font-size: 0.85em;
            font-weight: 500;
            color: #8b7760;
            margin-left: 1px;
          }
          .nv-gh-sender {
            color: #7d241c;
            font-weight: 700;
            background: none;
            border: none;
            padding: 0;
            margin: 0 4px 0 0;
            font: inherit;
            cursor: pointer;
            text-decoration: underline dotted rgba(125, 36, 28, 0.45);
          }
          .nv-gh-foot {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 7px 9px;
            border-top: 1px solid #c9b595;
            background: rgba(236, 226, 206, 0.72);
            flex: 0 0 auto;
          }
          .nv-gh-foot input {
            flex: 1 1 auto;
            min-width: 0;
            padding: 6px 8px;
            border: 1px solid #b8a484;
            border-radius: 4px;
            background: #fffdf7;
            color: #3d2b1a;
            font-size: 12.5px;
          }
          .nv-gh-send {
            flex: 0 0 auto;
            padding: 6px 11px;
            border: 1px solid #6b1f18;
            border-radius: 4px;
            background: #7d241c;
            color: #fdf8ee;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
          }
          .nv-gh-send:disabled { opacity: 0.55; cursor: not-allowed; }
          .nv-gh-whisper-bar {
            display: none;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 4px 10px;
            font-size: 11.5px;
            color: #7d241c;
            background: rgba(125, 36, 28, 0.08);
            border-top: 1px solid #d5b8ae;
            flex: 0 0 auto;
          }
          .nv-gh-whisper-bar.show { display: flex; }
          .nv-gh-whisper-clear {
            border: 1px solid #c2ab86;
            background: rgba(255, 251, 242, 0.9);
            color: #7d241c;
            border-radius: 4px;
            width: 20px;
            height: 20px;
            line-height: 1;
            font-size: 12px;
            cursor: pointer;
            padding: 0;
            flex: 0 0 auto;
          }
          .nv-gh-note {
            font-size: 11px;
            color: #8a2c22;
            padding: 2px 10px 4px;
            background: rgba(236, 226, 206, 0.72);
            display: none;
          }
          .nv-gh-note.show { display: block; }
          #nv-gh-menu {
            position: fixed;
            z-index: 40;
            min-width: 158px;
            display: none;
            flex-direction: column;
            background: var(--giay, #f5efe0);
            border: 1px solid #a08968;
            border-radius: 6px;
            box-shadow: 0 4px 14px rgba(34, 20, 10, 0.25);
            overflow: hidden;
          }
          #nv-gh-menu.open { display: flex; }
          .nv-gh-menu-head {
            padding: 5px 10px;
            font-size: 11.5px;
            font-weight: 700;
            color: #7d241c;
            background: rgba(232, 219, 194, 0.75);
            border-bottom: 1px solid #d5c4a6;
          }
          .nv-gh-menu-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 7px 10px;
            border: none;
            background: transparent;
            color: #3d2b1a;
            font-size: 12.5px;
            text-align: left;
            cursor: pointer;
          }
          .nv-gh-menu-item:hover { background: rgba(125, 36, 28, 0.09); }
          .nv-gh-menu-item:disabled {
            color: #8e7e69;
            cursor: default;
          }
          .nv-gh-soon {
            font-size: 10.5px;
            color: #9b8b74;
            font-style: italic;
          }
          #nv-gh-inspect {
            position: fixed;
            inset: 0;
            z-index: 45;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 16px;
            background: rgba(34, 20, 10, 0.36);
          }
          #nv-gh-inspect.open { display: flex; }
          .nv-gh-inspect-card {
            width: min(340px, 100%);
            max-height: calc(100dvh - 48px);
            display: flex;
            flex-direction: column;
            background: var(--giay, #f5efe0);
            border: 1px solid #a08968;
            border-radius: 8px;
            box-shadow: 0 8px 24px rgba(24, 14, 6, 0.34);
            color: #3d2b1a;
            overflow: hidden;
          }
          .nv-gh-inspect-body {
            padding: 10px 12px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            font-size: 12px;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
          }
          .nv-gh-stat-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 10px;
            border-bottom: 1px dashed #d8c8ad;
            padding-bottom: 4px;
          }
          .nv-gh-stat-row > span { flex: 0 0 auto; color: #6d5840; }
          .nv-gh-stat-row > b { text-align: right; word-break: break-word; }
          .nv-gh-chips {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 4px;
            max-width: 68%;
          }
          .nv-gh-chip {
            border: 1px solid #c2ab86;
            background: rgba(255, 251, 242, 0.92);
            color: #6b241c;
            border-radius: 4px;
            padding: 2px 6px;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            text-decoration: underline dotted rgba(125, 36, 28, 0.45);
          }
          .nv-gh-chip:active { background: rgba(235, 224, 202, 0.98); }
          #nv-gh-item-tip {
            position: fixed;
            inset: 0;
            z-index: 50;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 16px;
            background: rgba(28, 16, 8, 0.38);
          }
          #nv-gh-item-tip.open { display: flex; }
          .nv-gh-tip-card {
            width: min(310px, calc(100vw - 32px));
            max-height: calc(100dvh - 80px);
            display: flex;
            flex-direction: column;
            background: var(--giay, #f5efe0);
            border: 1px solid #9d825d;
            border-radius: 8px;
            box-shadow: 0 8px 24px rgba(24, 14, 6, 0.38);
            color: #3d2b1a;
            overflow: hidden;
          }
          .nv-gh-tip-body {
            padding: 10px 12px;
            font-size: 12px;
            line-height: 1.4;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 5px;
          }
          .nv-gh-tip-meta { font-size: 11px; color: #7a5c39; font-weight: 600; }
          .nv-gh-ins-tabs {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px;
            padding: 6px 10px 0;
            flex: 0 0 auto;
          }
          .nv-gh-ins-tab {
            padding: 5px 6px;
            border: 1px solid #c2ab86;
            border-radius: 4px;
            background: rgba(255, 251, 242, 0.72);
            color: #5c4630;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
          }
          .nv-gh-ins-tab.active {
            background: rgba(235, 224, 202, 0.98);
            border-color: #7d241c;
            color: #7d241c;
          }
          .nv-gh-sec-title {
            font-size: 11.5px;
            font-weight: 700;
            color: #7d241c;
            border-bottom: 1px solid #cbb796;
            padding: 6px 0 2px;
            margin-top: 2px;
          }
          .nv-gh-km-board {
            position: relative;
            width: 100%;
            max-width: 288px;
            margin: 6px auto 4px;
            aspect-ratio: 1 / 1;
            display: grid;
            grid-template-columns: repeat(9, 1fr);
            grid-template-rows: repeat(9, 1fr);
            gap: 2px;
          }
          .nv-gh-km-cell {
            position: relative;
            border-radius: 3px;
            background: rgba(212, 198, 173, 0.45);
            border: 1px dashed rgba(154, 134, 102, 0.45);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            color: #7d241c;
            box-sizing: border-box;
          }
          .nv-gh-km-cell.empty {
            background: transparent;
            border-color: transparent;
            pointer-events: none;
          }
          .nv-gh-km-cell.open {
            background: rgba(114, 152, 194, 0.36);
            border: 1px solid rgba(86, 118, 156, 0.55);
          }
          .nv-gh-km-cell.open.el-kim { background: rgba(214, 189, 120, 0.38); border-color: rgba(168, 134, 52, 0.6); }
          .nv-gh-km-cell.open.el-moc { background: rgba(118, 178, 124, 0.38); border-color: rgba(74, 128, 78, 0.6); }
          .nv-gh-km-cell.open.el-thuy { background: rgba(108, 158, 206, 0.40); border-color: rgba(72, 116, 162, 0.6); }
          .nv-gh-km-cell.open.el-hoa { background: rgba(212, 124, 108, 0.38); border-color: rgba(168, 78, 62, 0.6); }
          .nv-gh-km-cell.open.el-tho { background: rgba(188, 156, 118, 0.40); border-color: rgba(142, 110, 72, 0.6); }
          .nv-gh-km-cell.open.el-bang { background: rgba(142, 196, 214, 0.40); border-color: rgba(88, 144, 164, 0.6); }
          .nv-gh-km-cell.open.el-loi { background: rgba(168, 132, 204, 0.38); border-color: rgba(122, 84, 158, 0.6); }
          .nv-gh-km-cell.open.el-am { background: rgba(126, 108, 156, 0.40); border-color: rgba(88, 70, 118, 0.6); }
          .nv-gh-km-cell.open.el-phong { background: rgba(132, 194, 178, 0.38); border-color: rgba(78, 142, 126, 0.6); }
          .nv-gh-km-cell.blocked {
            background: rgba(132, 118, 98, 0.34);
            border: 1px solid rgba(118, 104, 84, 0.45);
          }
          .nv-gh-km-cell.dan {
            background: rgba(249, 240, 224, 0.95);
            border: 1.5px solid #9b2c22;
            font-weight: 700;
            font-size: 12px;
            color: #9b2c22;
          }
          .nv-gh-km-dot {
            position: absolute;
            top: 2px;
            right: 2px;
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: #e5b832;
            border: 1px solid rgba(90, 64, 20, 0.6);
          }
          .nv-gh-km-piece {
            position: absolute;
            z-index: 3;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
            border: 1.5px solid #8a6c44;
            background: rgba(248, 240, 222, 0.94);
            box-shadow: 0 1px 4px rgba(34, 20, 10, 0.22);
            cursor: pointer;
            padding: 1px;
            overflow: hidden;
          }
          .nv-gh-km-piece.g-2 { border-color: #4f8c55; background: rgba(226, 241, 224, 0.95); }
          .nv-gh-km-piece.g-3 { border-color: #4a7db5; background: rgba(222, 235, 248, 0.95); }
          .nv-gh-km-piece.g-4 { border-color: #8458a6; background: rgba(235, 226, 245, 0.95); }
          .nv-gh-km-piece.g-5 { border-color: #c98632; background: rgba(250, 236, 212, 0.95); }
          .nv-gh-km-piece img {
            width: 100%;
            height: 100%;
            object-fit: contain;
            pointer-events: none;
          }
          .nv-gh-km-piece span {
            font-size: 9px;
            font-weight: 700;
            color: #5c2a1e;
            line-height: 1.05;
            text-align: center;
            word-break: break-word;
          }
          .nv-gh-tb-row {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            margin-top: 4px;
          }
          .nv-gh-tb-slot {
            width: 44px;
            height: 44px;
            border-radius: 5px;
            border: 1px dashed #b8a484;
            background: rgba(235, 224, 202, 0.45);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 9px;
            color: #7d674d;
            text-align: center;
            padding: 2px;
            cursor: default;
            overflow: hidden;
          }
          .nv-gh-tb-slot.filled {
            border-style: solid;
            border-color: #8c6b42;
            background: rgba(255, 250, 238, 0.94);
            cursor: pointer;
          }
          .nv-gh-tb-slot img { width: 100%; height: 100%; object-fit: contain; }
          .nv-gh-tip-head-row {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .nv-gh-tip-icon {
            width: 46px;
            height: 46px;
            flex: 0 0 auto;
            border-radius: 5px;
            border: 1px solid #b8a484;
            background: rgba(242, 232, 212, 0.85);
            object-fit: contain;
            padding: 2px;
          }
          .nv-gh-km-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 5px;
            margin-top: 6px;
          }
          .nv-gh-km-tile {
            border: 1px solid #c2ab86;
            background: rgba(255, 251, 242, 0.92);
            border-radius: 5px;
            padding: 6px 5px;
            text-align: center;
            cursor: pointer;
            font-size: 11px;
            color: #4a3520;
            display: flex;
            flex-direction: column;
            gap: 2px;
          }
          .nv-gh-km-tile b { color: #7d241c; font-size: 11px; line-height: 1.2; }
          .nv-gh-km-tile span { color: #7a5c39; font-size: 10px; }
          .nv-gh-tip-desc { font-size: 11.5px; color: #54402b; font-style: italic; margin-top: 2px; }
          .nv-gh-auto-btn {
            padding: 2px 7px;
            border-radius: 4px;
            border: 1px solid #b8a484;
            background: rgba(255, 251, 242, 0.9);
            color: #5c2a1e;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
          }
          .nv-gh-auto-btn.on {
            background: #7d241c;
            border-color: #5d1812;
            color: #fbecc8;
          }
          .nv-gh-skill-meta {
            display: block;
            font-size: 10px;
            font-weight: 500;
            color: #6d5840;
            margin-top: 1px;
          }
          .nv-gh-invite-bar {
            display: none;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 6px 10px;
            background: rgba(182, 130, 56, 0.14);
            border-bottom: 1px solid #c9b595;
            font-size: 11.5px;
            color: #5c2a1e;
            flex: 0 0 auto;
          }
          .nv-gh-invite-bar.show { display: flex; }
          .nv-gh-invite-btns { display: inline-flex; gap: 4px; flex: 0 0 auto; }
          .nv-gh-mini-btn {
            padding: 3px 8px;
            border-radius: 4px;
            border: 1px solid #8a4a3a;
            background: #7d241c;
            color: #fdf8ee;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
          }
          .nv-gh-mini-btn.ghost {
            background: rgba(255, 251, 242, 0.9);
            color: #5c2a1e;
            border-color: #b8a484;
          }
          .nv-gh-duel {
            position: absolute;
            inset: 0;
            z-index: 30;
            display: none;
            flex-direction: column;
            background: var(--giay, #f5efe0);
            color: #3d2b1a;
          }
          .nv-gh-duel.open { display: flex; }
          .nv-gh-duel-fighters {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            padding: 8px 10px;
            border-bottom: 1px solid #c9b595;
            background: rgba(235, 224, 202, 0.55);
            flex: 0 0 auto;
          }
          .nv-gh-fighter { font-size: 11.5px; min-width: 0; }
          .nv-gh-fighter-name { font-weight: 700; color: #7d241c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .nv-gh-fighter-realm { font-size: 10.5px; color: #6d5840; margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .nv-gh-hpbar { height: 7px; border-radius: 4px; background: #dcd0ba; overflow: hidden; margin-bottom: 2px; }
          .nv-gh-hpfill { height: 100%; background: #4a7a4c; transition: width 0.2s; }
          .nv-gh-hpfill.enemy { background: #9b352c; }
          .nv-gh-duel-log {
            flex: 1 1 auto;
            min-height: 0;
            overflow-y: auto;
            padding: 8px 10px;
            font-size: 11.5px;
            display: flex;
            flex-direction: column;
            gap: 4px;
            -webkit-overflow-scrolling: touch;
          }
          .nv-gh-duel-actions {
            padding: 7px 9px;
            border-top: 1px solid #c9b595;
            background: rgba(236, 226, 206, 0.72);
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            flex: 0 0 auto;
          }
          .nv-gh-duel-btn {
            flex: 1 1 calc(50% - 4px);
            padding: 6px 6px;
            border-radius: 4px;
            border: 1px solid #a08968;
            background: #fffdf7;
            color: #3d2b1a;
            font-size: 11.5px;
            font-weight: 600;
            cursor: pointer;
          }
          .nv-gh-duel-btn:disabled { opacity: 0.45; cursor: not-allowed; }
          .nv-gh-duel-btn.danger { border-color: #9e3d33; color: #7d241c; }
          .nv-gh-stat-row:last-child { border-bottom: none; }
        `;
        document.head.appendChild(st);
      };

      ensureStyle();

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'nv-gh-btn';
      btn.setAttribute('aria-label', 'Mở Kênh Thế Giới Giang Hồ');
      btn.setAttribute('aria-expanded', 'false');
      const dot = document.createElement('span');
      dot.className = 'nv-gh-dot';
      const btnText = document.createElement('span');
      btnText.textContent = 'Giang Hồ';
      btn.appendChild(dot);
      btn.appendChild(btnText);

      const panel = document.createElement('div');
      panel.id = 'nv-gh-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Kênh Thế Giới Giang Hồ');

      const head = document.createElement('div');
      head.className = 'nv-gh-head';
      const title = document.createElement('div');
      title.className = 'nv-gh-title';
      title.textContent = 'Kênh Thế Giới · Giang Hồ';
      const headActs = document.createElement('div');
      headActs.className = 'nv-gh-head-actions';
      const badge = document.createElement('span');
      badge.className = 'nv-gh-badge';
      badge.textContent = 'Chưa kết nối';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'nv-gh-icon-btn';
      closeBtn.title = 'Đóng';
      closeBtn.textContent = '×';
      headActs.appendChild(badge);
      headActs.appendChild(closeBtn);
      head.appendChild(title);
      head.appendChild(headActs);

      const statusBar = document.createElement('div');
      statusBar.className = 'nv-gh-status';
      statusBar.textContent = 'Tạm chưa thông truyền âm';

      const list = document.createElement('div');
      list.className = 'nv-gh-list';

      const whisperBar = document.createElement('div');
      whisperBar.className = 'nv-gh-whisper-bar';
      const whisperLabel = document.createElement('span');
      whisperLabel.textContent = '';
      const whisperClearBtn = document.createElement('button');
      whisperClearBtn.type = 'button';
      whisperClearBtn.className = 'nv-gh-whisper-clear';
      whisperClearBtn.title = 'Thoát nhắn mật';
      whisperClearBtn.textContent = '×';
      whisperBar.appendChild(whisperLabel);
      whisperBar.appendChild(whisperClearBtn);

      const noteBar = document.createElement('div');
      noteBar.className = 'nv-gh-note';

      const foot = document.createElement('div');
      foot.className = 'nv-gh-foot';
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = MAX_LEN;
      input.placeholder = 'Nhập lời truyền âm…';
      const sendBtn = document.createElement('button');
      sendBtn.type = 'button';
      sendBtn.className = 'nv-gh-send';
      sendBtn.textContent = 'Gửi';
      foot.appendChild(input);
      foot.appendChild(sendBtn);

      const inviteBar = document.createElement('div');
      inviteBar.className = 'nv-gh-invite-bar';
      const inviteText = document.createElement('span');
      const inviteBtns = document.createElement('div');
      inviteBtns.className = 'nv-gh-invite-btns';
      const inviteAccept = document.createElement('button');
      inviteAccept.type = 'button';
      inviteAccept.className = 'nv-gh-mini-btn';
      inviteAccept.textContent = 'Nhận lời';
      const inviteDecline = document.createElement('button');
      inviteDecline.type = 'button';
      inviteDecline.className = 'nv-gh-mini-btn ghost';
      inviteDecline.textContent = 'Từ chối';
      inviteBtns.appendChild(inviteAccept);
      inviteBtns.appendChild(inviteDecline);
      inviteBar.appendChild(inviteText);
      inviteBar.appendChild(inviteBtns);

      const duelOverlay = document.createElement('div');
      duelOverlay.className = 'nv-gh-duel';
      const duelHead = document.createElement('div');
      duelHead.className = 'nv-gh-head';
      const duelTitle = document.createElement('div');
      duelTitle.className = 'nv-gh-title';
      duelTitle.textContent = 'Tỉ Thí Giao Hữu';
      const duelClose = document.createElement('button');
      duelClose.type = 'button';
      duelClose.className = 'nv-gh-icon-btn';
      duelClose.textContent = '×';
      const duelHeadActs = document.createElement('div');
      duelHeadActs.className = 'nv-gh-head-actions';
      const duelAutoBtn = document.createElement('button');
      duelAutoBtn.type = 'button';
      duelAutoBtn.className = 'nv-gh-auto-btn';
      duelAutoBtn.textContent = 'Tự động';
      duelAutoBtn.setAttribute('aria-pressed', 'false');
      duelHeadActs.appendChild(duelAutoBtn);
      duelHeadActs.appendChild(duelClose);
      duelHead.appendChild(duelTitle);
      duelHead.appendChild(duelHeadActs);
      const duelFighters = document.createElement('div');
      duelFighters.className = 'nv-gh-duel-fighters';
      const duelLog = document.createElement('div');
      duelLog.className = 'nv-gh-duel-log';
      const duelActions = document.createElement('div');
      duelActions.className = 'nv-gh-duel-actions';
      duelOverlay.appendChild(duelHead);
      duelOverlay.appendChild(duelFighters);
      duelOverlay.appendChild(duelLog);
      duelOverlay.appendChild(duelActions);

      panel.appendChild(head);
      panel.appendChild(statusBar);
      panel.appendChild(inviteBar);
      panel.appendChild(list);
      panel.appendChild(duelOverlay);
      panel.appendChild(whisperBar);
      panel.appendChild(noteBar);
      panel.appendChild(foot);

      const menu = document.createElement('div');
      menu.id = 'nv-gh-menu';

      const inspectBackdrop = document.createElement('div');
      inspectBackdrop.id = 'nv-gh-inspect';
      const inspectCard = document.createElement('div');
      inspectCard.className = 'nv-gh-inspect-card';
      const inspectHead = document.createElement('div');
      inspectHead.className = 'nv-gh-head';
      const inspectTitle = document.createElement('div');
      inspectTitle.className = 'nv-gh-title';
      inspectTitle.textContent = 'Hồ Sơ Đạo Hữu';
      const inspectClose = document.createElement('button');
      inspectClose.type = 'button';
      inspectClose.className = 'nv-gh-icon-btn';
      inspectClose.textContent = '×';
      inspectHead.appendChild(inspectTitle);
      inspectHead.appendChild(inspectClose);
      const inspectBody = document.createElement('div');
      inspectBody.className = 'nv-gh-inspect-body';
      inspectCard.appendChild(inspectHead);
      inspectCard.appendChild(inspectBody);
      inspectBackdrop.appendChild(inspectCard);

      document.body.appendChild(panel);
      document.body.appendChild(menu);
      const itemTipBackdrop = document.createElement('div');
      itemTipBackdrop.id = 'nv-gh-item-tip';
      const itemTipCard = document.createElement('div');
      itemTipCard.className = 'nv-gh-tip-card';
      const itemTipHead = document.createElement('div');
      itemTipHead.className = 'nv-gh-head';
      const itemTipTitle = document.createElement('div');
      itemTipTitle.className = 'nv-gh-title';
      const itemTipClose = document.createElement('button');
      itemTipClose.type = 'button';
      itemTipClose.className = 'nv-gh-icon-btn';
      itemTipClose.textContent = '×';
      itemTipHead.appendChild(itemTipTitle);
      itemTipHead.appendChild(itemTipClose);
      const itemTipBody = document.createElement('div');
      itemTipBody.className = 'nv-gh-tip-body';
      itemTipCard.appendChild(itemTipHead);
      itemTipCard.appendChild(itemTipBody);
      itemTipBackdrop.appendChild(itemTipCard);

      itemTipClose.addEventListener('click', () => itemTipBackdrop.classList.remove('open'));
      itemTipBackdrop.addEventListener('click', (e) => {
        if (e.target === itemTipBackdrop) itemTipBackdrop.classList.remove('open');
      });

      const openItemTip = (detail) => {
        if (!detail) return;
        itemTipTitle.textContent = String(detail.name || 'Bảo vật');
        itemTipBody.textContent = '';
        const metaParts = [detail.pham, detail.loai, detail.he].filter((x) => x && x !== '—');
        if (detail.icon || metaParts.length) {
          const hdr = document.createElement('div');
          hdr.className = 'nv-gh-tip-head-row';
          if (detail.icon) {
            const ic = document.createElement('img');
            ic.className = 'nv-gh-tip-icon';
            ic.src = String(detail.icon);
            ic.alt = String(detail.name || '');
            ic.onerror = () => { ic.style.display = 'none'; };
            hdr.appendChild(ic);
          }
          if (metaParts.length) {
            const mt = document.createElement('div');
            mt.className = 'nv-gh-tip-meta';
            mt.textContent = metaParts.join(' · ');
            hdr.appendChild(mt);
          }
          itemTipBody.appendChild(hdr);
        }
        if (detail.heSo) {
          const r = document.createElement('div');
          r.className = 'nv-gh-stat-row';
          const lb = document.createElement('span');
          lb.textContent = 'Hệ số';
          const vl = document.createElement('b');
          vl.textContent = String(detail.heSo);
          r.appendChild(lb);
          r.appendChild(vl);
          itemTipBody.appendChild(r);
        }
        const stArr = Array.isArray(detail.stats) ? detail.stats : [];
        for (const stItem of stArr) {
          const r = document.createElement('div');
          r.className = 'nv-gh-stat-row';
          const lb = document.createElement('span');
          lb.textContent = String(stItem.label || '');
          const vl = document.createElement('b');
          vl.textContent = String(stItem.value || '');
          r.appendChild(lb);
          r.appendChild(vl);
          itemTipBody.appendChild(r);
        }
        if (detail.moTa) {
          const ds = document.createElement('div');
          ds.className = 'nv-gh-tip-desc';
          ds.textContent = String(detail.moTa);
          itemTipBody.appendChild(ds);
        }
        itemTipBackdrop.classList.add('open');
      };

      document.body.appendChild(inspectBackdrop);
      document.body.appendChild(itemTipBackdrop);

      let ws = null;
      let connected = false;
      let lastSendAt = 0;
      let noteTimer = null;
      let messages = [];
      let reconnectTimer = null;
      let activeTarget = null;
      let blockedByServer = false;
      let myServerId = '';
      let lastJoinedName = '';
      let whisperTarget = null;
      let pendingInvite = null;
      let activeDuel = null;
      let duelAuto = false;
      let duelAutoTimer = null;

      const clearDuelAutoTimer = () => {
        if (duelAutoTimer) {
          clearTimeout(duelAutoTimer);
          duelAutoTimer = null;
        }
      };

      const scheduleDuelAuto = () => {
        clearDuelAutoTimer();
        if (!duelAuto || !activeDuel || activeDuel.ended || activeDuel.turn !== 'me') return;
        duelAutoTimer = setTimeout(() => {
          duelAutoTimer = null;
          if (!duelAuto || !activeDuel || activeDuel.ended || activeDuel.turn !== 'me') return;
          const affordable = (activeDuel.me.combat.skills || [])
            .filter((sk) => activeDuel.me.spirit >= (sk.cost || 0) && !(activeDuel.me.cooldowns?.[sk.name] > 0))
            .sort((a, b) => (b.dmg || 0) - (a.dmg || 0));
          if (affordable.length > 0) {
            const sk = affordable[0];
            const action = { kind: 'skill', name: sk.name, dmg: sk.dmg, cost: sk.cost, cd: sk.cd || 0 };
            sendJson({ type: 'duel_action', duelId: activeDuel.id, toId: activeDuel.oppId, action });
            applyDuelAction(true, action);
          } else {
            const action = { kind: 'gather' };
            sendJson({ type: 'duel_action', duelId: activeDuel.id, toId: activeDuel.oppId, action });
            applyDuelAction(true, action);
          }
        }, 900);
      };

      duelAutoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        duelAuto = !duelAuto;
        duelAutoBtn.classList.toggle('on', duelAuto);
        duelAutoBtn.setAttribute('aria-pressed', duelAuto ? 'true' : 'false');
        if (duelAuto) scheduleDuelAuto();
        else clearDuelAutoTimer();
      });

      const addDuelLog = (txt) => {
        if (!activeDuel) return;
        activeDuel.log.push(String(txt || ''));
        if (activeDuel.log.length > 40) activeDuel.log = activeDuel.log.slice(-40);
      };

      const finishDuel = (won, reasonText, sendEnd = true) => {
        if (!activeDuel || activeDuel.ended) return;
        clearDuelAutoTimer();
        activeDuel.ended = true;
        const myRaw = readRawPlayerName(safeState(tt)?.run?.nhanVat);
        recordDuelResult(myRaw, won);
        addDuelLog(won ? `Chiến thắng! ${reasonText}` : `Thất bại! ${reasonText}`);
        duelTitle.textContent = won ? 'Tỉ Thí · Chiến Thắng' : 'Tỉ Thí · Thất Bại';
        if (sendEnd && activeDuel.oppId) {
          sendJson({ type: 'duel_end', duelId: activeDuel.id, toId: activeDuel.oppId, reason: reasonText });
        }
        renderDuel();
      };

      const applyDuelAction = (isMine, action) => {
        if (!activeDuel || activeDuel.ended || !action) return;
        const atk = isMine ? activeDuel.me : activeDuel.opp;
        const def = isMine ? activeDuel.opp : activeDuel.me;
        if (action.kind === 'concede') {
          finishDuel(!isMine, `${atk.name} nhận thua.`, false);
          return;
        }
        if (action.kind === 'gather') {
          const gain = Math.max(10, Math.round((atk.combat.spiritPerTurn || 10) * 1.5));
          atk.spirit = Math.min(atk.combat.spiritMax, atk.spirit + gain);
          atk.tempGuard = 0.15;
          addDuelLog(`${atk.name} tụ khí hồi ${gain} linh lực, gia cố hộ thể.`);
        } else if (action.kind === 'skill') {
          const cost = Math.max(0, Math.round(Number(action.cost) || 0));
          atk.spirit = Math.max(0, atk.spirit - cost);
          const guardEff = Math.min(0.85, (def.combat.guard || 0) + (def.tempGuard || 0));
          const rawDmg = Math.max(1, Math.round(Number(action.dmg) || atk.combat.spellPower || 10));
          const dmg = Math.max(1, Math.round(rawDmg * (1 - guardEff)));
          def.tempGuard = 0;
          def.hp = Math.max(0, def.hp - dmg);
          addDuelLog(`${atk.name} thi triển ${action.name || 'Chiêu thức'}, gây ${dmg} sát thương.`);
          const cdTurns = Math.max(0, Math.round(Number(action.cd) || 0));
          if (cdTurns > 0 && action.name) {
            atk.cooldowns[action.name] = cdTurns + 1;
          }
          if (def.hp <= 0) {
            finishDuel(isMine, `${def.name} cạn khí huyết.`, false);
            return;
          }
        }
        activeDuel.turn = isMine ? 'opp' : 'me';
        const nextF = activeDuel.turn === 'me' ? activeDuel.me : activeDuel.opp;
        nextF.spirit = Math.min(nextF.combat.spiritMax, nextF.spirit + (nextF.combat.spiritPerTurn || 10));
        if (nextF.cooldowns && typeof nextF.cooldowns === 'object') {
          for (const k of Object.keys(nextF.cooldowns)) {
            if (nextF.cooldowns[k] > 1) nextF.cooldowns[k] -= 1;
            else delete nextF.cooldowns[k];
          }
        }
        renderDuel();
      };

      const renderDuel = () => {
        if (!activeDuel) {
          duelOverlay.classList.remove('open');
          return;
        }
        duelOverlay.classList.add('open');
        duelFighters.textContent = '';
        const mkFighterCard = (f, isEnemy) => {
          const box = document.createElement('div');
          box.className = 'nv-gh-fighter';
          const nm = document.createElement('div');
          nm.className = 'nv-gh-fighter-name';
          appendTaggedName(nm, f.name);
          const rl = document.createElement('div');
          rl.className = 'nv-gh-fighter-realm';
          rl.textContent = f.fullRealm || f.realm || '—';
          const bar = document.createElement('div');
          bar.className = 'nv-gh-hpbar';
          const fill = document.createElement('div');
          fill.className = isEnemy ? 'nv-gh-hpfill enemy' : 'nv-gh-hpfill';
          const pct = Math.max(0, Math.min(100, Math.round((f.hp / Math.max(1, f.combat.maxHp)) * 100)));
          fill.style.width = `${pct}%`;
          bar.appendChild(fill);
          const stLine = document.createElement('div');
          stLine.textContent = `KH ${f.hp}/${f.combat.maxHp} · LL ${f.spirit}/${f.combat.spiritMax}`;
          box.appendChild(nm);
          box.appendChild(rl);
          box.appendChild(bar);
          box.appendChild(stLine);
          return box;
        };
        duelFighters.appendChild(mkFighterCard(activeDuel.me, false));
        duelFighters.appendChild(mkFighterCard(activeDuel.opp, true));

        duelLog.textContent = '';
        for (const line of activeDuel.log) {
          const p = document.createElement('div');
          p.textContent = line;
          duelLog.appendChild(p);
        }
        duelLog.scrollTop = duelLog.scrollHeight;

        duelActions.textContent = '';
        if (activeDuel.ended) {
          const closeB = document.createElement('button');
          closeB.type = 'button';
          closeB.className = 'nv-gh-duel-btn';
          closeB.textContent = 'Rời lôi đài';
          closeB.addEventListener('click', () => {
            activeDuel = null;
            renderDuel();
          });
          duelActions.appendChild(closeB);
          return;
        }

        const isMyTurn = activeDuel.turn === 'me';
        duelTitle.textContent = isMyTurn ? 'Tỉ Thí · Lượt của bạn' : 'Tỉ Thí · Lượt đối phương';
        for (const sk of (activeDuel.me.combat.skills || []).slice(0, 4)) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'nv-gh-duel-btn';
          b.textContent = sk.name;
          const metaSp = document.createElement('span');
          metaSp.className = 'nv-gh-skill-meta';
          const parts = [];
          parts.push(sk.cost > 0 ? `${sk.cost} linh` : '0 linh');
          if (sk.dmg > 0) parts.push(`~${sk.dmg}`);
          if (sk.he) parts.push(sk.he);
          const cdLeft = Number(activeDuel.me.cooldowns?.[sk.name] || 0);
          if (cdLeft > 0) parts.push(`Hồi ${cdLeft} lượt`);
          metaSp.textContent = parts.join(' · ');
          b.appendChild(metaSp);
          b.disabled = !isMyTurn || activeDuel.me.spirit < sk.cost || cdLeft > 0;
          b.addEventListener('click', () => {
            if (!activeDuel || activeDuel.turn !== 'me' || activeDuel.ended) return;
            const action = { kind: 'skill', name: sk.name, dmg: sk.dmg, cost: sk.cost, cd: sk.cd || 0 };
            sendJson({ type: 'duel_action', duelId: activeDuel.id, toId: activeDuel.oppId, action });
            applyDuelAction(true, action);
          });
          duelActions.appendChild(b);
        }
        const gatherB = document.createElement('button');
        gatherB.type = 'button';
        gatherB.className = 'nv-gh-duel-btn';
        gatherB.textContent = 'Tụ khí';
        gatherB.disabled = !isMyTurn;
        gatherB.addEventListener('click', () => {
          if (!activeDuel || activeDuel.turn !== 'me' || activeDuel.ended) return;
          const action = { kind: 'gather' };
          sendJson({ type: 'duel_action', duelId: activeDuel.id, toId: activeDuel.oppId, action });
          applyDuelAction(true, action);
        });
        duelActions.appendChild(gatherB);

        const concedeB = document.createElement('button');
        concedeB.type = 'button';
        concedeB.className = 'nv-gh-duel-btn danger';
        concedeB.textContent = 'Nhận thua';
        concedeB.addEventListener('click', () => {
          if (!activeDuel || activeDuel.ended) return;
          sendJson({ type: 'duel_action', duelId: activeDuel.id, toId: activeDuel.oppId, action: { kind: 'concede' } });
          applyDuelAction(true, { kind: 'concede' });
        });
        duelActions.appendChild(concedeB);
        if (isMyTurn && duelAuto) scheduleDuelAuto();
      };

      let activePvpRoom = null;
      let activePvpDuelId = '';
      let activePvpOppId = '';
      let pvpMsgHandler = null;
      let pvpCloseHandler = null;

      const readPvpSessionMod = () => {
        try {
          const entry = globalThis.__tuTienPatch?.['hud/screens/pvp/pvpSession'];
          if (!entry || typeof entry[1] !== 'function') return null;
          const names = String(entry[0] || '').split(',').map((x) => x.trim());
          const vals = entry[1]();
          const out = {};
          for (let i = 0; i < names.length; i++) out[names[i]] = vals[i];
          return out;
        } catch {
          return null;
        }
      };

      const tryOpenNativePvpRoom = (duelId, oppId, isChallenger) => {
        const st = safeState(tt);
        if (!st?.run || st.run.ketThuc) return false;
        if (st.run.tran) {
          showNote('Hãy kết thúc trận đang giao chiến trước khi tỉ thí.');
          return true;
        }
        const pvpMod = readPvpSessionMod();
        const game = tt?.game;
        if (!pvpMod || !game || typeof pvpMod.startHost !== 'function' || typeof pvpMod.startGuest !== 'function') {
          return false;
        }
        try {
          const transport = {
            send(raw) {
              sendJson({ type: 'duel_pvp_msg', duelId, toId: oppId, data: String(raw || '') });
            },
            onMessage(cb) { pvpMsgHandler = cb; },
            onClose(cb) { pvpCloseHandler = cb; },
            close() {
              pvpMsgHandler = null;
              pvpCloseHandler = null;
              activePvpRoom = null;
              activePvpDuelId = '';
              activePvpOppId = '';
            },
          };
          if (typeof pvpMod.resetPvp === 'function') pvpMod.resetPvp();
          if (typeof pvpMod.set === 'function') pvpMod.set({ open: true });
          const session = isChallenger
            ? pvpMod.startHost(game, transport, 'nam_viet')
            : pvpMod.startGuest(game, transport, 'nam_viet');
          activePvpRoom = session;
          activePvpDuelId = duelId;
          activePvpOppId = oppId;
          if (session && typeof session.subscribe === 'function') {
            const unsub = session.subscribe(() => {
              if (session.status !== 'het' && session.status !== 'huy') return;
              try { if (typeof unsub === 'function') unsub(); } catch {}
              if (session.status === 'het') {
                const res = isChallenger
                  ? safeState(tt)?.run?.tran?.ketThuc
                  : session.ketQua;
                if (res === 'thang' || res === 'ban_thang' || res === 'thua' || res === 'ban_thua') {
                  const won = res === 'thang' || res === 'ban_thang';
                  recordDuelResult(readRawPlayerName(safeState(tt)?.run?.nhanVat), won);
                }
              }
              activePvpRoom = null;
              activePvpDuelId = '';
              activePvpOppId = '';
              pvpMsgHandler = null;
              pvpCloseHandler = null;
            });
          }
          // Thu gọn khung chat để thấy trọn vẹn lôi đài thủy mặc gốc
          panel.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
          closeMenu();
          return true;
        } catch {
          activePvpRoom = null;
          pvpMsgHandler = null;
          pvpCloseHandler = null;
          return false;
        }
      };

      const startDuel = (duelId, oppId, mySnap, oppSnap, isChallenger) => {
        const me = {
          name: mySnap.name || 'Đạo Hữu',
          fullRealm: mySnap.fullRealm || mySnap.realm || '—',
          combat: mySnap.combat,
          hp: mySnap.combat.maxHp,
          spirit: Math.min(mySnap.combat.spiritMax, mySnap.combat.spiritPerTurn * 2),
          tempGuard: 0,
          cooldowns: {},
        };
        const opp = {
          name: oppSnap.name || 'Đạo Hữu',
          fullRealm: oppSnap.fullRealm || oppSnap.realm || '—',
          combat: oppSnap.combat,
          hp: oppSnap.combat.maxHp,
          spirit: Math.min(oppSnap.combat.spiritMax, oppSnap.combat.spiritPerTurn * 2),
          tempGuard: 0,
          cooldowns: {},
        };
        const myFirst = me.combat.speed > opp.combat.speed || (me.combat.speed === opp.combat.speed && isChallenger);
        activeDuel = {
          id: duelId,
          oppId,
          me,
          opp,
          turn: myFirst ? 'me' : 'opp',
          ended: false,
          log: [`Lôi đài khai mở: ${me.name} giao hữu cùng ${opp.name}.`, myFirst ? 'Bạn ra chiêu trước.' : `${opp.name} ra chiêu trước.`],
        };
        if (tryOpenNativePvpRoom(duelId, oppId, isChallenger)) {
          return;
        }
        panel.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        positionPanelBelowHud();
        renderDuel();
      };

      inviteAccept.addEventListener('click', () => {
        if (!pendingInvite) return;
        const inv = pendingInvite;
        pendingInvite = null;
        inviteBar.classList.remove('show');
        const mySnap = readPlayerSnapshot(true);
        sendJson({ type: 'duel_accept', duelId: inv.duelId, toId: inv.fromId, snapshot: mySnap });
        startDuel(inv.duelId, inv.fromId, mySnap, inv.snapshot, false);
      });
      inviteDecline.addEventListener('click', () => {
        if (!pendingInvite) return;
        const inv = pendingInvite;
        pendingInvite = null;
        inviteBar.classList.remove('show');
        sendJson({ type: 'duel_decline', duelId: inv.duelId, toId: inv.fromId });
      });
      duelClose.addEventListener('click', () => {
        clearDuelAutoTimer();
        if (activeDuel && !activeDuel.ended) {
          sendJson({ type: 'duel_action', duelId: activeDuel.id, toId: activeDuel.oppId, action: { kind: 'concede' } });
          finishDuel(false, 'Bạn đã rời lôi đài.', true);
        }
        activeDuel = null;
        renderDuel();
      });

      const setWhisperTarget = (tgt) => {
        if (tgt && tgt.toId) {
          whisperTarget = { toId: String(tgt.toId), name: String(tgt.name || 'Đạo Hữu') };
          whisperLabel.textContent = `Nhắn mật tới ${whisperTarget.name}`;
          whisperBar.classList.add('show');
          input.placeholder = `Nhắn mật tới ${whisperTarget.name}…`;
        } else {
          whisperTarget = null;
          whisperLabel.textContent = '';
          whisperBar.classList.remove('show');
          input.placeholder = 'Nhập lời truyền âm…';
        }
      };

      whisperClearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setWhisperTarget(null);
        input.focus();
      });

      const showNote = (txt) => {
        noteBar.textContent = String(txt || '');
        noteBar.classList.toggle('show', !!txt);
        if (noteTimer) clearTimeout(noteTimer);
        if (txt) {
          noteTimer = setTimeout(() => {
            noteBar.classList.remove('show');
          }, 2200);
        }
      };

      const setStatus = (isOn, text, onlineCount) => {
        connected = !!isOn;
        dot.classList.toggle('online', connected);
        if (connected) {
          const cnt = typeof onlineCount === 'number' ? onlineCount : 1;
          badge.textContent = `${cnt} trực tuyến`;
          statusBar.textContent = text || 'Đã kết nối Kênh Thế Giới';
        } else {
          badge.textContent = 'Chưa kết nối';
          statusBar.textContent = text || 'Tạm chưa thông truyền âm';
        }
      };

      const sendJson = (obj) => {
        if (!ws || ws.readyState !== 1) return false;
        try {
          ws.send(JSON.stringify(obj));
          return true;
        } catch {
          return false;
        }
      };

      const closeMenu = () => {
        menu.classList.remove('open');
        activeTarget = null;
      };

      const openInspect = (profile) => {
        inspectBody.textContent = '';
        const name = String(profile?.name || 'Đạo Hữu');
        inspectTitle.textContent = 'Hồ Sơ · ';
        appendTaggedName(inspectTitle, name);
        const s = profile?.stats || {};
        const rNv = profile?.remoteNv || null;
        const detailsArr = Array.isArray(rNv?.kmPieces) && rNv.kmPieces.length
          ? rNv.kmPieces
          : (Array.isArray(s.kinhMachItemDetails) ? s.kinhMachItemDetails : []);

        const tabs = document.createElement('div');
        tabs.className = 'nv-gh-ins-tabs';
        const tabCanCo = document.createElement('button');
        tabCanCo.type = 'button';
        tabCanCo.className = 'nv-gh-ins-tab active';
        tabCanCo.textContent = 'Căn cơ';
        const tabKm = document.createElement('button');
        tabKm.type = 'button';
        tabKm.className = 'nv-gh-ins-tab';
        tabKm.textContent = 'Kinh mạch';
        tabs.appendChild(tabCanCo);
        tabs.appendChild(tabKm);

        const bodyWrap = document.createElement('div');
        bodyWrap.style.display = 'flex';
        bodyWrap.style.flexDirection = 'column';
        bodyWrap.style.gap = '6px';

        const mkRow = (label, val) => {
          const row = document.createElement('div');
          row.className = 'nv-gh-stat-row';
          const lb = document.createElement('span');
          lb.textContent = label;
          const vl = document.createElement('b');
          vl.textContent = String(val);
          row.appendChild(lb);
          row.appendChild(vl);
          return row;
        };

        const mkSec = (title) => {
          const t = document.createElement('div');
          t.className = 'nv-gh-sec-title';
          t.textContent = title;
          return t;
        };
        const INJURY_LABELS = ['Lành lặn', 'Thương nhẹ', 'Thương nặng', 'Trọng thương'];

        const renderCanCo = () => {
          tabCanCo.classList.add('active');
          tabKm.classList.remove('active');
          bodyWrap.textContent = '';

          const safeLabel = (v) => {
            const str = String(v || '').trim();
            if (!str) return '';
            return /^[a-z0-9_]+(\.[a-z0-9_]+)+$/i.test(str) || /^[a-z0-9]+_[a-z0-9_]+$/i.test(str) ? '' : str;
          };
          bodyWrap.appendChild(mkSec('Cơ bản'));
          const basicRows = [
            ['Cảnh giới', profile?.fullRealm || rNv?.fullRealm || s.realm || profile?.realm || '—'],
            ['Tu vi', rNv?.tuVi !== undefined ? String(rNv.tuVi) : ''],
            ['Đường tu', safeLabel(rNv?.duongTu)],
            ['Đạo thống', safeLabel(rNv?.daoThong)],
            ['Đạo lộ', safeLabel(rNv?.daoLo)],
            ['Xuất thân', safeLabel(rNv?.xuatThan)],
            ['Tuổi', rNv?.tuoi !== undefined ? String(rNv.tuoi) : ''],
            ['Khí huyết', s.khiHuyet || '—'],
            ['Pháp lực', s.phapLuc || '—'],
            ['Tốc độ', s.tocDo || '—'],
            ['Hộ thể', s.hoThe || '—'],
            ['Linh lực', s.linhLuc || '—'],
            ['Thương thế', rNv?.thuongThe !== undefined ? (INJURY_LABELS[rNv.thuongThe] || 'Lành lặn') : ''],
          ];
          if (rNv?.linhThach !== undefined) {
            let ltStr = String(rNv.linhThach);
            try { ltStr = Math.floor(rNv.linhThach).toLocaleString('vi-VN'); } catch {}
            basicRows.push(['Linh thạch', ltStr]);
          }
          for (const [label, val] of basicRows) {
            if (val !== '' && val !== undefined && val !== null) bodyWrap.appendChild(mkRow(label, val));
          }

          const tcRows = [
            ['Linh căn', safeLabel(rNv?.linhCan)],
            ['Thể chất', safeLabel(rNv?.theChat)],
          ].filter(([, v]) => v);
          if (tcRows.length) {
            bodyWrap.appendChild(mkSec('Tư chất'));
            for (const [label, val] of tcRows) bodyWrap.appendChild(mkRow(label, val));
          }

          const cs = rNv?.chiSo || {};
          const csRows = [
            ['Thần thức', cs.than_thuc],
            ['Ngộ tính', cs.ngo_tinh],
            ['Khí vận', cs.khi_van],
            ['Thân pháp', cs.than_phap],
            ['Căn cốt', cs.can_cot],
            ['Đạo tâm', cs.dao_tam],
            ['Tâm ma', cs.tam_ma],
          ].filter(([, v]) => v !== undefined && v !== null && v !== '');
          if (csRows.length) {
            bodyWrap.appendChild(mkSec('Chỉ số'));
            for (const [label, val] of csRows) bodyWrap.appendChild(mkRow(label, Math.round(Number(val)) || val));
          }

          bodyWrap.appendChild(mkSec('Chiêu thức & Giao đấu'));
          bodyWrap.appendChild(mkRow('Chiêu thức', s.chieuThuc || '—'));
          bodyWrap.appendChild(mkRow('Ngự linh', rNv?.nguLinh || s.nguLinh || '—'));
          bodyWrap.appendChild(mkRow('Chiến tích Tỉ thí', rNv?.duelRecord || s.duelRecord || '0 thắng · 0 thua'));
        };

        const renderKm = () => {
          tabKm.classList.add('active');
          tabCanCo.classList.remove('active');
          bodyWrap.textContent = '';
          bodyWrap.appendChild(mkRow('Huyệt đạo', s.kinhMach || (rNv?.kmTotal ? `${rNv.kmOpen}/${rNv.kmTotal} huyệt thông` : '—')));

          const rawGrid = rNv?.kmGrid;
          const fallbackCells = [
            null,null,'b','b','b','b','b',null,null,
            null,'b','b','b','b','b','b','b',null,
            'b','b','b','o','o','o','b','b','b',
            'b','b','o','o','o','o','o','b','b',
            'b','b','o','o','d','o','o','b','b',
            'b','b','o','o','o','o','o','b','b',
            'b','b','b','o','o','o','b','b','b',
            null,'b','b','b','b','b','b','b',null,
            null,null,'b','b','b','b','b',null,null,
          ];
          const gridW = Number(rawGrid?.w) > 0 ? Number(rawGrid.w) : 9;
          const gridH = Number(rawGrid?.h) > 0 ? Number(rawGrid.h) : 9;
          const hasValidGrid = rawGrid && Array.isArray(rawGrid.cells) && rawGrid.cells.length === gridW * gridH;
          const gridCells = hasValidGrid ? rawGrid.cells : fallbackCells;
          const gridMau = hasValidGrid && Array.isArray(rawGrid.mau) ? rawGrid.mau : [];
          if (gridCells.length === gridW * gridH) {
            const board = document.createElement('div');
            board.className = 'nv-gh-km-board';
            board.style.gridTemplateColumns = `repeat(${gridW}, 1fr)`;
            board.style.gridTemplateRows = `repeat(${gridH}, 1fr)`;
            board.style.aspectRatio = `${gridW} / ${gridH}`;
            const maxDim = Math.max(gridW, gridH);
            const cellPx = Math.max(20, Math.min(32, Math.floor(300 / maxDim)));
            const isDesktop = (typeof window !== 'undefined' && window.innerWidth >= 900); const targetMax = isDesktop ? 340 : 300; const dCellPx = Math.max(20, Math.min(34, Math.floor(targetMax / maxDim))); board.style.maxWidth = `${Math.min(isDesktop ? 340 : 316, dCellPx * gridW + (gridW - 1) * 2)}px`;
            for (let i = 0; i < gridCells.length; i++) {
              const cellCode = gridCells[i];
              const cell = document.createElement('div');
              if (!cellCode) {
                cell.className = 'nv-gh-km-cell empty';
              } else if (cellCode === 'd') {
                cell.className = 'nv-gh-km-cell dan';
                cell.textContent = '丹';
              } else {
                const isOpen = cellCode[0] === 'o';
                const elKey = String(gridMau[i] || '').replace(/[^a-z_]/gi, '');
                cell.className = isOpen
                  ? (`nv-gh-km-cell open${elKey ? ` el-${elKey}` : ''}`)
                  : 'nv-gh-km-cell blocked';
                if (cellCode.endsWith('*')) {
                  const dotEl = document.createElement('span');
                  dotEl.className = 'nv-gh-km-dot';
                  cell.appendChild(dotEl);
                }
              }
              board.appendChild(cell);
            }
            const placed = hasValidGrid && Array.isArray(rawGrid.placed) ? rawGrid.placed : [];
            for (const p of placed) {
              const btnP = document.createElement('button');
              btnP.type = 'button';
              const gNum = Number(p.gradeNum) || 1;
              btnP.className = `nv-gh-km-piece g-${Math.min(5, Math.max(1, gNum))}`;
              btnP.style.left = `${(p.x / gridW) * 100}%`;
              btnP.style.top = `${(p.y / gridH) * 100}%`;
              btnP.style.width = `${(p.w / gridW) * 100}%`;
              btnP.style.height = `${(p.h / gridH) * 100}%`;
              if (p.icon) {
                const im = document.createElement('img');
                im.src = String(p.icon);
                im.alt = String(p.name || '');
                im.onerror = () => { im.remove(); const sp = document.createElement('span'); sp.textContent = String(p.name || ''); btnP.appendChild(sp); };
                btnP.appendChild(im);
              } else {
                const sp = document.createElement('span');
                sp.textContent = String(p.name || '');
                btnP.appendChild(sp);
              }
              btnP.addEventListener('click', (e) => {
                e.stopPropagation();
                openItemTip(p);
              });
              board.appendChild(btnP);
            }
            bodyWrap.appendChild(board);
          } else if (detailsArr.length > 0) {
            const grid = document.createElement('div');
            grid.className = 'nv-gh-km-grid';
            for (const det of detailsArr) {
              const tile = document.createElement('button');
              tile.type = 'button';
              tile.className = 'nv-gh-km-tile';
              const b = document.createElement('b');
              b.textContent = String(det.name || 'Bảo vật');
              const sp = document.createElement('span');
              sp.textContent = [det.pham, det.he].filter(Boolean).join(' · ') || '—';
              tile.appendChild(b);
              tile.appendChild(sp);
              tile.addEventListener('click', (e) => {
                e.stopPropagation();
                openItemTip(det);
              });
              grid.appendChild(tile);
            }
            bodyWrap.appendChild(grid);
          } else {
            bodyWrap.appendChild(mkRow('Mảnh đã khảm', s.kinhMachItems || 'Chưa khảm'));
          }

          if (Array.isArray(rNv?.trangBi) && rNv.trangBi.length > 0) {
            bodyWrap.appendChild(mkSec('Trang bị'));
            const tbRow = document.createElement('div');
            tbRow.className = 'nv-gh-tb-row';
            for (const slot of rNv.trangBi) {
              const el = document.createElement(slot.item ? 'button' : 'div');
              if (slot.item) el.type = 'button';
              el.className = slot.item ? 'nv-gh-tb-slot filled' : 'nv-gh-tb-slot';
              if (slot.item?.icon) {
                const im = document.createElement('img');
                im.src = String(slot.item.icon);
                im.alt = String(slot.item.name || slot.label);
                el.appendChild(im);
              } else {
                el.textContent = String(slot.item?.name || slot.label || '');
              }
              if (slot.item) {
                el.addEventListener('click', (e) => {
                  e.stopPropagation();
                  openItemTip(slot.item);
                });
              }
              tbRow.appendChild(el);
            }
            bodyWrap.appendChild(tbRow);
          }
        };

        tabCanCo.addEventListener('click', renderCanCo);
        tabKm.addEventListener('click', renderKm);

        inspectBody.appendChild(tabs);
        inspectBody.appendChild(bodyWrap);
        renderCanCo();
        inspectBackdrop.classList.add('open');
      };

      const openPlayerMenu = (anchorEl, msg) => {
        const targetName = String(msg?.name || '').trim();
        if (!targetName) return;
        activeTarget = { fromId: String(msg?.fromId || ''), name: targetName };
        menu.textContent = '';

        const mHead = document.createElement('div');
        mHead.className = 'nv-gh-menu-head';
        appendTaggedName(mHead, targetName);
        menu.appendChild(mHead);

        const mkItem = (label, disabled, onClick) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'nv-gh-menu-item';
          const sp = document.createElement('span');
          sp.textContent = label;
          b.appendChild(sp);
          if (disabled) {
            b.disabled = true;
            const soon = document.createElement('span');
            soon.className = 'nv-gh-soon';
            soon.textContent = 'Sắp ra mắt';
            b.appendChild(soon);
          } else {
            b.addEventListener('click', (e) => {
              e.stopPropagation();
              const tgt = activeTarget;
              closeMenu();
              onClick(tgt);
            });
          }
          menu.appendChild(b);
        };

        mkItem('Xem thông tin', false, (tgt) => {
          if (!tgt || !tgt.fromId) {
            showNote('Không thể xem thông tin đạo hữu này.');
            return;
          }
          if (myServerId && tgt.fromId === myServerId) {
            openInspect(readPlayerSnapshot());
            return;
          }
          if (!sendJson({ type: 'inspect_req', targetId: tgt.fromId })) {
            showNote('Tạm thời chưa thông truyền âm.');
          }
        });
        mkItem('Nhắn mật', false, (tgt) => {
          if (!tgt || !tgt.fromId) {
            showNote('Không thể nhắn mật tới đạo hữu này.');
            return;
          }
          if (myServerId && tgt.fromId === myServerId) {
            showNote('Không thể tự nhắn mật cho chính mình.');
            return;
          }
          setWhisperTarget({ toId: tgt.fromId, name: tgt.name });
          input.focus();
        });
        mkItem('Tỉ thí', false, (tgt) => {
          if (!tgt || !tgt.fromId) {
            showNote('Không thể mời tỉ thí đạo hữu này.');
            return;
          }
          if (myServerId && tgt.fromId === myServerId) {
            showNote('Không thể tự tỉ thí với chính mình.');
            return;
          }
          if (activeDuel && !activeDuel.ended) {
            showNote('Bạn đang ở trên lôi đài tỉ thí.');
            return;
          }
          const mySnap = readPlayerSnapshot(true);
          const duelId = 'dl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
          if (sendJson({ type: 'duel_invite', duelId, toId: tgt.fromId, fromName: mySnap.name, snapshot: mySnap })) {
            showNote(`Đã gửi lời mời tỉ thí tới ${tgt.name}.`);
          } else {
            showNote('Tạm thời chưa thông truyền âm.');
          }
        });
        mkItem('Mời đội', true);
        mkItem('Trao đổi', true);

        const rect = anchorEl.getBoundingClientRect();
        menu.classList.add('open');
        const mw = menu.offsetWidth || 168;
        const mh = menu.offsetHeight || 190;
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - mw - 8));
        const top = Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - mh - 8));
        menu.style.left = `${left}px`;
        menu.style.top = `${top}px`;
      };

      const renderMessages = () => {
        list.textContent = '';
        if (!messages.length) {
          const empty = document.createElement('div');
          empty.className = 'nv-gh-msg sys';
          empty.textContent = connected
            ? 'Chưa có lời truyền âm nào. Hãy mở lời trước.'
            : 'Tạm thời chưa thông truyền âm. Xin thử lại sau.';
          list.appendChild(empty);
          return;
        }
        for (const m of messages) {
          const row = document.createElement('div');
          if (m.kind === 'sys') {
            row.className = 'nv-gh-msg sys';
            row.textContent = String(m.text || '');
            list.appendChild(row);
            continue;
          }
          row.className = m.kind === 'whisper' ? 'nv-gh-msg whisper' : 'nv-gh-msg';
          if (m.kind === 'whisper') {
            const tag = document.createElement('span');
            tag.className = 'nv-gh-realm';
            tag.textContent = m.to ? `[Mật → ${m.to}]` : '[Mật]';
            row.appendChild(tag);
          }
          const sender = document.createElement('button');
          sender.type = 'button';
          sender.className = 'nv-gh-sender';
          appendTaggedName(sender, m.name || 'Đạo Hữu');
          sender.appendChild(document.createTextNode(':'));
          sender.addEventListener('click', (e) => {
            e.stopPropagation();
            openPlayerMenu(sender, m);
          });
          row.appendChild(sender);
          const body = document.createElement('span');
          body.textContent = String(m.text || '');
          row.appendChild(body);
          list.appendChild(row);
        }
        list.scrollTop = list.scrollHeight;
      };

      const pushMessage = (m) => {
        messages.push(m);
        if (messages.length > MAX_MESSAGES) messages = messages.slice(messages.length - MAX_MESSAGES);
        renderMessages();
      };

      const disconnect = () => {
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        if (ws) {
          try { ws.onclose = null; ws.onerror = null; ws.onmessage = null; ws.close(); } catch {}
          ws = null;
        }
        myServerId = '';
        lastJoinedName = '';
        setStatus(false, 'Tạm chưa thông truyền âm');
      };

      const connect = () => {
        disconnect();
        blockedByServer = false;
        if (!isNamVietActive()) {
          setStatus(false, 'Kênh Giang Hồ chỉ hỗ trợ bản đồ Nam Việt.');
          renderMessages();
          return;
        }
        const url = readServerUrl();
        if (!isValidWsUrl(url)) {
          setStatus(false, 'Tạm chưa thông truyền âm');
          renderMessages();
          return;
        }
        if (typeof WebSocket === 'undefined') {
          setStatus(false, 'Không thể mở truyền âm trên thiết bị này');
          return;
        }
        setStatus(false, 'Đang kết nối…');
        try {
          const sock = new WebSocket(url);
          ws = sock;
          sock.onopen = () => {
            if (ws !== sock) return;
            const snap = readPlayerSnapshot();
            setStatus(true, 'Đã kết nối Kênh Thế Giới');
            if (snap.rawName) lastJoinedName = snap.name;
            sendJson({ type: 'join', modId: MOD_ID, mapId: MAP_ID, modVersion: MOD_VERSION, id: snap.id, name: snap.name, realm: snap.realm, stats: snap.stats });
            renderMessages();
          };
          sock.onmessage = (ev) => {
            if (ws !== sock) return;
            let data;
            try { data = JSON.parse(String(ev?.data || '')); } catch { return; }
            if (!data || typeof data !== 'object') return;
            if (data.type === 'history' && Array.isArray(data.messages)) {
              if (typeof data.id === 'string' && data.id) myServerId = data.id;
              messages = data.messages.slice(-MAX_MESSAGES).map((m) => ({
                kind: 'chat',
                id: String(m?.id || ''),
                fromId: String(m?.fromId || ''),
                name: String(m?.name || 'Đạo Hữu'),
                realm: String(m?.realm || ''),
                text: String(m?.text ?? '').slice(0, MAX_LEN),
                ts: m?.ts,
              }));
              if (Number.isFinite(Number(data.online_count)) && Number(data.online_count) >= 0) {
                setStatus(true, 'Đã kết nối Kênh Thế Giới', Math.round(Number(data.online_count)));
              }
              renderMessages();
            } else if (data.type === 'chat') {
              const m = data.msg && typeof data.msg === 'object' ? data.msg : data;
              pushMessage({
                kind: 'chat',
                id: String(m.id || ''),
                fromId: String(m.fromId || ''),
                name: String(m.name || 'Đạo Hữu'),
                realm: String(m.realm || ''),
                text: String(m.text ?? '').slice(0, MAX_LEN),
                ts: m.ts,
              });
            } else if (data.type === 'whisper') {
              const m = data.msg && typeof data.msg === 'object' ? data.msg : data;
              pushMessage({
                kind: 'whisper',
                id: String(m.id || ''),
                fromId: String(m.fromId || m.id || ''),
                name: String(m.fromName || m.name || 'Đạo Hữu'),
                realm: String(m.fromRealm || m.realm || ''),
                toId: String(m.toId || ''),
                to: String(m.toName || m.to || ''),
                text: String(m.text ?? '').slice(0, MAX_LEN),
                ts: m.ts,
              });
            } else if (data.type === 'online_count') {
              const cnt = Number(data.count);
              if (Number.isFinite(cnt) && cnt >= 0) {
                setStatus(true, 'Đã kết nối Kênh Thế Giới', Math.round(cnt));
              }
            } else if (data.type === 'inspect_req') {
              const snap = readPlayerSnapshot();
              sendJson({
                type: 'inspect_res',
                reqId: data.reqId,
                toId: data.fromId,
                profile: { id: snap.id, name: snap.name, realm: snap.realm, fullRealm: snap.fullRealm, remoteNv: snap.remoteNv, stats: snap.stats },
              });
            } else if (data.type === 'inspect_res' && data.profile) {
              openInspect(data.profile);
            } else if (data.type === 'duel_invite' && data.snapshot?.combat) {
              if (myServerId && data.fromId === myServerId) return;
              if (activeDuel && !activeDuel.ended) {
                sendJson({ type: 'duel_decline', duelId: data.duelId, toId: data.fromId });
              } else {
                pendingInvite = { duelId: data.duelId, fromId: data.fromId, fromName: data.fromName || data.snapshot.name, snapshot: data.snapshot };
                inviteText.textContent = `${pendingInvite.fromName} mời tỉ thí giao hữu`;
                inviteBar.classList.add('show');
                if (!panel.classList.contains('open')) {
                  panel.classList.add('open');
                  btn.setAttribute('aria-expanded', 'true');
                  positionPanelBelowHud();
                }
              }
            } else if (data.type === 'duel_accept' && data.snapshot?.combat) {
              if (myServerId && data.fromId === myServerId) return;
              if (activeDuel && !activeDuel.ended && activeDuel.id === data.duelId) return;
              const mySnap = readPlayerSnapshot(true);
              startDuel(data.duelId, data.fromId, mySnap, data.snapshot, true);
            } else if (data.type === 'duel_decline') {
              if (myServerId && data.fromId === myServerId) return;
              showNote('Đối phương đã từ chối lời mời tỉ thí.');
            } else if (data.type === 'duel_action' && activeDuel && data.duelId === activeDuel.id) {
              if (myServerId && data.fromId === myServerId) return;
              applyDuelAction(false, data.action);
            } else if (data.type === 'duel_pvp_msg' && activePvpDuelId && data.duelId === activePvpDuelId) {
              if (myServerId && data.fromId === myServerId) return;
              if (typeof pvpMsgHandler === 'function' && data.data !== undefined && data.data !== null) {
                const rawStr = typeof data.data === 'string' ? data.data : JSON.stringify(data.data);
                try { pvpMsgHandler(rawStr); } catch {}
              }
            } else if (data.type === 'duel_end' && activeDuel && data.duelId === activeDuel.id && !activeDuel.ended) {
              if (myServerId && data.fromId === myServerId) return;
              if (typeof pvpCloseHandler === 'function') { try { pvpCloseHandler(); } catch {} }
              finishDuel(true, String(data.reason || 'Đối phương đã rời lôi đài.'), false);
            } else if (data.type === 'error') {
              const code = String(data.code || '');
              if (code === 'unsupported_mod' || /unsupported_mod/i.test(String(data.message || ''))) {
                blockedByServer = true;
                const msg = 'Kênh Giang Hồ chỉ mở cho đạo hữu đang hành tẩu tại bản đồ Nam Việt Tu Tiên.';
                setStatus(false, msg);
                showNote(msg);
                try { sock.close(); } catch {}
              } else if (data.message) {
                showNote(String(data.message).slice(0, 120));
              }
            }
          };
          sock.onerror = () => {
            if (ws !== sock) return;
            setStatus(false, 'Tạm chưa thông truyền âm');
          };
          sock.onclose = () => {
            if (ws !== sock) return;
            ws = null;
            if (!blockedByServer) setStatus(false, 'Tạm chưa thông truyền âm');
            renderMessages();
            if (!blockedByServer && panel.classList.contains('open') && isValidWsUrl(readServerUrl())) {
              reconnectTimer = setTimeout(connect, 10000);
            }
          };
        } catch {
          ws = null;
          setStatus(false, 'Tạm chưa thông truyền âm');
        }
      };

      const doSend = () => {
        const raw = String(input.value || '').trim().slice(0, MAX_LEN);
        if (!raw) return;
        const now = Date.now();
        if (now - lastSendAt < RATE_LIMIT_MS) {
          showNote('Linh lực truyền âm cần hồi một nhịp trước khi gửi tiếp.');
          return;
        }
        if (!connected) {
          showNote('Tạm thời chưa thông truyền âm.');
          return;
        }
        const snap = readPlayerSnapshot();
        if (snap.rawName && snap.name !== lastJoinedName) {
          lastJoinedName = snap.name;
          sendJson({ type: 'join', modId: MOD_ID, mapId: MAP_ID, modVersion: MOD_VERSION, id: snap.id, name: snap.name, realm: snap.realm, stats: snap.stats });
        }
        let sent = false;
        if (whisperTarget && whisperTarget.toId) {
          sent = sendJson({
            type: 'whisper',
            toId: whisperTarget.toId,
            text: raw,
          });
        } else {
          sent = sendJson({
            type: 'chat',
            id: snap.id,
            name: snap.name,
            realm: snap.realm,
            text: raw,
          });
        }
        if (sent) {
          lastSendAt = now;
          input.value = '';
          showNote('');
        } else {
          showNote('Không gửi được tin, kiểm tra kết nối.');
        }
      };

      const positionPanelBelowHud = () => {
        const row = document.querySelector('.hud-hanh-dong');
        if (!row) return;
        const rect = row.getBoundingClientRect();
        if (!rect || rect.bottom <= 0) return;
        const topPx = Math.max(56, Math.min(Math.round(rect.bottom + 14), window.innerHeight - 240));
        panel.style.top = `${topPx}px`;
        const isMobile = window.innerWidth < 900;
        const bottomReserve = isMobile ? 112 : 20;
        const maxH = Math.max(180, window.innerHeight - topPx - bottomReserve);
        panel.style.height = `${Math.min(410, maxH)}px`;
      };

      const mountButtonInHudRow = () => {
        const rows = document.querySelectorAll('.hud-hanh-dong');
        const row = rows[0];
        if (!row) return;
        row.classList.add('nv-gh-row');
        const existing = row.querySelectorAll('#nv-gh-btn');
        if (existing.length === 1 && existing[0] === btn) return;
        for (const dup of existing) {
          if (dup !== btn) dup.remove();
        }
        if (btn.parentNode !== row) {
          row.appendChild(btn);
        }
      };

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !panel.classList.contains('open');
        panel.classList.toggle('open', willOpen);
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        closeMenu();
        if (willOpen) {
          positionPanelBelowHud();
          if (!connected && !ws) connect();
          renderMessages();
        }
      });
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        closeMenu();
      });

      let pvpAutoOn = false;
      let pvpAutoUserDisabled = false;
      let pvpAutoTimer = null;
      let pvpAutoMicroTimer = null;
      const PVP_BLOCKED_ACTIONS = new Set(['thu_hoi', 'goi_lai', 'bay_tran', 'go_tran', 'thieu_dot', 'bo_chay']);

      const getNativeNextAutoAction = () => {
        try {
          const pa = globalThis.__tuTienPatch?.['core/combat/playerAutomation'];
          if (pa && typeof pa[1] === 'function') {
            const names = String(pa[0] || '').split(',').map((x) => x.trim());
            const idx = names.indexOf('nextAutomatedAction');
            const fn = idx >= 0 ? pa[1]()[idx] : null;
            if (typeof fn === 'function') return fn;
          }
        } catch {}
        return null;
      };

      const readSafeAutoCfg = () => {
        const fallback = { enabled: true, autoEndTurn: true, usePills: true, useTalismans: true, skillPriority: [], recallFamiliarBelow: 0 };
        try {
          const raw = localStorage.getItem('tu-tien:combat-automation');
          if (!raw) return fallback;
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object') return fallback;
          return { ...fallback, ...parsed, enabled: true, recallFamiliarBelow: 0 };
        } catch {
          return fallback;
        }
      };

      const findPvpActionBar = () => {
        const bars = document.querySelectorAll('.tran-hanh-dong');
        for (const el of bars) {
          if (el.querySelector('.tran-nut-nhat-ky')) return el;
        }
        return null;
      };

      const isPvpCombatRunning = () => {
        const tr = safeState(tt)?.run?.tran;
        return Boolean(tr && tr.pvp);
      };

      const hasEndCombatBtn = (bar) => {
        if (!bar) return false;
        const btns = bar.querySelectorAll('button');
        for (const b of btns) {
          if ((b.textContent || '').includes('Đóng trận')) return true;
        }
        return false;
      };

      const findEndTurnBtn = (bar) => {
        if (!bar) return null;
        const btns = bar.querySelectorAll('button');
        for (const b of btns) {
          if ((b.textContent || '').includes('Kết lượt')) return b;
        }
        return null;
      };

      const confirmMobilePopSoon = () => {
        if (pvpAutoMicroTimer) clearTimeout(pvpAutoMicroTimer);
        pvpAutoMicroTimer = setTimeout(() => {
          pvpAutoMicroTimer = null;
          if (!pvpAutoOn) return;
          const popBtn = document.querySelector('.tran-pop button.nut-chinh.tran-pop-nut');
          if (popBtn && !popBtn.disabled) popBtn.click();
        }, 120);
      };

      const stopPvpAuto = (resetUserPref) => {
        pvpAutoOn = false;
        if (resetUserPref) pvpAutoUserDisabled = false;
        if (pvpAutoTimer) {
          clearInterval(pvpAutoTimer);
          pvpAutoTimer = null;
        }
        if (pvpAutoMicroTimer) {
          clearTimeout(pvpAutoMicroTimer);
          pvpAutoMicroTimer = null;
        }
        const ab = document.getElementById('nv-pvp-auto-btn');
        if (ab) ab.setAttribute('aria-pressed', 'false');
      };

      const startPvpAutoLoop = () => {
        pvpAutoOn = true;
        const ab = document.getElementById('nv-pvp-auto-btn');
        if (ab) ab.setAttribute('aria-pressed', 'true');
        if (pvpAutoTimer) clearInterval(pvpAutoTimer);
        pvpAutoTimer = setInterval(stepPvpAuto, 800);
        stepPvpAuto();
      };

      const stepPvpAuto = () => {
        if (!pvpAutoOn) {
          stopPvpAuto(false);
          return;
        }
        const bar = findPvpActionBar();
        if (!bar || !isPvpCombatRunning() || hasEndCombatBtn(bar)) {
          stopPvpAuto(true);
          return;
        }
        const endTurnBtn = findEndTurnBtn(bar);
        const turnText = String(document.body?.innerText || '');
        const isMyTurn = (endTurnBtn && !endTurnBtn.disabled) || turnText.includes('Lượt của ngươi');
        if (!isMyTurn) return;

        const openPopBtn = document.querySelector('.tran-pop button.nut-chinh.tran-pop-nut');
        if (openPopBtn && !openPopBtn.disabled) {
          openPopBtn.click();
          return;
        }

        const skillBtns = Array.from(document.querySelectorAll('[data-phim-tran]')).filter(
          (el) => !el.disabled && !el.classList.contains('bi-chan')
        );

        // Preferred path: ask native f9e (nextAutomatedAction) with recallFamiliarBelow: 0
        // and dispatch strictly through live DOM controls to keep pvpSession peer sync intact.
        try {
          const st = safeState(tt);
          const nextFn = getNativeNextAutoAction();
          if (nextFn && st && tt?.content) {
            const act = nextFn(st, tt.content, readSafeAutoCfg());
            if (act && typeof act === 'object' && !PVP_BLOCKED_ACTIONS.has(String(act.loai || ''))) {
              if (act.loai === 'ket_luot' && endTurnBtn && !endTurnBtn.disabled) {
                endTurnBtn.click();
                return;
              }
              if (act.loai === 'dung_chieu' && act.chieu && skillBtns.length > 0) {
                const targetSkill = st.run?.tran?.chieu?.find?.((c) => c?.id === act.chieu);
                const tName = String(targetSkill?.ten || '').trim();
                const matchBtn = tName
                  ? skillBtns.find((b) => String(b.textContent || '').includes(tName))
                  : null;
                const chosen = matchBtn || skillBtns[0];
                chosen.click();
                confirmMobilePopSoon();
                return;
              }
              if (act.loai === 'danh_thuong' && skillBtns.length > 0) {
                const basicBtn = skillBtns.find((b) => /Đánh thường|Công kích/i.test(String(b.textContent || ''))) || skillBtns[skillBtns.length - 1];
                basicBtn.click();
                confirmMobilePopSoon();
                return;
              }
            }
          }
        } catch {}

        // Upgraded DOM fallback following f9e priority order (without blocked PvP actions)
        if (skillBtns.length > 0) {
          const burstBtn = skillBtns.find((b) => /Bạo nộ/i.test(String(b.textContent || '')));
          const nonBasic = skillBtns.find((b) => !/Đánh thường|Công kích/i.test(String(b.textContent || '')));
          const chosen = burstBtn || nonBasic || skillBtns[0];
          chosen.click();
          confirmMobilePopSoon();
          return;
        }

        if (endTurnBtn && !endTurnBtn.disabled) {
          endTurnBtn.click();
        }
      };

      tt.__nvStopPvpAuto = () => stopPvpAuto(true);
      const togglePvpAuto = () => {
        if (pvpAutoOn) {
          pvpAutoUserDisabled = true;
          stopPvpAuto(false);
          return;
        }
        const bar = findPvpActionBar();
        if (!bar || !isPvpCombatRunning() || hasEndCombatBtn(bar)) return;
        pvpAutoUserDisabled = false;
        startPvpAutoLoop();
      };

      const syncPvpAutoButton = () => {
        const bar = findPvpActionBar();
        const existing = document.getElementById('nv-pvp-auto-btn');
        if (!bar || !isPvpCombatRunning() || hasEndCombatBtn(bar) || bar.querySelector('.combat-automation')) {
          if (existing) existing.remove();
          if (pvpAutoOn || pvpAutoUserDisabled) stopPvpAuto(true);
          return;
        }
        if (!pvpAutoOn && !pvpAutoUserDisabled) {
          startPvpAutoLoop();
        }
        if (existing) {
          if (!bar.contains(existing)) {
            const logBtn = bar.querySelector('.tran-nut-nhat-ky');
            if (logBtn && logBtn.parentElement === bar) logBtn.insertAdjacentElement('afterend', existing);
            else bar.appendChild(existing);
          }
          existing.setAttribute('aria-pressed', pvpAutoOn ? 'true' : 'false');
          return;
        }
        const autoBtn = document.createElement('button');
        autoBtn.id = 'nv-pvp-auto-btn';
        autoBtn.type = 'button';
        autoBtn.className = 'nut-nho nv-pvp-auto-btn';
        autoBtn.textContent = '⚡ Tự';
        autoBtn.setAttribute('aria-label', 'Tự động giao đấu');
        autoBtn.setAttribute('aria-pressed', pvpAutoOn ? 'true' : 'false');
        autoBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          togglePvpAuto();
        });
        const logBtn = bar.querySelector('.tran-nut-nhat-ky');
        if (logBtn && logBtn.parentElement === bar) {
          logBtn.insertAdjacentElement('afterend', autoBtn);
        } else {
          bar.appendChild(autoBtn);
        }
      };

      mountButtonInHudRow();
      syncPvpAutoButton();
      if (typeof MutationObserver !== 'undefined') {
        const obsRoot = document.body || document.getElementById('hud');
        const syncIdentityIfReady = () => {
          if (!connected) return;
          const snap = readPlayerSnapshot();
          if (snap.rawName && snap.name !== lastJoinedName) {
            lastJoinedName = snap.name;
            sendJson({ type: 'join', modId: MOD_ID, mapId: MAP_ID, modVersion: MOD_VERSION, id: snap.id, name: snap.name, realm: snap.realm, stats: snap.stats });
          }
        };
        const ghObs = new MutationObserver(() => {
          if (!btn.isConnected || !btn.parentElement?.classList.contains('hud-hanh-dong')) {
            mountButtonInHudRow();
          }
          syncPvpAutoButton();
          if (!lastJoinedName) {
            syncIdentityIfReady();
          }
        });
        ghObs.observe(obsRoot, { childList: true, subtree: true });
        tt.__nvGiangHoObs = ghObs;
      }
      sendBtn.addEventListener('click', doSend);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          doSend();
        }
      });
      inspectClose.addEventListener('click', () => inspectBackdrop.classList.remove('open'));
      inspectBackdrop.addEventListener('click', (e) => {
        if (e.target === inspectBackdrop) inspectBackdrop.classList.remove('open');
      });
      document.addEventListener('click', () => closeMenu());

      renderMessages();
      if (isValidWsUrl(readServerUrl())) connect();
    } catch {
      // Không làm ảnh hưởng trò chơi chính nếu UI chat lỗi
    }
  };

  const setupNhanGioiModTab = (tt, mod) => {
    if (typeof document === 'undefined' || tt?.__nvNhanGioiTabBound) return;
    if (tt) tt.__nvNhanGioiTabBound = true;

    const ensureStyle = () => {
      if (document.getElementById('nv-info-tab-style')) return;
      const st = document.createElement('style');
      st.id = 'nv-info-tab-style';
      st.textContent = `
        .nv-ng-tabs > button {
          padding-left: 10px !important;
          padding-right: 10px !important;
          white-space: nowrap;
        }
        @media (max-width: 420px) {
          .nv-ng-tabs > button {
            padding-left: 7px !important;
            padding-right: 7px !important;
            font-size: calc(12px * var(--co-chu, 1)) !important;
          }
        }
        .hud-khung.nv-ng-active {
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
          box-sizing: border-box !important;
        }
        .hud-khung.nv-ng-active > h1,
        .hud-khung.nv-ng-active > .nv-ng-tabs {
          flex: 0 0 auto !important;
        }
        @media (max-width: 899px) {
          .hud-khung.nv-ng-active {
            max-height: calc(100dvh - 122px) !important;
            height: min(78dvh, calc(100dvh - 122px)) !important;
            overflow: hidden !important;
          }
        }
        @media (min-width: 900px) {
          .hud-khung.nv-ng-active {
            position: fixed !important;
            top: 56px !important;
            right: 12px !important;
            left: auto !important;
            width: min(400px, calc(100vw - 24px)) !important;
            max-height: calc(100vh - 68px) !important;
          }
          .nv-md-map-tracker {
            max-width: 360px !important;
          }
        }
        #nv-nhan-gioi-pane {
          display: none;
          box-sizing: border-box;
          flex: 1 1 auto;
          min-height: 0;
          max-height: 100%;
          overflow-y: auto;
          overflow-x: hidden;
          -webkit-overflow-scrolling: touch;
          padding-right: 4px;
          color: var(--muc, #2b2b2b);
          font-size: calc(12.5px * var(--co-chu, 1));
          line-height: 1.5;
          scrollbar-width: thin;
        }
        #nv-nhan-gioi-pane .nv-ng-acc {
          margin: 0 0 8px;
          border: 1px solid rgba(90, 70, 40, 0.42);
          border-radius: 3px;
          background: var(--giay, #f5efe0);
        }
        #nv-nhan-gioi-pane .nv-ng-acc:last-child {
          margin-bottom: 2px;
        }
        #nv-nhan-gioi-pane .nv-ng-acc > summary {
          list-style: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 7px 10px;
          font-weight: 700;
          color: var(--chu-do, #7a1f1a);
          background: var(--giay, #f5efe0);
          border-radius: 2px;
          user-select: none;
        }
        #nv-nhan-gioi-pane .nv-ng-acc > summary::-webkit-details-marker {
          display: none;
        }
        #nv-nhan-gioi-pane .nv-ng-acc > summary::after {
          content: '▸';
          font-size: 11px;
          color: var(--muc-nhat, #6b5e4c);
          flex-shrink: 0;
        }
        #nv-nhan-gioi-pane .nv-ng-acc[open] > summary::after {
          content: '▾';
        }
        #nv-nhan-gioi-pane .nv-ng-acc[open] > summary {
          border-bottom: 1px dashed rgba(90, 70, 40, 0.3);
        }
        #nv-nhan-gioi-pane .nv-ng-body {
          padding: 7px 10px 8px;
        }
        #nv-nhan-gioi-pane .nv-ng-body p {
          margin: 0;
        }
        #nv-nhan-gioi-pane .nv-ng-list {
          margin: 0;
          padding-left: 16px;
        }
        #nv-nhan-gioi-pane .nv-ng-list li {
          margin-bottom: 5px;
        }
        #nv-nhan-gioi-pane .nv-ng-list li:last-child {
          margin-bottom: 0;
        }
        #nv-nhan-gioi-pane .nv-ng-log-ver {
          font-weight: 700;
          color: var(--muc, #2b2b2b);
          margin: 0 0 4px;
        }
        #nv-nhan-gioi-pane .nv-ng-donate-qr {
          display: block;
          margin: 10px auto;
          width: 100%;
          max-width: 240px;
          height: auto;
          border-radius: 10px;
          background: #fff;
        }
        #nv-nhan-gioi-pane .nv-ng-donate-info {
          font-size: calc(12px * var(--co-chu, 1));
          line-height: 1.55;
        }
        #nv-nhan-gioi-pane .nv-ng-donate-row {
          margin: 3px 0;
        }
        #nv-nhan-gioi-pane .nv-ng-copy-btn {
          margin-left: 6px;
          padding: 1px 8px;
          font-size: calc(11px * var(--co-chu, 1));
          line-height: 1.45;
          color: var(--chu-do, #7a1f1a);
          background: #efe5d1;
          border: 1px solid #b89a78;
          border-radius: 4px;
          cursor: pointer;
          vertical-align: middle;
        }
        #nv-nhan-gioi-pane .nv-ng-copy-btn:active {
          background: #e3d3b5;
        }
      `;
      document.head.appendChild(st);
    };

    const makeSection = (title, isOpen, buildBody) => {
      const det = document.createElement('details');
      det.className = 'nv-ng-acc';
      if (isOpen) det.open = true;
      const sum = document.createElement('summary');
      sum.textContent = title;
      const body = document.createElement('div');
      body.className = 'nv-ng-body';
      buildBody(body);
      det.appendChild(sum);
      det.appendChild(body);
      return det;
    };

    const addBullets = (parent, items) => {
      const ul = document.createElement('ul');
      ul.className = 'nv-ng-list';
      for (const item of items) {
        const li = document.createElement('li');
        if (typeof item === 'string') {
          li.textContent = item;
        } else {
          const b = document.createElement('b');
          b.textContent = item.label;
          li.appendChild(b);
          li.appendChild(document.createTextNode(item.text));
        }
        ul.appendChild(li);
      }
      parent.appendChild(ul);
    };

    const buildPane = () => {
      const pane = document.createElement('div');
      pane.id = 'nv-nhan-gioi-pane';

      pane.appendChild(makeSection('Lịch sử cập nhật', true, (body) => {
        NV_MAP_CHANGELOG.forEach((entry, idx) => {
          if (idx === 0) {
            const h = document.createElement('div');
            h.className = 'nv-ng-log-ver';
            h.textContent = entry.date ? `${entry.version} · ${entry.date}` : entry.version;
            body.appendChild(h);
            addBullets(body, entry.items);
          } else {
            body.appendChild(makeSection(
              entry.date ? `${entry.version} · ${entry.date}` : entry.version,
              Boolean(entry.open),
              (sub) => addBullets(sub, entry.items)
            ));
          }
        });
      }));

      pane.appendChild(makeSection('Giới thiệu Nam Việt Châu', true, (body) => {
        addBullets(body, [
          'Bản mở rộng đưa người chơi vào thế giới Nam Việt Châu mang đậm phong vị đất Việt với 5 vùng miền liền mạch (Đại Việt Cổ Quốc, Hoan Châu Thuận Hóa, Đại Ngàn Tây Nguyên, Gia Định Cửu Long, Nam Hải Hải Đảo) và 12 tuyến hải trình kết nối lục địa với quần đảo xa.',
          '2.871 địa danh phong phú: 3 kinh đô, 113 thành, 296 trấn, 317 thôn, 152 phường thị, 280 tông môn, 82 gia tộc riêng biệt, 142 bí cảnh trên bản đồ (214 bí cảnh tổng cộng), 28 di tích, 12 nơi ẩn cư, 115 quan ải, 243 linh mạch, 113 hòn đảo và 119 hải vực. Các vùng tân thủ được cân bằng an toàn, dễ tiếp cận.',
          {
            label: 'Kế thừa trọn vẹn trò chơi & bản cập nhật mới: ',
            text: 'bản mở rộng giữ nguyên và tương thích đầy đủ với các tính năng sẵn có. Khi trò chơi có cập nhật nội dung hay tính năng mới, bạn vẫn tiếp tục tận hưởng trọn vẹn song song với toàn bộ thế giới Nam Việt Châu.',
          },
        ]);
      }));

      pane.appendChild(makeSection('Tính năng & Hệ thống đặc sắc', false, (body) => {
        addBullets(body, [
          {
            label: '3 đại cảnh giới mới: ',
            text: 'mở rộng con đường tu tiên qua Luyện Hư (phá không độn, thọ 4.500 năm, tỷ lệ đột phá 4%), Hợp Thể (xé rách hư không, thọ 9.000 năm, tỷ lệ đột phá 3%) và Đại Thừa (ngự đạo nhi hành, thọ 18.000 năm, tỷ lệ đột phá 2%), đi kèm trọn bộ công pháp, pháp khí, đan dược, bí cảnh và thử thách tương ứng.',
          },
          {
            label: 'Mục Dã Lão Nhân (Thiên Cơ Lệnh): ',
            text: '207 nhiệm vụ (91 thu thập đặc sản, 48 cung ứng đan phù, 48 săn yêu, 10 dò la bí cảnh/địa danh, 5 mật thư đường biển, 5 hộ tống); 12 mốc thưởng chuỗi lớn + 2 mốc chu kỳ tăng dần theo cảnh giới; cửa hàng Đổi bảo vật (7 món); nhấn trực tiếp vào thanh tiến độ trên bản đồ để mở xem hướng dẫn ngay.',
          },
          {
            label: 'Cửu Trùng Huyền Tháp: ',
            text: '3 bậc (Hạ – Trung – Thượng) cùng chế độ vượt tháp vô tận, 7 hệ hộ tháp, dùng Phá Ải Lệnh (thua hoàn trả 1 lệnh), tích Tinh Thạch đổi 15 bảo vật quý ngay trong giao diện tháp.',
          },
          {
            label: 'Sơn Hà Tàng Bảo Đồ: ',
            text: '4 mảnh ghép chính + 3 mảnh vùng, 7 bản đồ chia 3 bậc, 90 điểm đào kho báu và 2 loại hạp bảo vật.',
          },
          {
            label: 'Boss Hoàng Kim & Giang hồ: ',
            text: '104 Boss Hoàng Kim, 264 kẻ địch riêng, 81 NPC, 607 sự kiện/kỳ ngộ (274 sự kiện, 333 kỳ ngộ) và 113 chuỗi nhiệm vụ.',
          },
        ]);
      }));

      pane.appendChild(makeSection('Kho tàng vật phẩm, tu luyện & mỹ thuật', false, (body) => {
        addBullets(body, [
          '4.113 vật phẩm mới do mod thêm: 1.844 công pháp, 1.632 pháp khí, 101 đan phương, 80 đan dược, 42 linh dược, 65 phù lục, 62 đặc sản vùng miền, 60 nguyên liệu, 39 yêu tài, 36 trận bàn, 30 trứng thú / ngự linh, 25 trận văn, 16 phương tiện di chuyển, cùng nhiều lệnh bài, dị hỏa, đồ trữ vật và dụng cụ.',
          '117 bộ kinh mạch, 70 chiêu thức mới, 18 công thức lĩnh ngộ Mật Tịch, 12 công thức phù/trận, 89 đạo pháp & đan phương mở rộng.',
          '847 hình minh họa vật phẩm, 6 ấn ký và chân dung NPC vẽ riêng.',
        ]);
      }));

      pane.appendChild(makeSection('Ủng hộ tác giả', false, (body) => {
        const msg = document.createElement('p');
        msg.textContent = 'Mọi sự ủng hộ đều hoàn toàn tự nguyện. Nếu bạn yêu thích Nam Việt Châu và muốn tiếp thêm động lực phát triển nội dung mới, bạn có thể ủng hộ qua mã QR bên dưới. Xin chân thành cảm ơn!';
        body.appendChild(msg);

        const qrUrl = tt?.__nvDonateQrUrl || (typeof mod?.assetUrl === 'function' ? mod.assetUrl('img/donate_qr.webp') : 'img/donate_qr.webp');
        if (qrUrl) {
          const img = document.createElement('img');
          img.className = 'nv-ng-donate-qr';
          img.src = qrUrl;
          img.alt = 'Mã QR ủng hộ tác giả Nam Việt Châu';
          img.loading = 'lazy';
          img.decoding = 'async';
          img.onerror = () => { img.style.display = 'none'; };
          body.appendChild(img);
        }

        const info = document.createElement('div');
        info.className = 'nv-ng-donate-info';

        const rName = document.createElement('div');
        rName.className = 'nv-ng-donate-row';
        rName.appendChild(document.createTextNode('Chủ tài khoản: '));
        const bName = document.createElement('b');
        bName.textContent = 'BUI THIEN ANH TUAN';
        rName.appendChild(bName);
        info.appendChild(rName);

        const rAcc = document.createElement('div');
        rAcc.className = 'nv-ng-donate-row';
        rAcc.appendChild(document.createTextNode('Số tài khoản: '));
        const bAcc = document.createElement('b');
        bAcc.textContent = '109871407918';
        rAcc.appendChild(bAcc);

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'nv-ng-copy-btn';
        copyBtn.textContent = 'Sao chép';
        let resetTimer = null;
        const markCopied = () => {
          copyBtn.textContent = 'Đã chép ✓';
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(() => { copyBtn.textContent = 'Sao chép'; }, 1800);
        };
        copyBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const val = '109871407918';
          const fallbackCopy = () => {
            try {
              const ta = document.createElement('textarea');
              ta.value = val;
              ta.setAttribute('readonly', '');
              ta.style.position = 'fixed';
              ta.style.opacity = '0';
              document.body.appendChild(ta);
              ta.select();
              const ok = document.execCommand('copy');
              ta.remove();
              if (ok) markCopied();
            } catch {}
          };
          if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(val).then(markCopied).catch(fallbackCopy);
          } else {
            fallbackCopy();
          }
        });
        rAcc.appendChild(copyBtn);
        info.appendChild(rAcc);

        const rBank = document.createElement('div');
        rBank.className = 'nv-ng-donate-row';
        rBank.appendChild(document.createTextNode('Ngân hàng: '));
        const bBank = document.createElement('b');
        bBank.textContent = 'VietinBank – CN Chợ Lớn – PGD Bình Tân';
        rBank.appendChild(bBank);
        info.appendChild(rBank);

        body.appendChild(info);
      }));

      return pane;
    };

    const setNativeTabsVisible = (panel, tablist, showNative) => {
      let cur = tablist.nextElementSibling;
      while (cur) {
        if (cur.id !== 'nv-nhan-gioi-pane') {
          if (!showNative) {
            if (cur.getAttribute('data-nv-ng-hidden') !== '1') {
              cur.setAttribute('data-nv-ng-prev-display', cur.style.display || '');
              cur.setAttribute('data-nv-ng-hidden', '1');
            }
            cur.style.display = 'none';
          } else if (cur.getAttribute('data-nv-ng-hidden') === '1') {
            cur.style.display = cur.getAttribute('data-nv-ng-prev-display') || '';
            cur.removeAttribute('data-nv-ng-hidden');
            cur.removeAttribute('data-nv-ng-prev-display');
          }
        }
        cur = cur.nextElementSibling;
      }
      panel.classList.toggle('nv-ng-active', !showNative);
      const pane = panel.querySelector('#nv-nhan-gioi-pane');
      if (pane) pane.style.display = showNative ? 'none' : 'block';
    };

    const enhanceNhanGioiPanel = (panel) => {
      if (!panel || panel.querySelector('#nv-nhan-gioi-tab-btn')) return;
      const h1 = panel.querySelector('h1');
      if (!h1 || !String(h1.textContent || '').includes('Nhân Giới')) return;
      const tablist = panel.querySelector('.hud-chon.ui-tabs[role="tablist"]');
      if (!tablist) return;

      ensureStyle();
      tablist.classList.add('nv-ng-tabs');

      let pane = panel.querySelector('#nv-nhan-gioi-pane');
      if (!pane) {
        pane = buildPane();
        panel.appendChild(pane);
      }

      const nvBtn = document.createElement('button');
      nvBtn.type = 'button';
      nvBtn.id = 'nv-nhan-gioi-tab-btn';
      nvBtn.setAttribute('role', 'tab');
      nvBtn.setAttribute('aria-selected', 'false');
      nvBtn.textContent = 'Nam Việt';

      const activateNvTab = () => {
        for (const b of tablist.querySelectorAll('button[role="tab"]')) {
          if (b === nvBtn) continue;
          b.classList.remove('dang-chon');
          b.setAttribute('aria-selected', 'false');
        }
        nvBtn.classList.add('dang-chon');
        nvBtn.setAttribute('aria-selected', 'true');
        setNativeTabsVisible(panel, tablist, false);
      };

      const deactivateNvTab = () => {
        nvBtn.classList.remove('dang-chon');
        nvBtn.setAttribute('aria-selected', 'false');
        setNativeTabsVisible(panel, tablist, true);
      };

      nvBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        activateNvTab();
      });

      if (!tablist.__nvBoundNativeClick) {
        tablist.__nvBoundNativeClick = true;
        tablist.addEventListener('click', (e) => {
          const btn = e.target?.closest?.('button[role="tab"]');
          if (!btn || btn === nvBtn) return;
          deactivateNvTab();
        });
      }

      tablist.appendChild(nvBtn);
    };

    const scanAll = () => {
      const panels = document.querySelectorAll('#hud .hud-khung, .hud-khung');
      for (const p of panels) {
        enhanceNhanGioiPanel(p);
      }
    };

    const bindObserver = () => {
      const root = document.getElementById('hud') || document.body;
      if (!root) return;
      scanAll();
      if (typeof MutationObserver === 'function' && !tt?.__nvNhanGioiMO) {
        const mo = new MutationObserver((mutations) => {
          for (const m of mutations) {
            if (!m.addedNodes || !m.addedNodes.length) continue;
            for (const node of m.addedNodes) {
              if (!node || node.nodeType !== 1) continue;
              if (node.classList?.contains?.('hud-khung')) {
                enhanceNhanGioiPanel(node);
              } else if (node.querySelectorAll) {
                const sub = node.querySelectorAll('.hud-khung');
                for (const p of sub) enhanceNhanGioiPanel(p);
              }
            }
          }
        });
        mo.observe(root, { childList: true, subtree: true });
        if (tt) tt.__nvNhanGioiMO = mo;
      }
    };

    bindObserver();
  };

  function setupUyApMoRong(mod, tt) {
    // Mở rộng bảng uy áp lên 36 bậc (bậc 0..35, CG 0.0–8.3)
    // Bước tăng ~1.18–1.20 mỗi tiểu cảnh giới sau khi lấy căn bậc hai trong uyAp()
    const UY_AP_STEPS = [
      // CG 0..4 (bậc 0..19)
      1, 1, 1, 1,
      1, 1, 1, 1.3,
      1.1, 1.1, 1.1, 1.5,
      1.2, 1.2, 1.2, 2.0,
      1.3, 1.3, 1.3, 2.2,
      // CG 5 (bậc 20..23) -> bước chuyển lên CG 6 là 2.2
      1.4, 1.4, 1.4, 2.2,
      // CG 6 (bậc 24..27) -> sqrt(1.4) ≈ 1.183 / tiểu cảnh giới
      1.4, 1.4, 1.4, 2.2,
      // CG 7 (bậc 28..31) -> sqrt(1.42) ≈ 1.192 / tiểu cảnh giới
      1.42, 1.42, 1.42, 2.2,
      // CG 8 (bậc 32..35) -> sqrt(1.42) ≈ 1.192 / tiểu cảnh giới
      1.42, 1.42, 1.42, 1.0,
    ];

    if (typeof mod.patch === 'function') {
      try {
        mod.patch('core/balance/combat', 'uyApSteps', (orig) => () => {
          const base = typeof orig === 'function' ? orig() : null;
          if (!Array.isArray(base) || base.length === 0) return [...UY_AP_STEPS];
          const out = [...base];
          if (out.length === 24) out[23] = UY_AP_STEPS[23];
          while (out.length < UY_AP_STEPS.length) {
            out.push(UY_AP_STEPS[out.length]);
          }
          return out;
        });
      } catch {}
      try {
        mod.patch('core/combat/tables', 'uyAp', (orig) => (e, n) => {
          const a = Math.max(0, Math.floor(e ?? 0));
          const b = Math.max(0, Math.floor(n ?? 0));
          if (a <= 23 && b <= 23 && typeof orig === 'function') {
            return orig(e, n);
          }
          const lo = Math.min(a, b);
          const hi = Math.max(a, b);
          let t = 1;
          if (lo < 23 && typeof orig === 'function') {
            const basePart = orig(23, lo);
            t *= basePart * basePart;
          }
          for (let i = Math.max(23, lo); i < hi; i++) {
            t *= UY_AP_STEPS[i] ?? 1;
          }
          return a >= b ? Math.sqrt(t) : 1 / Math.sqrt(t);
        });
      } catch {}
    }
  }

  function setupBanMenhMoRong(mod, tt) {
    if (!mod || !tt) return;

    const getSrc = (modulePath) => {
      try {
        const s = tt.src;
        if (!s) return null;
        if (typeof s === 'function') return s(modulePath) ?? null;
        return s[modulePath] ?? null;
      } catch {
        return null;
      }
    };

    const safePatch = (modulePath, fnName, wrapperFactory) => {
      try {
        if (typeof mod.patch !== 'function') return false;
        const modSrc = getSrc(modulePath);
        if (!modSrc || !(fnName in modSrc)) return false;
        mod.patch(modulePath, fnName, (orig) => {
          const wrapped = wrapperFactory(orig);
          return function (...args) {
            try {
              return wrapped.apply(this, args);
            } catch (err) {
              console.warn(`[mod_nam_viet] Fallback ${modulePath}.${fnName}:`, err);
              return orig.apply(this, args);
            }
          };
        });
        return true;
      } catch (err) {
        console.warn(`[mod_nam_viet] Bỏ qua patch ${modulePath}.${fnName}:`, err);
        return false;
      }
    };

    const gradeOrder = tt.core?.['character/gradeOrder'] ?? getSrc('core/character/gradeOrder');
    const getLadder = () => {
      try {
        const l = (tt.core?.['character/gradeOrder'] ?? gradeOrder)?.ladder?.();
        if (Array.isArray(l) && l.length) return l;
      } catch {}
      return [1, 2, 3, 4, 5, 6, 7];
    };
    const gRank = (g) => {
      if (typeof gradeOrder?.gradeRank === 'function') {
        try { return gradeOrder.gradeRank(g); } catch {}
      }
      const l = getLadder();
      const idx = l.indexOf(g);
      return idx >= 0 ? idx + 1 : g;
    };
    const gStep = (g, delta) => {
      if (typeof gradeOrder?.gradeStep === 'function') {
        try { return gradeOrder.gradeStep(g, delta); } catch {}
      }
      const l = getLadder();
      const idx = l.indexOf(g);
      if (idx < 0) return g;
      return l[Math.max(0, Math.min(l.length - 1, idx + Math.round(delta)))];
    };
    const gMin = (a, b) => (gRank(a) <= gRank(b) ? a : b);
    const gItemGrade = (item) => {
      if (!item) return 1;
      const raw = item.pham_cap ?? item.phamCap ?? item.grade ?? 1;
      if (typeof gradeOrder?.normalizeGrade === 'function') {
        try { return gradeOrder.normalizeGrade(raw); } catch {}
      }
      return typeof raw === 'number' ? raw : 1;
    };

    const TIER_EXP = [0, 30, 90, 200, 360, 580];
    const GRID_MULT = [1.5, 1.65, 1.8, 1.8, 2.0, 2.25];
    const SLOTS_BY_TIER = [0, 1, 2, 3, 4, 5];
    const MAX_SLOTS = 6;
    const RUNE_MAX_LEVEL = 7;
    const TIER_NAMES = ['Tầng 1', 'Tầng 2', 'Tầng 3', 'Viên mãn', 'Thông Linh', 'Đạo Thành'];
    const SLOT_LOCK_LABELS = ['Tầng 2', 'Tầng 3', 'Viên mãn', 'Thông Linh', 'Đạo Thành', 'Sau Dưỡng giai'];

    const NEW_RUNE_VALUES = {
      lac_hong:   [0.6, 1.0, 1.4, 1.8, 2.2, 2.6, 3.1, 3.6],
      cuu_long:   [0.09, 0.14, 0.19, 0.24, 0.29, 0.34, 0.40, 0.46],
      linh_son:   [0.03, 0.05, 0.08, 0.11, 0.14, 0.17, 0.20, 0.24],
      tram_huong: [0.04, 0.07, 0.10, 0.13, 0.16, 0.20, 0.24, 0.28],
      bach_dang:  [0.22, 0.30, 0.38, 0.44, 0.50, 0.56, 0.62, 0.68],
      dong_son:   [0.64, 0.68, 0.72, 0.75, 0.78, 0.82, 0.86, 0.90],
      thien_long: [0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.46],
    };

    const EXTENDED_RUNE_VALUES = {
      liet:          [0.08, 0.14, 0.20, 0.25, 0.30, 0.36, 0.42, 0.50],
      phagiap:       [0.10, 0.15, 0.20, 0.25, 0.30, 0.36, 0.42, 0.48],
      lienhoan:      [0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45],
      echo_ratio:    [0.50, 0.50, 0.50, 0.50, 0.50, 0.55, 0.60, 0.65],
      hothe:         [0.03, 0.06, 0.10, 0.13, 0.16, 0.20, 0.24, 0.28],
      kimchung:      [0.05, 0.08, 0.12, 0.15, 0.18, 0.22, 0.26, 0.30],
      hutmau:        [0.05, 0.10, 0.15, 0.18, 0.21, 0.25, 0.29, 0.33],
      tulinh:        [0.04, 0.08, 0.12, 0.15, 0.18, 0.22, 0.26, 0.30],
      effect_chance: [0.25, 0.35, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70],
      troi:          [0.10, 0.15, 0.20, 0.22, 0.24, 0.27, 0.30, 0.33],
      troi_turns:    [1, 1, 1, 1, 1, 1, 2, 2],
      phan:          [0.75, 0.80, 0.85, 0.90, 0.95, 1.00, 1.05, 1.10],
      van:           [0.60, 0.65, 0.70, 0.72, 0.75, 0.80, 0.85, 0.90],
      quy:           [1.33, 1.40, 1.50, 1.55, 1.60, 1.68, 1.76, 1.85],
      nhiem:         [0, 0.06, 0.12, 0.15, 0.18, 0.22, 0.26, 0.30],
      uanbao:        [0.08, 0.14, 0.20, 0.25, 0.30, 0.36, 0.42, 0.50],
      inner_stat:    [0.60, 1.00, 1.50, 1.70, 1.90, 2.20, 2.50, 2.90],
      ...NEW_RUNE_VALUES,
    };

    // 1. Mở rộng balance/natal qua mod.setBalance
    const natalBalSrc = tt.core?.['balance/natal'] ?? {};
    const mergedRuneValue = { ...(natalBalSrc.NATAL_RUNE_VALUE ?? {}), ...EXTENDED_RUNE_VALUES };

    if (typeof mod.setBalance === 'function') {
      mod.setBalance({
        'natal.NATAL_MAX_BASE_GRADE': 12,
        'natal.NATAL_MAX_GRADE': 12,
        'natal.NATAL_GRADE_CAP': 10,
        'natal.NATAL_REFINE_YEARS': [0.5, 1, 2, 4, 8, 16, 24, 36, 50, 50, 50],
        'natal.NATAL_ESSENCE_YEARS': [3, 5, 10, 20, 40, 80, 140, 220, 340, 340, 340],
        'natal.NATAL_ASCEND_YEARS': [0, 3, 6, 12, 25, 50, 90, 150, 240, 240, 240],
        'natal.NATAL_RELEASE_YEARS': [1, 2, 4, 8, 15, 30, 50, 80, 120, 120, 120],
        'natal.NATAL_TEMPER_YEARS': [1, 2, 3, 5, 8, 15, 25, 40, 60, 60, 60],
        'natal.NATAL_BLOOD_SACRIFICE_YEARS': [0.1, 0.1, 0.2, 0.4, 0.8, 1.5, 2.5, 4, 6, 6, 6],
        'natal.NATAL_TIER_EXP': TIER_EXP,
        'natal.NATAL_GRID_MULT': GRID_MULT,
        'natal.NATAL_SLOTS_BY_TIER': SLOTS_BY_TIER,
        'natal.NATAL_MAX_SLOTS': MAX_SLOTS,
        'natal.NATAL_RUNE_MAX_LEVEL': RUNE_MAX_LEVEL,
        'natal.NATAL_RUNE_HIGH_CHANCE': [0.12, 0.06, 0.05, 0.04, 0.03, 0.025],
        'natal.NATAL_RUNE_LUCK_STEP': [0.06, 0.03, 0.025, 0.02, 0.015, 0.012],
        'natal.NATAL_RUNE_VALUE': mergedRuneValue,
      });
    }

    // Helper đọc giá trị văn theo cấp & dị biến
    const natalRunesSrc = getSrc('core/character/natalRunes');
    const natalRunesCore = tt.core?.['character/natalRunes'] ?? natalRunesSrc;
    const runeVal = (key, level, mutant) => {
      if (typeof natalRunesSrc?.V === 'function') {
        try {
          const res = natalRunesSrc.V(key, level, mutant);
          if (typeof res === 'number' && Number.isFinite(res)) return res;
        } catch {}
      }
      const arr = EXTENDED_RUNE_VALUES[key] ?? [0];
      const v = arr[Math.max(0, Math.min(arr.length - 1, level ?? 0))];
      if (!mutant) return v;
      if (key === 'dong_son') return v + 0.05;
      return v * 1.5;
    };
    const fmtPct = (v) => `${Math.round(v * 1000) / 10}%`;
    const fmtMul = (v) => `×${Math.round(v * 100) / 100}`;
    const fmtNum = (v) => `${Math.round(v * 100) / 100}`;

    // 2. Bơm 7 Khắc văn Nam Việt / CG 6–8 vào RUNES
    const NEW_RUNE_DEFS = {
      'van.lac_hong': {
        id: 'van.lac_hong',
        name: 'Lạc Hồng',
        group: 'inner',
        relicOnly: true,
        needTier: 4,
        describe: (lv, mut) => {
          const v = runeVal('lac_hong', lv, mut);
          return `Căn cốt +${fmtNum(v)} & Khí vận +${fmtNum(v * 0.75)} × hệ số phẩm`;
        },
      },
      'van.cuu_long': {
        id: 'van.cuu_long',
        name: 'Cửu Long',
        group: 'strike',
        attackOnly: true,
        needTier: 4,
        describe: (lv, mut) => `Uy chiêu +${fmtPct(runeVal('cuu_long', lv, mut))}, 35% phá giáp địch 25%`,
      },
      'van.linh_son': {
        id: 'van.linh_son',
        name: 'Linh Sơn',
        group: 'guard',
        needTier: 3,
        describe: (lv, mut) => {
          const v = runeVal('linh_son', lv, mut);
          return `Hộ thể +${fmtPct(v)} và ra chiêu xong dựng thuẫn ${fmtPct(v)} khí huyết tối đa`;
        },
      },
      'van.tram_huong': {
        id: 'van.tram_huong',
        name: 'Trầm Hương',
        group: 'heal',
        needTier: 3,
        describe: (lv, mut) => {
          const v = runeVal('tram_huong', lv, mut);
          return `Linh lực mỗi lượt +${fmtPct(v)}, khí huyết tối đa +${fmtPct(v * 0.5)}`;
        },
      },
      'van.bach_dang': {
        id: 'van.bach_dang',
        name: 'Bạch Đằng',
        group: 'effect',
        attackOnly: true,
        needTier: 4,
        describe: (lv, mut) => {
          const ch = Math.min(1, runeVal('bach_dang', lv, mut));
          return `${fmtPct(ch)} gây Hàn khí & ${fmtPct(ch * 0.65)} Xuất huyết, uy chiêu ×0.85`;
        },
      },
      'van.dong_son': {
        id: 'van.dong_son',
        name: 'Đồng Sơn',
        group: 'form',
        attackOnly: true,
        needTier: 5,
        describe: (lv, mut) => `Chiêu công hóa đánh cả phe địch, uy ${fmtMul(runeVal('dong_son', lv, mut))}; mạnh hơn Vạn Ảnh`,
      },
      'van.thien_long': {
        id: 'van.thien_long',
        name: 'Thiên Long',
        group: 'strike',
        attackOnly: true,
        needTier: 5,
        describe: (lv, mut) => {
          const v = runeVal('thien_long', lv, mut);
          return `Uy chiêu +${fmtPct(v * 0.5)}, ${fmtPct(Math.min(1, v))} đánh thêm một đòn`;
        },
      },
    };

    const NEW_RUNE_IDS = Object.keys(NEW_RUNE_DEFS);
    if (natalRunesCore?.RUNES && typeof natalRunesCore.RUNES === 'object') {
      for (const [rid, def] of Object.entries(NEW_RUNE_DEFS)) {
        if (!natalRunesCore.RUNES[rid]) {
          natalRunesCore.RUNES[rid] = def;
        }
      }
    }

    // 3. Patch core/character/natalRunes
    safePatch('core/character/natalRunes', 'describeRune', (orig) => (id, level, mutant) => {
      const custom = NEW_RUNE_DEFS[id];
      if (custom) return custom.describe(level, mutant);
      return orig(id, level, mutant);
    });

    safePatch('core/character/natalRunes', 'collectRuneMods', (orig) => (runes, skill) => {
      const list = Array.isArray(runes) ? runes : [];
      const hasDongSon = list.some((r) => r?.id === 'van.dong_son');
      const isSkill = skill?.dang !== undefined;
      const isAttack = skill?.dang === 'cong';
      const isAttackOrCtrl = isAttack || skill?.dang === 'khong_che';

      // Chạy orig trước (bỏ qua form nếu có Đồng Sơn để tự xử lý form Đồng Sơn)
      const baseRunes = hasDongSon && isAttackOrCtrl
        ? list.filter((r) => r?.id !== 'van.dong_son')
        : list;
      const res = orig(baseRunes, skill);
      const out = {
        ...res,
        effects: Array.isArray(res?.effects) ? [...res.effects] : [],
        innerStats: { ...(res?.innerStats ?? {}) },
        ...(res?.riders ? { riders: { ...res.riders } } : {}),
      };

      const targetScope = hasDongSon && isAttackOrCtrl ? 'all' : (out.scope ?? skill?.scope ?? 'single');
      const scopeFactor = ({ single: 1, spread: 0.75, all: 0.6 }[targetScope] ?? 1);

      let extraUy = 0;
      let formMult = 1;
      let statusMult = 1;

      for (const r of list) {
        if (!r || !NEW_RUNE_DEFS[r.id]) continue;
        const def = NEW_RUNE_DEFS[r.id];
        const lv = r.level ?? 0;
        const mut = !!r.mutant;
        const canAttack = isAttack || (skill?.dang === 'khong_che' && (def.group === 'effect' || def.group === 'element'));
        if (def.attackOnly && !canAttack && def.group !== 'form') continue;
        if (def.relicOnly && isSkill) continue;

        switch (r.id) {
          case 'van.lac_hong': {
            const v = runeVal('lac_hong', lv, mut);
            out.innerStats.can_cot = (out.innerStats.can_cot ?? 0) + v;
            out.innerStats.khi_van = (out.innerStats.khi_van ?? 0) + v * 0.75;
            break;
          }
          case 'van.cuu_long': {
            extraUy += runeVal('cuu_long', lv, mut);
            out.effects.push({ kind: 'sunder', turns: 2, ratio: 0.25, chance: 0.35 * scopeFactor });
            break;
          }
          case 'van.linh_son': {
            const v = runeVal('linh_son', lv, mut);
            out.hoThe = (out.hoThe ?? 0) + v;
            out.riders = out.riders ?? {};
            out.riders.shieldAfter = Math.max(out.riders.shieldAfter ?? 0, v);
            break;
          }
          case 'van.tram_huong': {
            const v = runeVal('tram_huong', lv, mut);
            out.spirit = (out.spirit ?? 0) + v;
            out.khiHuyet = (out.khiHuyet ?? 0) + v * 0.5;
            break;
          }
          case 'van.bach_dang': {
            const ch = Math.min(1, runeVal('bach_dang', lv, mut)) * scopeFactor;
            out.effects.push({ kind: 'chill', turns: 2, ratio: 0.08, chance: ch });
            out.effects.push({ kind: 'bleed', turns: 2, ratio: 0.15, chance: ch * 0.65 });
            statusMult *= 0.85;
            break;
          }
          case 'van.dong_son': {
            if (isAttackOrCtrl) {
              out.scope = 'all';
              formMult = runeVal('dong_son', lv, mut);
            }
            break;
          }
          case 'van.thien_long': {
            const v = runeVal('thien_long', lv, mut);
            extraUy += v * 0.5;
            out.riders = out.riders ?? {};
            const prevEcho = out.riders.echo;
            out.riders.echo = {
              chance: Math.min(1, (prevEcho?.chance ?? 0) + v * scopeFactor),
              ratio: Math.max(prevEcho?.ratio ?? 0, runeVal('echo_ratio', lv, mut)),
            };
            break;
          }
        }
      }

      if (extraUy !== 0 || formMult !== 1 || statusMult !== 1) {
        out.uy = (out.uy ?? 1) * (1 + extraUy) * formMult * statusMult;
      }
      return out;
    });

    safePatch('core/character/natalRunes', 'runePoolOf', (orig) => (item) => {
      const pool = Array.isArray(orig(item)) ? [...orig(item)] : [];
      if (!item) return pool;
      const ch = item.chieu;
      if (ch) {
        if (ch.dang === 'cong') {
          pool.push('van.cuu_long', 'van.thien_long', 'van.dong_son', 'van.bach_dang');
        } else if (ch.dang === 'thu') {
          pool.push('van.linh_son');
        } else if (ch.dang === 'hoi_phuc') {
          pool.push('van.tram_huong');
        } else {
          pool.push('van.linh_son', 'van.dong_son', 'van.bach_dang');
        }
      } else {
        pool.push('van.lac_hong', 'van.linh_son', 'van.tram_huong');
      }
      return [...new Set(pool)];
    });

    // 4. Patch core/character/natalStats (bọc orig cho phẩm/cảnh giới chuẩn)
    safePatch('core/character/natalStats', 'gradeIndex', (orig) => (grade) => {
      if (grade < 10) return orig(grade);
      return Math.max(0, gRank(grade) - 2);
    });

    safePatch('core/character/natalStats', 'maxGradeForRealm', (orig) => (canhGioi) => {
      if ((canhGioi ?? 0) <= 5) return orig(canhGioi);
      const forRealm = typeof gradeOrder?.gradeForRealm === 'function'
        ? gradeOrder.gradeForRealm(canhGioi)
        : (canhGioi >= 8 ? 12 : canhGioi === 7 ? 11 : 10);
      return gMin(12, forRealm);
    });

    safePatch('core/character/natalStats', 'natalSlotCount', (orig) => (natal) => {
      if (!natal) return orig(natal);
      const statsSrc = getSrc('core/character/natalStats');
      const tier = typeof statsSrc?.natalTier === 'function' ? statsSrc.natalTier(natal.exp ?? 0) : 0;
      if (tier <= 3 && gRank(natal.grade) <= gRank(7)) return orig(natal);
      const baseSlots = SLOTS_BY_TIER[Math.min(tier, SLOTS_BY_TIER.length - 1)] ?? 0;
      const ascended = gRank(natal.grade) > gRank(natal.base);
      const topBase = gRank(natal.base) >= gRank(7) && tier >= 3;
      return Math.min(MAX_SLOTS, baseSlots + (ascended || topBase ? 1 : 0));
    });

    // 5. Patch core/character/natalOutput
    safePatch('core/character/natalOutput', 'bloodSacrificeSkill', (orig) => (ch, skill) => {
      const t = ch?.natal;
      if (!t || skill?.dang !== 'cong') return null;
      const statsSrc = getSrc('core/character/natalStats');
      const tier = typeof statsSrc?.natalTier === 'function' ? statsSrc.natalTier(t.exp ?? 0) : 0;
      if (tier < 3) return null;
      const gIdx = typeof statsSrc?.gradeIndex === 'function' ? statsSrc.gradeIndex(t.grade) : Math.max(0, gRank(t.grade) - 2);
      const yearsArr = tt.core?.['balance/natal']?.NATAL_BLOOD_SACRIFICE_YEARS ?? [0.1, 0.1, 0.2, 0.4, 0.8, 1.5, 2.5, 4, 6];
      const baseRes = orig({ ...ch, natal: { ...t, exp: Math.max(t.exp ?? 0, TIER_EXP[TIER_EXP.length - 1]) } }, skill);
      if (!baseRes) return null;
      return { ...baseRes, bloodYears: yearsArr[Math.min(gIdx, yearsArr.length - 1)] ?? baseRes.bloodYears };
    });

    // 6. Patch core/character/natal
    const getMaxRuneLevelForRealm = (cg) => {
      if (cg == null) return RUNE_MAX_LEVEL;
      if (cg <= 5) return 4;
      if (cg === 6) return 5;
      if (cg === 7) return 6;
      return 7;
    };

    safePatch('core/character/natal', 'natalItemError', (orig) => (item) => {
      const g = gItemGrade(item);
      if (g >= 10 && gRank(g) <= gRank(12)) {
        if (!item || item.loai !== 'phap_khi') return orig(item);
        if (item.tru_vat || item.dung_cu || item.di_hoa) return 'Món này có công dụng riêng, không làm bản mệnh được.';
        return null;
      }
      return orig(item);
    });

    safePatch('core/character/natal', 'addNatalExp', (orig) => (ch, amount) => {
      if (!ch?.natal) return 0;
      const prev = ch.natal.exp ?? 0;
      orig(ch, amount);
      const cg = ch.canhGioi ?? 0;
      if (cg < 6 && ch.natal.exp > 359) ch.natal.exp = 359;
      else if (cg < 7 && ch.natal.exp > 579) ch.natal.exp = 579;
      return ch.natal.exp - prev;
    });

    safePatch('core/character/natal', 'ascendQuote', (orig) => (ch, natal) => {
      const nextG = gStep(natal.grade, 1);
      if (nextG < 10) return orig(ch, natal);
      const natalSrc = getSrc('core/character/natal');
      const statsSrc = getSrc('core/character/natalStats');
      const bal = tt.core?.['balance/natal'] ?? {};
      const i = typeof statsSrc?.gradeIndex === 'function' ? statsSrc.gradeIndex(nextG) : Math.max(0, gRank(nextG) - 2);
      const r = typeof natalSrc?.craftIndex === 'function' ? natalSrc.craftIndex(ch) : 0;
      const refineYears = bal.NATAL_REFINE_YEARS ?? [0.5, 1, 2, 4, 8, 16, 24, 36, 50];
      const ascendYears = bal.NATAL_ASCEND_YEARS ?? [0, 3, 6, 12, 25, 50, 90, 150, 240];
      const essenceMult = bal.NATAL_CRAFT_ESSENCE_MULT ?? [1, 0.9, 0.8, 0.7, 0.6, 0.5];
      const failArr = bal.NATAL_CRAFT_FAIL ?? [30, 25, 20, 15, 10, 5];
      const refineCost = bal.NATAL_REFINE_COST ?? 40;
      let heSo = 1;
      try {
        const gObj = tt.core?.['character/grade']?.gradeOf?.(nextG) ?? tt.core?.['character/gradeOrder'];
        if (typeof gObj?.heSo === 'number') heSo = gObj.heSo;
      } catch {}
      const gradesArr = tt.core?.['character/grade']?.GRADES;
      if (Array.isArray(gradesArr) && gradesArr[nextG - 1]?.heSo) heSo = gradesArr[nextG - 1].heSo;
      return {
        years: refineYears[Math.min(i, refineYears.length - 1)] ?? 50,
        essence: (ascendYears[Math.min(i, ascendYears.length - 1)] ?? 240) * (essenceMult[Math.min(r, essenceMult.length - 1)] ?? 1),
        stone: Math.round(refineCost * heSo),
        failPercent: failArr[Math.min(r, failArr.length - 1)] ?? 5,
      };
    });

    safePatch('core/character/natal', 'ascendBlock', (orig) => (ch) => {
      const n = ch?.natal;
      const nextG0 = n ? gStep(n.grade, 1) : 0;
      if (!n || (nextG0 < 10 && gRank(n.grade) < gRank(7))) return orig(ch);
      const statsSrc = getSrc('core/character/natalStats');
      const natalSrc = getSrc('core/character/natal');
      const bal = tt.core?.['balance/natal'] ?? {};
      const tier = typeof statsSrc?.natalTier === 'function' ? statsSrc.natalTier(n.exp ?? 0) : 0;
      if (tier < 3) return 'Cần tầng Viên mãn.';
      const cap = bal.NATAL_GRADE_CAP ?? 10;
      const maxG = bal.NATAL_MAX_GRADE ?? 12;
      if (gRank(n.grade) >= gRank(n.base) + cap || gRank(n.grade) >= gRank(maxG)) return 'Đã tới trần giai.';
      const nextG = gStep(n.grade, 1);
      const maxForRealm = typeof statsSrc?.maxGradeForRealm === 'function' ? statsSrc.maxGradeForRealm(ch.canhGioi) : 7;
      if (nextG === n.grade || gRank(nextG) > gRank(maxForRealm)) return 'Cảnh giới chưa đủ cho phẩm kế tiếp.';
      const quote = natalSrc?.ascendQuote?.(ch, n);
      if (!quote) return null;
      if ((ch.linhThach ?? 0) < quote.stone) return 'Thiếu linh thạch.';
      if (typeof natalSrc?.burnable === 'function' && !natalSrc.burnable(ch, quote.essence)) {
        return 'Thọ nguyên còn quá ít để đốt tinh huyết.';
      }
      return null;
    });

    safePatch('core/character/natal', 'applyAscend', (orig) => (ch, ok) => {
      const n = ch?.natal;
      if (!n) return orig(ch, ok);
      const expectedNext = gStep(n.grade, 1);
      const res = orig(ch, ok);
      if (ok && n.grade !== expectedNext) {
        n.grade = expectedNext;
      }
      return res;
    });

    safePatch('core/character/natal', 'devourPoints', (orig) => (natal, foodGrade) => {
      const bal = tt.core?.['balance/natal'] ?? {};
      const gap = bal.NATAL_DEVOUR_LOW_GAP ?? 3;
      const lowRatio = bal.NATAL_DEVOUR_LOW_RATIO ?? 0.5;
      const base = orig(natal, foodGrade);
      // orig checks foodGrade <= natal.grade - gap; fix using gRank across [7 -> 10]
      const rawLow = foodGrade <= natal.grade - gap;
      const rankLow = gRank(foodGrade) <= gRank(natal.grade) - gap;
      if (rawLow === rankLow) return base;
      return rankLow ? base * lowRatio : base / lowRatio;
    });

    safePatch('core/character/natal', 'applyDevourLearn', (orig) => (ch, runeId, foodGrade) => {
      const bal = tt.core?.['balance/natal'] ?? {};
      const gap = bal.NATAL_LEARN_GAP ?? 2;
      if (ch?.natal && gRank(foodGrade) >= gRank(ch.natal.grade) - gap && foodGrade < ch.natal.grade - gap) {
        // Khi bị kẹt bởi hiệu số thô giữa 7 và 10, truyền grade giả lập đúng rank
        return orig(ch, runeId, ch.natal.grade);
      }
      return orig(ch, runeId, foodGrade);
    });

    safePatch('core/character/natal', 'runeUpgradeBlock', (orig) => (natal, level, foodGrade) => {
      const nv = safeState(tt)?.run?.nhanVat;
      const cg = nv?.natal === natal ? nv.canhGioi : null;
      if ((cg == null || cg <= 5) && level < 4 && (natal?.grade ?? 0) < 10 && (foodGrade ?? 0) < 10) {
        return orig(natal, level, foodGrade);
      }
      const bal = tt.core?.['balance/natal'] ?? {};
      const maxLv = bal.NATAL_RUNE_MAX_LEVEL ?? RUNE_MAX_LEVEL;
      const realmMaxLv = Math.min(maxLv, getMaxRuneLevelForRealm(cg));
      if (level >= maxLv) return 'Văn này đã đầy cấp.';
      if (level >= realmMaxLv) return 'Văn này đã đạt trần cảnh giới hiện tại.';
      const ptsLen = (bal.NATAL_RUNE_LEVEL_POINTS ?? [10, 30]).length;
      const highGap = bal.NATAL_RUNE_HIGH_GAP ?? 0;
      if (level >= ptsLen && gRank(foodGrade) < gRank(natal.grade) - highGap) {
        return 'Món quá yếu để bồi văn cấp cao.';
      }
      return null;
    });

    // 7. Patch core/progress/natal_act
    safePatch('core/progress/natal_act', 'devourItemError', (orig) => (ctx, itemId) => {
      const nv = ctx?.run?.nhanVat;
      const item = ctx?.content?.items?.get?.(itemId);
      if (item && item.loai === 'phap_khi' && !item.thuoc) {
        const g = gItemGrade(item);
        if (g > 7 && gRank(g) <= gRank(12)) {
          // Chạy lại kiểm tra túi/kinh mạch/khóa bằng cách gọi orig với item giả phẩm 7 nếu cần
          if (!(nv?.tuiDo?.[itemId] ?? 0)) return 'Món này không còn trong túi.';
          const res = orig({ ...ctx, content: { ...ctx.content, items: { get: (id) => (id === itemId ? { ...item, pham_cap: 7, grade: 7 } : ctx.content.items.get(id)) } } }, itemId);
          return res;
        }
      }
      return orig(ctx, itemId);
    });

    safePatch('core/progress/natal_act', 'ascendNatalAct', (orig) => (ctx) => {
      const nv = ctx?.run?.nhanVat;
      const natal = nv?.natal;
      if (!natal) return orig(ctx);
      const prevGrade = natal.grade;
      const res = orig(ctx);
      // Nếu dưỡng giai từ 7 -> 10, orig đã gọi grantByproducts với (10 - 1 = 9) không hợp lệ; bù phụ phẩm phẩm 7
      if (prevGrade === 7 && natal.grade === 10 && !res) {
        try {
          const actSrc = getSrc('core/progress/natal_act');
          const natalSrc = getSrc('core/character/natal');
          const bal = tt.core?.['balance/natal'] ?? {};
          const item = ctx.content?.items?.get?.(natal.item);
          const ci = natalSrc?.craftIndex?.(nv) ?? 0;
          const byArr = bal.NATAL_CRAFT_BYPRODUCT ?? [1, 1, 2, 2, 3, 3];
          const count = ci ? (byArr[ci] ?? 1) : (byArr[0] ?? 1);
          if (item && typeof actSrc?.grantByproducts === 'function') {
            actSrc.grantByproducts(ctx, item, gStep(natal.grade, -1), count);
          }
        } catch {}
      }
      return res;
    });

    // 8. Patch UI: hud/screens/character/NatalModal
    safePatch('hud/screens/character/NatalModal', 'phamTag', (orig) => (grade) => {
      try {
        return orig(grade);
      } catch {
        const R = tt.React;
        return R ? R.createElement('span', { className: `bm-pham pham-${grade}` }, `Phẩm ${grade}`) : null;
      }
    });

    safePatch('hud/screens/character/NatalModal', 'RuneChip', (orig) => (props) => {
      if (!natalRunesCore?.RUNES?.[props?.id]) {
        const R = tt.React;
        return R
          ? R.createElement('span', { className: 'bm-van' }, R.createElement('b', null, props?.id ?? 'Văn'))
          : null;
      }
      return orig(props);
    });

    safePatch('hud/screens/character/NatalModal', 'RuneRow', (orig) => (props) => {
      if (!natalRunesCore?.RUNES?.[props?.id]) {
        const R = tt.React;
        return R
          ? R.createElement('div', { className: 'bm-van-hang' }, R.createElement('b', null, props?.id ?? 'Văn'))
          : null;
      }
      return orig(props);
    });

    safePatch('hud/screens/character/NatalModal', 'RuneTab', (orig) => (props) => {
      const R = tt.React;
      const modalSrc = getSrc('hud/screens/character/NatalModal');
      const natalSrc = getSrc('core/character/natal');
      const statsSrc = getSrc('core/character/natalStats');
      const actSrc = getSrc('core/progress/natal_act');
      const st = safeState(tt);
      const nv = st?.run?.nhanVat;
      const natal = nv?.natal;
      if (!R || !nv || !natal || !modalSrc?.RuneChip) return orig(props);

      const h = R.createElement;
      const RuneChip = modalSrc.RuneChip;
      const act = props?.act;
      const runesMap = natalRunesCore?.RUNES ?? {};
      const groupNames = natalRunesCore?.RUNE_GROUP_NAME ?? {
        strike: 'Công', guard: 'Thủ', heal: 'Hồi', effect: 'Hiệu ứng', form: 'Dạng', element: 'Hệ', inner: 'Nội tại',
      };
      const slotCount = statsSrc?.natalSlotCount?.(natal) ?? 0;
      const damaged = statsSrc?.isNatalDamaged?.(nv) ?? false;
      const known = Object.keys(nv.natalRunes ?? {});
      const groups = Object.keys(groupNames)
        .map((g) => ({ g, ids: known.filter((id) => runesMap[id]?.group === g) }))
        .filter((x) => x.ids.length > 0);
      const lvOf = (id) => natalSrc?.runeLevel?.(nv, id) ?? 0;
      const mutOf = (id) => !!modalSrc?.isMutant?.(nv, id);

      const slotIndices = Array.from({ length: MAX_SLOTS }, (_, idx) => idx);
      return h(
        R.Fragment,
        null,
        damaged && h('p', { className: 'red' }, 'Bản mệnh chấn tổn, văn đều tắt, chưa khắc được.'),
        h('h3', { className: 'bm-tieu-de' }, 'Ô khắc ', h('span', { className: 'hud-phu' }, natal.runes.length, ' / ', slotCount)),
        h(
          'div',
          { className: 'bm-o-khac' },
          slotIndices.map((idx) => {
            const u = natal.runes[idx];
            if (u) {
              return h(RuneChip, {
                key: idx,
                id: u,
                level: lvOf(u),
                mutant: mutOf(u),
                on: true,
                onClick: () => act?.((d) => actSrc?.unengraveNatalAct?.(d, u)),
              });
            }
            if (idx < slotCount) {
              return h('div', { key: idx, className: 'bm-trong', title: 'Ô trống, chờ một văn trong kho.' }, '+');
            }
            const lockTxt = idx === 3 && gRank(natal.base) >= gRank(7)
              ? 'Viên mãn'
              : (SLOT_LOCK_LABELS[idx] ?? 'Sau Dưỡng giai');
            return h('div', { key: idx, className: 'bm-trong khoa', title: `Mở ở ${lockTxt}.` }, '🔒');
          })
        ),
        h('h3', { className: 'bm-tieu-de' }, 'Bẩm sinh'),
        h(RuneChip, {
          id: natal.innate.id,
          level: lvOf(natal.innate.id),
          mutant: mutOf(natal.innate.id),
          on: true,
          extra: 'không chiếm ô',
        }),
        h('h3', { className: 'bm-tieu-de' }, 'Kho văn ', h('span', { className: 'hud-phu' }, 'giữ qua Hóa bản mệnh')),
        !groups.length && h('p', { className: 'hud-phu' }, 'Chưa ngộ văn nào. Văn ẩn trong pháp khí, phải thôn phệ mới thấy.'),
        groups.map(({ g, ids }) =>
          h(
            'div',
            { key: g, className: 'bm-nhom' },
            h(
              'div',
              { className: 'bm-nhom-ten hud-phu' },
              h('span', null, groupNames[g] ?? g),
              h('span', null, { effect: 'tối đa 2, uy ×0,85 mỗi văn', form: 'tối đa 1', element: 'tối đa 1' }[g] ?? 'tự do')
            ),
            h(
              'div',
              { className: 'bm-chips' },
              ids.map((id) => {
                if (id === natal.innate.id) {
                  return h(RuneChip, { key: id, id, level: lvOf(id), mutant: mutOf(id), on: true, extra: 'là văn bẩm sinh' });
                }
                const on = natal.runes.includes(id);
                const cost = natalSrc?.engraveCost?.(nv, id) ?? 0;
                return h(RuneChip, {
                  key: id,
                  id,
                  level: lvOf(id),
                  mutant: mutOf(id),
                  on,
                  onClick: on ? undefined : () => act?.((f) => actSrc?.engraveNatalAct?.(f, id)),
                  extra: on ? 'đang khắc' : cost ? `${cost} linh thạch` : 'miễn phí',
                });
              })
            )
          )
        )
      );
    });

    safePatch('hud/screens/character/NatalModal', 'BodyTab', (orig) => (props) => {
      const R = tt.React;
      const modalSrc = getSrc('hud/screens/character/NatalModal');
      const natalSrc = getSrc('core/character/natal');
      const statsSrc = getSrc('core/character/natalStats');
      const outSrc = getSrc('core/character/natalOutput');
      const actSrc = getSrc('core/progress/natal_act');
      const st = safeState(tt);
      const nv = st?.run?.nhanVat;
      const natal = nv?.natal;
      if (!R || !nv || !natal) return orig(props);

      const tier = statsSrc?.natalTier?.(natal.exp ?? 0) ?? 0;
      // Chỉ dùng orig khi chưa vượt tầng 3 và chưa chạm trần grade 7->10
      if (tier <= 3 && gRank(natal.grade) < gRank(7)) {
        return orig(props);
      }

      const h = R.createElement;
      const act = props?.act;
      const item = props?.item;
      const phamTag = modalSrc?.phamTag ?? ((g) => h('span', { className: `bm-pham pham-${g}` }, `Phẩm ${g}`));
      const RuneRow = modalSrc?.RuneRow;
      const fmt = modalSrc?.fmt ?? fmtNum;
      const activeList = outSrc?.activeRunes?.(nv) ?? [];
      const slotCount = statsSrc?.natalSlotCount?.(natal) ?? 0;
      const damaged = statsSrc?.isNatalDamaged?.(nv) ?? false;
      const maxBar = TIER_EXP[TIER_EXP.length - 1] + 20;
      const temperErr = natalSrc?.temperBlock?.(nv);
      const temperY = natalSrc?.temperYears?.(natal) ?? 1;
      const ascendErr = natalSrc?.ascendBlock?.(nv);
      const nextG = gStep(natal.grade, 1);
      const canAscendQuote = nextG !== natal.grade && gRank(natal.grade) < gRank(12);
      const ascQuote = canAscendQuote ? natalSrc?.ascendQuote?.(nv, natal) : null;
      const blood = tier >= 3 ? outSrc?.bloodSacrificeSkill?.(nv, { dang: 'cong', ten: '', uy: 1, uyLuc: 1, hoi: 0, phi: 0, item: natal.item, he: [] }) : null;
      const tierMarks = ['2', '3', 'Mãn', 'Linh', 'Đạo'];

      return h(
        R.Fragment,
        null,
        h(
          'div',
          { className: 'bm-dau' },
          h('span', { className: `bnv-o bm-o bm-o-lon pham-${natal.grade}` }, item?.ten?.slice?.(0, 2) ?? 'Bảo'),
          h(
            'div',
            null,
            h('strong', null, item?.ten ?? natal.item),
            h(
              'div',
              { className: 'bm-hang' },
              phamTag(natal.grade),
              gRank(natal.grade) > gRank(natal.base) && h('span', { className: 'hud-phu' }, 'gốc ', phamTag(natal.base)),
              damaged && h('span', { className: 'bm-chip bad' }, 'Tổn')
            ),
            h(
              'div',
              { className: 'hud-phu' },
              `Hệ số cố định ×${fmt(GRID_MULT[Math.min(tier, GRID_MULT.length - 1)])}`,
              tier >= 1 ? ' · phí chiêu ×0.85' : '',
              tier >= 2 ? ' · hồi chiêu −1 (tối thiểu 1)' : ''
            )
          )
        ),
        damaged && h(
          'div',
          { className: 'bm-tom' },
          h('span', { className: 'red' }, 'Bản mệnh chấn tổn: chiêu và văn tạm tắt.'),
          h('button', { type: 'button', className: 'nut-phu', onClick: () => act?.((d) => actSrc?.mendNatalAct?.(d)) }, 'Tĩnh dưỡng')
        ),
        h(
          'div',
          { className: 'bm-tang', title: `Tâm huyết ${Math.floor(natal.exp)}, mốc ${TIER_EXP.slice(1).join(' / ')}.` },
          h(
            'div',
            { className: 'bm-tang-bar' },
            h('i', { style: { width: `${Math.min(100, (natal.exp / maxBar) * 100)}%` } }),
            TIER_EXP.slice(1).map((tVal, idx) =>
              h(
                'span',
                { key: tVal, className: `bm-moc${natal.exp >= tVal ? ' got' : ''}`, style: { left: `${(tVal / maxBar) * 100}%` } },
                h('em', null, tierMarks[idx] ?? String(idx + 2))
              )
            )
          ),
          h(
            'div',
            { className: 'bm-hang' },
            h('b', null, TIER_NAMES[Math.min(tier, TIER_NAMES.length - 1)] ?? 'Đạo Thành'),
            h('span', { className: 'hud-phu' }, `tâm huyết ${Math.floor(natal.exp)}`)
          )
        ),
        h(
          'div',
          { className: 'bm-hang bm-nut' },
          h(
            'button',
            {
              type: 'button',
              className: 'nut-phu',
              disabled: !!temperErr,
              title: temperErr ?? `Đốt ${fmt(temperY)} năm thọ, +3 tâm huyết.`,
              onClick: () => act?.((d) => actSrc?.temperNatalAct?.(d)),
            },
            'Huyết luyện ',
            h('span', { className: 'red' }, `−${fmt(temperY)} năm`)
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'nut-phu',
              disabled: !!ascendErr || !ascQuote,
              title: ascendErr ?? (ascQuote ? `Ôn dưỡng lên phẩm ${nextG}: ${fmt(ascQuote.years)} năm, hỏng ${ascQuote.failPercent}%, ${ascQuote.stone} linh thạch.` : ''),
              onClick: () => act?.((d) => actSrc?.ascendNatalAct?.(d)),
            },
            'Dưỡng giai',
            ascQuote && !ascendErr && h('span', { className: 'red' }, ` −${fmt(ascQuote.essence)} năm`)
          )
        ),
        RuneRow && h(
          'section',
          { className: 'bm-muc' },
          h('h3', { className: 'bm-tieu-de' }, 'Văn đang khắc ', h('span', { className: 'hud-phu' }, `${natal.runes.length} / ${slotCount} ô · chưa kể văn bẩm sinh`)),
          h(
            'div',
            { className: 'bm-van-ds' },
            activeList.map((r, idx) =>
              h(RuneRow, {
                key: r.id,
                id: r.id,
                level: r.level,
                mutant: r.mutant,
                tag: idx === 0 ? 'bẩm sinh' : undefined,
                idle: natalRunesSrc?.isRuneIdle?.(r.id, item?.chieu?.dang),
              })
            ),
            Array.from({ length: Math.max(0, slotCount - natal.runes.length) }, (_, idx) =>
              h('div', { key: `empty-${idx}`, className: 'bm-van-hang bm-van-trong' }, 'Ô trống · sang tab Văn để khắc')
            )
          ),
          blood && h(
            'p',
            { className: 'hud-phu bm-te' },
            `Tế huyết: mỗi trận một lần, uy ×2, đốt ${fmt(blood.bloodYears ?? 0)} năm thọ và 8% khí huyết.`
          )
        ),
        h(
          'div',
          { className: 'bm-cuoi' },
          h('span', { className: 'hud-phu' }, 'Cắt đứt liên kết: món về túi, văn đã ngộ vẫn giữ.'),
          h('button', { type: 'button', className: 'nut-phu bm-hoa', onClick: () => act?.((d) => actSrc?.releaseNatalAct?.(d)) }, 'Hóa bản mệnh…')
        )
      );
    });
  }

  function setupNghichThienDiBao(mod, tt) {
    if (!mod || !tt) return;

    const getSrc = (modulePath) => {
      try {
        const s = tt.src;
        if (!s) return null;
        if (typeof s === 'function') return s(modulePath) ?? null;
        return s[modulePath] ?? null;
      } catch {
        return null;
      }
    };

    const safePatch = (modulePath, fnName, wrapperFactory) => {
      try {
        if (typeof mod.patch !== 'function') return false;
        const modSrc = getSrc(modulePath);
        if (!modSrc || !(fnName in modSrc)) return false;
        mod.patch(modulePath, fnName, (orig) => {
          const wrapped = wrapperFactory(orig);
          return function (...args) {
            try {
              return wrapped.apply(this, args);
            } catch (err) {
              console.warn(`[mod_nam_viet] Fallback ${modulePath}.${fnName}:`, err);
              return orig.apply(this, args);
            }
          };
        });
        return true;
      } catch (err) {
        console.warn(`[mod_nam_viet] Bỏ qua patch ${modulePath}.${fnName}:`, err);
        return false;
      }
    };

    // 1. Scale Nghịch Thiên (pham_cap === 8) vào CG 6–8 (Luyện Hư ×1.6, Hợp Thể ×2.2, Đại Thừa ×2.4 -> hệ số 12)
    const phamSrc = getSrc('core/character/pham') ?? tt.core?.['character/pham'];
    const NT_CG_HIGH_MULT = { 6: 1.6, 7: 2.2, 8: 2.4 };
    safePatch('core/character/pham', 'gradeMult', (orig) => (item, realm) => {
      const r = Math.floor(Number(realm));
      if (!Number.isFinite(r) || r <= 5) {
        return orig(item, realm);
      }
      const isNT = typeof phamSrc?.laNghichThien === 'function'
        ? phamSrc.laNghichThien(item)
        : (item?.pham_cap === 8 || item === 8);
      if (isNT) {
        return NT_CG_HIGH_MULT[r] ?? 2.4;
      }
      return orig(item, realm);
    });

    // 2. Bổ sung chú giải scale CG 6–8 cho Nghịch Thiên trong tooltip Giải thích phẩm
    safePatch('hud/screens/character/explain', 'giaiPham', (orig) => (grade) => {
      const lines = orig(grade);
      if (grade === 8 && Array.isArray(lines)) {
        return [
          ...lines,
          'Nam Việt mở rộng: Luyện Hư ×1.6, Hợp Thể ×2.2, Đại Thừa ×2.4.',
        ];
      }
      return lines;
    });
  }

// 4. Cấu hình tuyến biển đồng bộ với mod.yaml (map.seaRoutes) & travelBlock thuần khiết
const SEA_ROUTE_RULES = [
  { id: 'do_son_cat_ba', ben: ['dd.phuong_thi_do_son', 'dd.dao_cat_ba'], minRealm: 3, ltCost: 50 },
  { id: 'ha_tien_phu_quoc', ben: ['dd.ha_tien', 'dd.dao_phu_quoc'], minRealm: 4, ltCost: 120 },
  { id: 'phu_quoc_tho_chu', ben: ['dd.dao_phu_quoc', 'dd.dao_tho_chu'], minRealm: 5, ltCost: 220 },
  { id: 'hoai_pho_ly_son', ben: ['dd.hoai_pho', 'dd.dao_ly_son'], minRealm: 5, ltCost: 260 },
  { id: 'nghe_tinh_quang_binh', ben: ['dd.vung_bien_nghe_tinh', 'dd.hai_vuc_quang_binh'], minRealm: 6, ltCost: 420 },
  { id: 'quang_binh_cua_tung', ben: ['dd.hai_vuc_quang_binh', 'dd.vung_xoay_cua_tung'], minRealm: 6, ltCost: 500 },
  { id: 'hoai_pho_hoang_sa', ben: ['dd.hoai_pho', 'dd.hoang_sa'], minRealm: 6, ltCost: 650 },
  { id: 'cua_tung_hoang_sa', ben: ['dd.vung_xoay_cua_tung', 'dd.hai_trinh_hoai_pho_hoang_sa_1'], minRealm: 6, ltCost: 700 },
  { id: 'gia_dinh_con_lon', ben: ['dd.gia_dinh', 'dd.dao_con_lon'], minRealm: 6, ltCost: 650 },
  { id: 'hoang_sa_truong_sa', ben: ['dd.hoang_sa', 'dd.truong_sa'], minRealm: 7, ltCost: 1100 },
  { id: 'quy_nhon_truong_sa', ben: ['dd.vinh_quy_nhon', 'dd.truong_sa'], minRealm: 7, ltCost: 1200 },
  { id: 'gia_dinh_truong_sa', ben: ['dd.gia_dinh', 'dd.truong_sa'], minRealm: 8, ltCost: 1500 },
];

const SEA_ISLAND_RULES = {
  'dd.hoang_sa': { id: 'island_hoang_sa', minRealm: 6, ltCost: 650 },
  'dd.truong_sa': { id: 'island_truong_sa', minRealm: 7, ltCost: 1100 },
  'dd.dao_con_lon': { id: 'island_dao_con_lon', minRealm: 6, ltCost: 650 },
};

function matchSeaRouteWith(tt, stOrEnv, fromSlot, toSlot) {
  try {
    const world = getWorld(tt, stOrEnv);
    if (!world || !fromSlot || !toSlot) return null;
    const { sl: s1 } = getSlotAndPlace(world, fromSlot);
    const { sl: s2 } = getSlotAndPlace(world, toSlot);
    const d1 = s1?.dia_danh ?? s1?.diaDanh;
    const d2 = s2?.dia_danh ?? s2?.diaDanh;
    if (d1 && d2) {
      const exact = SEA_ROUTE_RULES.find((r) =>
        (r.ben[0] === d1 && r.ben[1] === d2) || (r.ben[1] === d1 && r.ben[0] === d2)
      );
      if (exact) return exact;
    }
    if (d2 && d1 !== d2 && SEA_ISLAND_RULES[d2]) {
      return SEA_ISLAND_RULES[d2];
    }
    return null;
  } catch {
    return null;
  }
}

const NAM_VIET_QUOC_MAP = [
  {
    oldId: 'quoc.ung',
    newId: 'quoc.dai_viet',
    defaults: {
      gia_mua: { dan_duoc: 1.5, cong_phap: 1.1 },
    },
    vao_dat: [
      'Bia đá khắc bốn chữ "Đại Việt cương giới", nét chữ ngay ngắn như sách thánh hiền. Qua bia là đất Đại Việt: lễ nhiều, đan đắt, quan lại hỏi tu bài.',
      'Tới {dia_danh}, đất Đại Việt. Ven đường có miếu Tiên Tổ nhỏ, khói hương chưa tắt; người qua lại chắp tay vái rồi mới đi tiếp.',
    ],
  },
  {
    oldId: 'quoc.thinh',
    newId: 'quoc.gia_dinh',
    defaults: {
      gia_mua: { dan_duoc: 0.9 },
      phi_phuong_thi: 0.1,
    },
    vao_dat: [
      'Vào đất Gia Định. Trạm thuế dựng ngay đầu bến, thư lại ghi tên hàng hóa trước khi ghi tên người. Ở đây đan rẻ, nhưng mua gì cũng mất phí phường thị.',
      'Tới {dia_danh}, đất Gia Định. Tiếng bàn tính lách cách từ mấy gian hàng ven sông. Người Gia Định nói: cái gì cũng có giá.',
    ],
  },
  {
    oldId: 'quoc.luong',
    newId: 'quoc.tay_nguyen',
    defaults: {
      gia_mua: { dan_duoc: 1.2, cong_phap: 1.1, linh_duoc: 1.2 },
      gia_ban: { yeu_tai: 1.2 },
    },
    vao_dat: [
      'Vào đất Tây Nguyên. Cờ đen của quan ải phần phật trên gò đất đỏ, lính gác nhìn ngươi như nhìn một thanh đao chưa biết sắc hay cùn. Ở đây yêu tài bán được giá, ngoài thành thì không ai hỏi chuyện sống chết.',
      'Tới {dia_danh}, đất Tây Nguyên. Gió đại ngàn mang mùi tanh của da thú phơi khô. Nhà sàn nào cũng treo một ngọn đèn đỏ nơi ngưỡng cửa.',
    ],
  },
  {
    oldId: 'quoc.viem',
    newId: 'quoc.hoan_thuan',
    defaults: {
      gia_mua: { phap_khi: 1.3, linh_duoc: 0.95 },
      gia_ban: { yeu_tai: 0.8 },
    },
    vao_dat: [
      'Vào đất Hoan Thuận. Không khí oi nồng, rừng xanh thẫm. Đầu làng nào cũng có miếu thần, và ở không xa đó thường là một ngôi chùa.',
      'Tới {dia_danh}, đất Hoan Thuận. Một bà lão đặt nắm xôi trước gốc đa, lẩm nhẩm khấn thổ địa. Ở đây linh thảo rẻ, nhưng lời thần làng lớn hơn lời vua.',
    ],
  },
  {
    oldId: 'quoc.minh',
    newId: 'quoc.nam_hai',
    defaults: {
      gia_mua: { dan_duoc: 1.3, phap_khi: 1.3, cong_phap: 1.2, linh_duoc: 1.3, nguyen_lieu: 1.3 },
      gia_ban: { yeu_tai: 1.2 },
    },
    vao_dat: [
      'Vào hải vực Nam Hải. Gió biển thổi rát mặt, xa xa một đài canh đá san hô đứng lặng trên đảo đá. Người ở đây ít lời, hàng ít, cái gì cũng đắt.',
      'Tới {dia_danh}, đất Nam Hải. Trên cổng đá khắc hình Giao Long quấn sóng. Lính canh hỏi ngươi đúng một câu: "Ở lại bao lâu?"',
    ],
  },
];

const installQuocGiaValidatePatch = () => {
  try {
    const entry = globalThis.__tuTienPatch?.['core/content/validate/index'];
    if (!entry || typeof entry[0] !== 'string' || typeof entry[1] !== 'function' || !Array.isArray(entry[2])) {
      return false;
    }
    const names = entry[0].split(',').map((s) => s.trim());
    const idx = names.indexOf('validateContent');
    if (idx < 0 || typeof entry[2][idx] !== 'function') return false;
    const orig = entry[1]()[idx];
    if (typeof orig !== 'function' || orig.__nvQuocGiaPatched) return false;

    const wrapped = function (content, opts) {
      if (Array.isArray(opts?.quocGia) && opts.quocGia.includes('dai_viet') && content?.quocGia instanceof Map) {
        const qg = content.quocGia;
        for (const spec of NAM_VIET_QUOC_MAP) {
          const baseEntry = qg.get(spec.oldId);
          const existing = qg.get(spec.newId);
          const srcEntry = baseEntry ?? existing;
          const nextEntry = { id: spec.newId };

          const giaMua = srcEntry?.gia_mua ?? spec.defaults.gia_mua;
          if (giaMua && typeof giaMua === 'object') {
            nextEntry.gia_mua = { ...giaMua };
          }
          const giaBan = srcEntry?.gia_ban ?? spec.defaults.gia_ban;
          if (giaBan && typeof giaBan === 'object') {
            nextEntry.gia_ban = { ...giaBan };
          }
          const phiPhuongThi = srcEntry?.phi_phuong_thi ?? spec.defaults.phi_phuong_thi;
          if (typeof phiPhuongThi === 'number') {
            nextEntry.phi_phuong_thi = phiPhuongThi;
          }
          nextEntry.vao_dat = Array.isArray(existing?.vao_dat) && existing.vao_dat.length > 0
            ? [...existing.vao_dat]
            : [...spec.vao_dat];

          qg.delete(spec.oldId);
          qg.set(spec.newId, nextEntry);
        }
      }
      return orig.call(this, content, opts);
    };
    wrapped.__nvQuocGiaPatched = true;
    entry[2][idx](wrapped);
    return true;
  } catch {
    return false;
  }
};

installQuocGiaValidatePatch();

const getActiveBosses = (wb) => {
  if (!wb) return [];
  if (Array.isArray(wb.activeBosses)) return wb.activeBosses.filter(Boolean);
  return wb.activeBoss ? [wb.activeBoss] : [];
};


// =====================================================================
// TRACK C SYSTEMS: Cửu Trùng Huyền Tháp, Thiên Cơ Lệnh, Sơn Hà Tàng Bảo Đồ
// Cấu hình IDs tập trung để đồng bộ dễ dàng với Track A (data) & Track B (icons)
// =====================================================================
const TRACK_C_CONFIG = {
  matTichRecipes: {
    teaItemId: 'item.nam_viet_ngo_dao_thanh_tam_tra',
    teaItemName: 'Ngộ Đạo Thanh Tâm Trà',
    recipes: [
      { tqId: 'item.nam_viet_tq_luc_thuy_vo_ngan', mtId: 'item.nam_viet_mt_luc_thuy_vo_ngan', name: 'Lục Thủy Vô Ngân Kiếm Phổ' },
      { tqId: 'item.nam_viet_tq_nhat_kiem_khai_thien', mtId: 'item.nam_viet_mt_nhat_kiem_khai_thien', name: 'Nhất Kiếm Khai Thiên Môn' },
      { tqId: 'item.nam_viet_tq_thap_bo_nhat_sat', mtId: 'item.nam_viet_mt_thap_bo_nhat_sat', name: 'Thập Bộ Nhất Sát Đao Phổ' },
      { tqId: 'item.nam_viet_tq_huyet_nguyet_tram_long', mtId: 'item.nam_viet_mt_huyet_nguyet_tram_long', name: 'Huyết Nguyệt Trảm Long Lục' },
      { tqId: 'item.nam_viet_tq_hanh_khat_tieu_dao', mtId: 'item.nam_viet_mt_hanh_khat_tieu_dao', name: 'Hành Khất Tiêu Dao Bổng Phổ' },
      { tqId: 'item.nam_viet_tq_doan_nhac_ban_long', mtId: 'item.nam_viet_mt_doan_nhac_ban_long', name: 'Đoạn Nhạc Bàn Long Côn Kinh' },
      { tqId: 'item.nam_viet_tq_hang_long_kinh_hai', mtId: 'item.nam_viet_mt_hang_long_kinh_hai', name: 'Hàng Long Kinh Hải Chưởng Phổ' },
      { tqId: 'item.nam_viet_tq_kim_cang_bat_hoai', mtId: 'item.nam_viet_mt_kim_cang_bat_hoai', name: 'Kim Cang Bất Hoại Quyền Yếu' },
      { tqId: 'item.nam_viet_tq_vo_hinh_thien_chu', mtId: 'item.nam_viet_mt_vo_hinh_thien_chu', name: 'Vô Hình Thiên Chu Phổ' },
      { tqId: 'item.nam_viet_tq_thap_dien_mai_phuc', mtId: 'item.nam_viet_mt_thap_dien_mai_phuc', name: 'Thập Diện Mai Phục Đàn Phổ' },
      { tqId: 'item.nam_viet_tq_trieu_tich_nhiep_hon', mtId: 'item.nam_viet_mt_trieu_tich_nhiep_hon', name: 'Triều Tịch Nhiếp Hồn Âm' },
      { tqId: 'item.nam_viet_tq_khon_tien_toa_than', mtId: 'item.nam_viet_mt_khon_tien_toa_than', name: 'Khốn Tiên Tỏa Thần Trận Phổ' },
      { tqId: 'item.nam_viet_dm_tq_hoa_lu_long_quyen', mtId: 'item.nam_viet_dm_mt_hoa_lu_long_quyen', name: 'Hoa Lư Long Quyền Phổ' },
      { tqId: 'item.nam_viet_dm_tq_u_minh_doc_kinh', mtId: 'item.nam_viet_dm_mt_u_minh_doc_kinh', name: 'U Minh Độc Chướng Kinh' },
      { tqId: 'item.nam_viet_dm_tq_lang_biang_tuyet_kiem', mtId: 'item.nam_viet_dm_mt_lang_biang_tuyet_kiem', name: 'Lang Biang Tuyết Lĩnh Kiếm Quyết' },
      { tqId: 'item.nam_viet_dm_tq_truong_son_loi_dao', mtId: 'item.nam_viet_dm_mt_truong_son_loi_dao', name: 'Trường Sơn Lôi Đình Đao Lục' },
      { tqId: 'item.nam_viet_dm_tq_hoang_sa_thach_tran', mtId: 'item.nam_viet_dm_mt_hoang_sa_thach_tran', name: 'Hoàng Sa Thạch Sàng Trận Đồ' },
      { tqId: 'item.nam_viet_dm_tq_thien_co_van_tuong', mtId: 'item.nam_viet_dm_mt_thien_co_van_tuong', name: 'Thiên Cơ Vạn Tượng Chân Kinh' },
    ],
  },
  tower: {
    anchorSlotIds: ['slot.0047', 'slot.0048', 'slot.0049', 'slot.0051'],
    tiers: {
      ha: 'bc.khuon.nam_viet_huyen_thap_ha',
      trung: 'bc.khuon.nam_viet_huyen_thap_trung',
      thuong: 'bc.khuon.nam_viet_huyen_thap_thuong',
    },
    passItemId: 'item.nam_viet_pha_ai_lenh',
    crystalItemId: 'item.nam_viet_huyen_thap_tinh_thach',
    archetypes: [
      {
        id: 'kiem',
        name: 'Kiếm Tu',
        title: 'Kiếm Linh Hộ Tháp',
        he: ['kim', 'phong'],
        roleHp: 0.90, roleSp: 1.15, roleTd: 1.15, roleThu: 0.90,
        skills: [
          'chieu.nam_viet_nam_quoc_son_ha_kiem',
          'chieu.nam_viet_hoanh_son_phong_kiem',
          'chieu.nam_viet_thuan_thien_cuu_kiem',
          'chieu.nam_viet_vo_anh_phong_kiem',
          'chieu.nam_viet_mt_nhat_kiem_khai_thien',
        ],
      },
      {
        id: 'dao',
        name: 'Đao Khách',
        title: 'Huyết Đao Hành Giả',
        he: ['hoa', 'am'],
        roleHp: 1.05, roleSp: 1.20, roleTd: 0.95, roleThu: 0.95,
        skills: [
          'chieu.nam_viet_huyet_sat_cuong_dao',
          'chieu.nam_viet_doan_nhac_than_dao',
          'chieu.nam_viet_hu_khong_doan_khi_tram',
          'chieu.nam_viet_mt_huyet_nguyet_tram_long',
        ],
      },
      {
        id: 'phap',
        name: 'Pháp Tu',
        title: 'Ngũ Hành Pháp Linh',
        he: ['hoa', 'bang'],
        roleHp: 0.90, roleSp: 1.25, roleTd: 1.00, roleThu: 0.85,
        skills: [
          'chieu.nam_viet_tat_phuong_lieu_nguyen',
          'chieu.nam_viet_chiem_thanh_hoa_thap',
          'chieu.nam_viet_huyen_bang_dong_thien',
          'chieu.nam_viet_phuong_hoang_niet_ban_viem',
        ],
      },
      {
        id: 'doc',
        name: 'Độc Cổ Sư',
        title: 'U Minh Độc Sư',
        he: ['am', 'moc'],
        roleHp: 1.00, roleSp: 1.05, roleTd: 1.05, roleThu: 1.00,
        skills: [
          'chieu.nam_viet_u_minh_chuong_doc',
          'chieu.nam_viet_u_minh_van_doc_linh',
          'chieu.nam_viet_thuc_kim_doc_vu',
          'chieu.nam_viet_co_vuong_phe_huyet',
        ],
      },
      {
        id: 'loi',
        name: 'Lôi Tu',
        title: 'Cửu Tiêu Lôi Sứ',
        he: ['loi', 'kim'],
        roleHp: 0.95, roleSp: 1.15, roleTd: 1.15, roleThu: 0.90,
        skills: [
          'chieu.nam_viet_nam_hai_than_loi',
          'chieu.nam_viet_cuu_thien_tu_tieu_loi',
          'chieu.nam_viet_loi_nguc_cam_co',
          'chieu.nam_viet_thai_co_liet_bao_loi_tram',
        ],
      },
      {
        id: 'tran',
        name: 'Trận Pháp Sư',
        title: 'Bát Quái Trận Sư',
        he: ['tho', 'thuy'],
        roleHp: 1.10, roleSp: 1.05, roleTd: 0.90, roleThu: 1.15,
        skills: [
          'chieu.nam_viet_bach_dang_thuy_tran',
          'chieu.nam_viet_that_son_phu_tran',
          'chieu.nam_viet_bat_quai_toa_thien_tran',
          'chieu.nam_viet_hon_don_thuc_linh_tran',
        ],
      },
      {
        id: 'ho_ve',
        name: 'Hộ Vệ Tháp',
        title: 'Kim Cang Thủ Vệ',
        he: ['tho', 'kim'],
        roleHp: 1.30, roleSp: 0.85, roleTd: 0.85, roleThu: 1.30,
        skills: [
          'chieu.nam_viet_tan_vien_ban_thach',
          'chieu.nam_viet_kim_cang_phuc_ma_an',
          'chieu.nam_viet_tuyet_ngoc_bang_tam_giap',
          'chieu.nam_viet_mt_kim_cang_bat_hoai',
        ],
      },
    ],
    shop: [
      { id: 'shop_thien_co_lenh', itemId: 'item.nam_viet_thien_co_lenh', linhThach: 0, name: 'Thiên Cơ Lệnh', cost: 3, qty: 1, minFloor: 1 },
      { id: 'shop_ngo_dao_tra', itemId: 'item.nam_viet_ngo_dao_thanh_tam_tra', linhThach: 0, name: 'Ngộ Đạo Thanh Tâm Trà', cost: 5, qty: 1, minFloor: 1 },
      { id: 'shop_son_ha_so', itemId: 'item.nam_viet_son_ha_bao_do_so', linhThach: 0, name: 'Sơn Hà Tàng Bảo Đồ (Sơ Quyển)', cost: 6, qty: 1, minFloor: 5 },
      { id: 'shop_linh_thach', itemId: null, linhThach: 0, dynamicLt: true, name: 'Túi Linh Thạch (theo cảnh giới)', cost: 10, qty: 1, minFloor: 10, limitPerRun: 5 },
      { id: 'shop_thien_co_bao_hap', itemId: 'item.nam_viet_thien_co_bao_hap', linhThach: 0, name: 'Thiên Cơ Bảo Hạp', cost: 12, qty: 1, minFloor: 10 },
      { id: 'shop_hong_linh_dan', itemId: 'item.nam_viet_hong_linh_kiem_y_dan', linhThach: 0, name: 'Hồng Lĩnh Kiếm Ý Đan', cost: 15, qty: 1, minFloor: 10, limitPerRun: 3 },
      { id: 'shop_son_ha_trung', itemId: 'item.nam_viet_son_ha_bao_do_trung', linhThach: 0, name: 'Sơn Hà Tàng Bảo Đồ (Trung Quyển)', cost: 18, qty: 1, minFloor: 15 },
      { id: 'shop_nguyen_anh_dan', itemId: 'item.nam_viet_nguyen_anh_tu_tinh_dan', linhThach: 0, name: 'Nguyên Anh Tụ Tinh Đan', cost: 22, qty: 1, minFloor: 15, limitPerRun: 3 },
      { id: 'shop_bach_ngoc_an', itemId: 'item.nam_viet_tb_bach_ngoc_tinh_the', linhThach: 0, name: 'Bạch Ngọc Tịnh Thế Ấn', cost: 65, qty: 1, minFloor: 30, limitPerRun: 1 },
      { id: 'shop_thien_co_bi_hap', itemId: 'item.nam_viet_thien_co_bi_hap', linhThach: 0, name: 'Thiên Cơ Bí Hạp', cost: 40, qty: 1, minFloor: 25 },
      { id: 'shop_chi_ton_lenh', itemId: 'item.nam_viet_chi_ton_thien_co_lenh', linhThach: 0, name: 'Chí Tôn Thiên Cơ Lệnh', cost: 60, qty: 1, minFloor: 25, limitPerRun: 2 },
      { id: 'shop_luyen_hu_dan', itemId: 'item.nam_viet_luyen_hu_pha_gioi_dan', linhThach: 0, name: 'Luyện Hư Phá Giới Đan', cost: 55, qty: 1, minFloor: 30, limitPerRun: 2 },
      { id: 'shop_khon_tien_pho', itemId: 'item.nam_viet_mt_khon_tien_toa_than', linhThach: 0, name: 'Khốn Tiên Tỏa Thần Trận Phổ', cost: 150, qty: 1, minFloor: 45, limitPerRun: 1 },
      { id: 'shop_thuong_co_bi_do', itemId: 'item.nam_viet_thuong_co_bi_do', linhThach: 0, name: 'Thượng Cổ Bí Đồ', cost: 120, qty: 1, minFloor: 35, limitPerRun: 2 },
      { id: 'shop_thai_co_hong_hoang', itemId: 'item.nam_viet_cb_thai_co_hong_hoang_chi_bao', linhThach: 0, name: 'Thái Cổ Hồng Hoang Chí Bảo', cost: 220, qty: 1, minFloor: 60, limitPerRun: 1 },
    ],
  },
  thienCoLenh: {
    npcId: 'npc.nam_viet_muc_da_lao_nhan',
    npcName: 'Mục Dã Lão Nhân',
    tokenItemId: 'item.nam_viet_thien_co_lenh',
    supremeTokenItemId: 'item.nam_viet_chi_ton_thien_co_lenh',
    badgeItemId: 'item.nam_viet_da_tau_tin_vat',
    hubSlotIds: ['slot.0001', 'slot.0002', 'slot.0003', 'slot.0028', 'slot.0015'],
    milestones: [5, 10, 25, 50, 100, 200, 350, 500, 1000, 2000, 4000, 8000],
    cycleLength: 8000,
    minorMilestones: {
      every10: { itemId: 'item.nam_viet_thien_co_lenh', qty: 1, lt: 100, label: 'Thưởng Chuỗi Bội 10' },
      every50: { itemId: 'item.nam_viet_thien_co_bao_hap', qty: 1, lt: 600, label: 'Thưởng Chuỗi Bội 50' },
    },
    difficultyBrackets: [
      { key: '1_50',     minStreak: 0,    maxStreak: 49,   minRealm: 0, maxRealm: 2, qtyScale: 1, ltMult: 1.0, expMult: 1.0, preferRegions: ['dai_viet', 'hoan_thuan', 'gia_dinh'], label: 'Sơ Nhập Giang Hồ · Luyện Khí – Trúc Cơ' },
      { key: '51_300',   minStreak: 50,   maxStreak: 299,  minRealm: 2, maxRealm: 5, qtyScale: 1, ltMult: 1.8, expMult: 1.6, preferTypes: ['sea_courier', 'collect_specialty', 'slay_beast', 'deliver_consumable', 'scout_landmark'], label: 'Tung Hoành Tứ Phương · Kết Đan – Hóa Thần' },
      { key: '301_2000', minStreak: 300,  maxStreak: 1999, minRealm: 4, maxRealm: 7, qtyScale: 2, ltMult: 3.5, expMult: 3.0, preferTypes: ['escort_caravan', 'slay_beast', 'sea_courier', 'collect_specialty', 'deliver_consumable', 'scout_landmark'], label: 'Tinh Anh Thiên Cơ · Nguyên Anh – Hợp Thể' },
      { key: '2001_8000',minStreak: 2000, maxStreak: 999999, minRealm: 5, maxRealm: 8, qtyScale: 3, ltMult: 7.0, expMult: 6.0, preferTypes: ['slay_beast', 'escort_caravan', 'collect_specialty', 'deliver_consumable', 'sea_courier', 'scout_landmark'], label: 'Thiên Cơ Chí Tôn · Đại Thừa – Độ Kiếp' },
    ],
    milestoneRewards: {
      5:    { items: [{ id: 'item.nam_viet_bao_do_manh_1', qty: 1 }, { id: 'item.nam_viet_tan_do_pham_pham', qty: 1 }], lt: 50, label: 'Mảnh Bích Họa I & Tàn Đồ Phàm Phẩm' },
      10:   { items: [{ id: 'item.nam_viet_bao_do_manh_2', qty: 1 }, { id: 'item.nam_viet_tan_phien_tay_nguyen', qty: 1 }], lt: 100, label: 'Mảnh Bích Họa II & Tàn Phiến Tây Nguyên' },
      25:   { items: [{ id: 'item.nam_viet_bao_do_manh_3', qty: 1 }, { id: 'item.nam_viet_hong_linh_co_do', qty: 1 }], lt: 250, label: 'Mảnh Bích Họa III & Hồng Lĩnh Cổ Đồ' },
      50:   { title: 'Thiên Cơ Hành Giả', items: [{ id: 'item.nam_viet_bao_do_manh_4', qty: 1 }, { id: 'item.nam_viet_hai_do_nam_hai', qty: 1 }, { id: 'item.nam_viet_son_ha_bao_do_so', qty: 1 }], lt: 600, label: 'Mảnh Bích Họa IV, Hải Đồ Nam Hải & Tàng Bảo Đồ (Sơ)' },
      100:  { title: 'Thiên Cơ Bách Luyện', items: [{ id: 'item.nam_viet_son_ha_bao_do_trung', qty: 1 }, { id: 'item.nam_viet_thien_co_bao_hap', qty: 1 }, { id: 'item.nam_viet_thien_co_lenh', qty: 2 }], lt: 1500, label: 'Thiên Cơ Bách Luyện · Sơn Hà Bảo Đồ (Trung), Thiên Cơ Bảo Hạp & 2x Thiên Cơ Lệnh' },
      200:  {
        title: 'Thiên Cơ Sứ Giả',
        items: [{ id: 'item.nam_viet_son_ha_bao_do_trung', qty: 1 }, { id: 'item.nam_viet_thien_co_bao_hap', qty: 2 }, { id: 'item.nam_viet_cb_thien_co_ngoc_boi', qty: 1 }, { id: 'item.nam_viet_dm_tq_hoa_lu_long_quyen', qty: 1 }],
        randomBonusPool: [{ id: 'item.nam_viet_dm_mt_hoa_lu_long_quyen', qty: 1, name: 'Hoa Lư Long Quyển' }, { id: 'item.nam_viet_dm_tq_u_minh_doc_kinh', qty: 1, name: 'U Minh Độc Kinh (Tàn Quyển)' }, { id: 'item.nam_viet_nguyen_anh_tu_tinh_dan', qty: 2, name: 'Nguyên Anh Tụ Tinh Đan' }],
        lt: 3500, label: 'Thiên Cơ Ngọc Bội, Tàng Bảo Đồ (Trung) & Tàn Quyển Hoa Lư',
      },
      350:  {
        items: [{ id: 'item.nam_viet_son_ha_bao_do_trung', qty: 1 }, { id: 'item.nam_viet_thien_co_bi_hap', qty: 1 }, { id: 'item.nam_viet_chi_ton_thien_co_lenh', qty: 1 }],
        lt: 7000, label: 'Sơn Hà Tàng Bảo Đồ (Trung), Thiên Cơ Bí Hạp & 1x Chí Tôn Thiên Cơ Lệnh',
      },
      500:  {
        title: 'Thiên Cơ Ngũ Bách',
        items: [{ id: 'item.nam_viet_son_ha_bao_do_cao', qty: 1 }, { id: 'item.nam_viet_thien_co_bi_hap', qty: 1 }, { id: 'item.nam_viet_cb_thien_co_vo_cuc_an', qty: 1 }, { id: 'item.nam_viet_dm_mt_u_minh_doc_kinh', qty: 1 }],
        randomBonusPool: [{ id: 'item.nam_viet_dm_tq_lang_biang_tuyet_kiem', qty: 1, name: 'Lang Biang Tuyết Kiếm (Tàn Quyển)' }, { id: 'item.nam_viet_dm_tq_truong_son_loi_dao', qty: 1, name: 'Trường Sơn Lôi Đao (Tàn Quyển)' }, { id: 'item.nam_viet_luyen_hu_pha_gioi_dan', qty: 2, name: 'Luyện Hư Phá Giới Đan' }],
        lt: 12000, label: 'Thiên Cơ Vô Cực Ấn, Tàng Bảo Đồ (Thượng) & U Minh Độc Kinh',
      },
      1000: {
        title: 'Thiên Cơ Thiên Quân',
        items: [{ id: 'item.nam_viet_thuong_co_bi_do', qty: 1 }, { id: 'item.nam_viet_chi_ton_thien_co_lenh', qty: 2 }, { id: 'item.nam_viet_cb_lac_hong_tran_the_kiem', qty: 1 }, { id: 'item.nam_viet_dm_mt_lang_biang_tuyet_kiem', qty: 1 }],
        randomBonusPool: [{ id: 'item.nam_viet_dm_mt_truong_son_loi_dao', qty: 1, name: 'Trường Sơn Lôi Đao' }, { id: 'item.nam_viet_dm_tq_hoang_sa_thach_tran', qty: 1, name: 'Hoàng Sa Thạch Trận (Tàn Quyển)' }, { id: 'item.nam_viet_phoi_than_binh_thuong_co', qty: 1, name: 'Phôi Thần Binh Thượng Cổ' }],
        lt: 25000, label: 'Lạc Hồng Trấn Thế Kiếm, Thượng Cổ Bí Đồ & Lang Biang Tuyết Kiếm',
      },
      2000: {
        title: 'Thiên Cơ Tông Sư',
        items: [{ id: 'item.nam_viet_thuong_co_bi_do', qty: 2 }, { id: 'item.nam_viet_thien_co_bi_hap', qty: 2 }, { id: 'item.nam_viet_cb_cuu_chau_van_ly_do', qty: 1 }, { id: 'item.nam_viet_dm_mt_truong_son_loi_dao', qty: 1 }],
        randomBonusPool: [{ id: 'item.nam_viet_dm_mt_hoang_sa_thach_tran', qty: 1, name: 'Hoàng Sa Thạch Trận' }, { id: 'item.nam_viet_dm_tq_thien_co_van_tuong', qty: 1, name: 'Thiên Cơ Vạn Tượng (Tàn Quyển)' }, { id: 'item.nam_viet_hop_the_an_than_hoan', qty: 2, name: 'Hợp Thể An Thần Hoàn' }],
        lt: 60000, label: 'Cửu Châu Vạn Lý Đồ, 2x Thượng Cổ Bí Đồ & Trường Sơn Lôi Đao',
      },
      4000: {
        title: 'Thiên Cơ Thánh Thủ',
        items: [{ id: 'item.nam_viet_thuong_co_bi_do', qty: 3 }, { id: 'item.nam_viet_chi_ton_thien_co_lenh', qty: 5 }, { id: 'item.nam_viet_dm_mt_hoang_sa_thach_tran', qty: 1 }, { id: 'item.nam_viet_mt_khon_tien_toa_than', qty: 1 }],
        randomBonusPool: [{ id: 'item.nam_viet_dm_mt_thien_co_van_tuong', qty: 1, name: 'Thiên Cơ Vạn Tượng' }, { id: 'item.nam_viet_dai_thua_van_co_dan', qty: 2, name: 'Đại Thừa Vạn Cổ Đan' }, { id: 'item.nam_viet_phu_tien_gioi_van_ly_don', qty: 2, name: 'Tiên Giới Vạn Lý Độn Phù' }],
        lt: 120000, label: 'Hoàng Sa Thạch Trận, Khốn Tiên Tỏa Thần & 5x Chí Tôn Lệnh',
      },
      8000: {
        title: 'Vô Thượng Thiên Cơ Chí Tôn',
        items: [{ id: 'item.nam_viet_thuong_co_bi_do', qty: 5 }, { id: 'item.nam_viet_chi_ton_thien_co_lenh', qty: 10 }, { id: 'item.nam_viet_thien_co_bi_hap', qty: 5 }, { id: 'item.nam_viet_cb_thai_co_hong_hoang_chi_bao', qty: 1 }, { id: 'item.nam_viet_dm_mt_thien_co_van_tuong', qty: 1 }],
        randomBonusPool: [{ id: 'item.nam_viet_cuu_thien_nam_hoa_dao_kinh', qty: 1, name: 'Cửu Thiên Nam Hỏa Đạo Kinh' }, { id: 'item.nam_viet_dai_thua_van_co_dan', qty: 3, name: 'Đại Thừa Vạn Cổ Đan' }],
        lt: 250000, label: 'Vô Thượng Đại Mãn Quán 8000 · Thái Cổ Hồng Hoang Chí Bảo & Thiên Cơ Vạn Tượng',
      },
    },
    highTierQuestPool: [
      {
            "key": "base_nam_viet_ld_thien_nam_linh_sam",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Thiên Nam Linh Sâm",
            "desc": "Nghe đồn vùng Thuận Hóa cổ thành vẫn còn ẩn giấu Thiên Nam Linh Sâm; hãy thu thập 1 phần nộp về Thiên Cơ Các.",
            "itemId": "item.nam_viet_ld_thien_nam_linh_sam",
            "itemName": "Thiên Nam Linh Sâm",
            "qty": 1,
            "hintSlotId": "slot.3103",
            "hintPlaceName": "Phong Nha Phong Di Tích",
            "minRealm": 6,
            "ltReward": 25500,
            "expReward": 1680
      },
      {
            "key": "base_nam_viet_ld_lac_viet_thai_tue",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Lạc Việt Thái Tuế",
            "desc": "Dược đường Thiên Cơ Các tại rừng thiêng Ngọc Linh sương phủ cần 1 gốc Lạc Việt Thái Tuế ngàn năm linh khí để luyện thượng phẩm linh đan.",
            "itemId": "item.nam_viet_ld_lac_viet_thai_tue",
            "itemName": "Lạc Việt Thái Tuế",
            "qty": 1,
            "hintSlotId": "slot.1599",
            "hintPlaceName": "Chợ Thảo Dược Ngọc Linh",
            "minRealm": 7,
            "ltReward": 38450,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_ld_hong_hoang_bat_tu_thao",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Hồng Hoang Bất Tử Thảo",
            "desc": "Dược đường Thiên Cơ Các tại chốn Nam Bộ thủy mạch thông linh cần 1 gốc Hồng Hoang Bất Tử Thảo ngàn năm linh khí để luyện thượng phẩm linh đan.",
            "itemId": "item.nam_viet_ld_hong_hoang_bat_tu_thao",
            "itemName": "Hồng Hoang Bất Tử Thảo",
            "qty": 1,
            "hintSlotId": "slot.2953",
            "hintPlaceName": "Thất Sơn Phong Chợ Tiên",
            "minRealm": 8,
            "ltReward": 192250,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_ld_cuu_chuyen_hoan_hon_lien",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Cửu Chuyển Hoàn Hồn Liên",
            "desc": "Nghe đồn vùng biển khơi linh triều cuồn cuộn vẫn còn ẩn giấu Cửu Chuyển Hoàn Hồn Liên; hãy thu thập 1 phần nộp về Thiên Cơ Các.",
            "itemId": "item.nam_viet_ld_cuu_chuyen_hoan_hon_lien",
            "itemName": "Cửu Chuyển Hoàn Hồn Liên",
            "qty": 1,
            "hintSlotId": "slot.0033",
            "hintPlaceName": "Đảo Phú Lâm Cổ Trấn",
            "minRealm": 8,
            "ltReward": 195850,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_nl_hu_khong_huyen_thiet",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Thái Bạch Huyền Thiết",
            "desc": "Luyện khí đại sư tại đất Bắc Bộ cổ kính đang đúc pháp bảo bản mệnh, khẩn thiết cần 1 khối Thái Bạch Huyền Thiết.",
            "itemId": "item.nam_viet_nl_hu_khong_huyen_thiet",
            "itemName": "Thái Bạch Huyền Thiết",
            "qty": 1,
            "hintSlotId": "slot.0339",
            "hintPlaceName": "Bí Cảnh Đỉnh Fansipan",
            "minRealm": 6,
            "ltReward": 21000,
            "expReward": 1680
      },
      {
            "key": "base_nam_viet_nl_hon_don_hu_khong_thach",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Hỗn Độn Tinh Thạch",
            "desc": "Khối Hỗn Độn Tinh Thạch rèn từ linh mạch đất trung châu linh khí giao hòa là vật liệu hiếm; hãy mang 1 phần về Thiên Cơ Các.",
            "itemId": "item.nam_viet_nl_hon_don_hu_khong_thach",
            "itemName": "Hỗn Độn Tinh Thạch",
            "qty": 1,
            "hintSlotId": "slot.3103",
            "hintPlaceName": "Phong Nha Phong Di Tích",
            "minRealm": 7,
            "ltReward": 39125,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_nl_thai_at_tinh_kim",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Thái Ất Tinh Kim",
            "desc": "Xưởng luyện khí phương Nam thiếu hụt tài liệu, treo giải cao tìm 1 Thái Ất Tinh Kim thượng hạng.",
            "itemId": "item.nam_viet_nl_thai_at_tinh_kim",
            "itemName": "Thái Ất Tinh Kim",
            "qty": 1,
            "hintSlotId": "slot.1599",
            "hintPlaceName": "Chợ Thảo Dược Ngọc Linh",
            "minRealm": 7,
            "ltReward": 38450,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_nl_khai_thien_than_thiet",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Khai Thiên Thần Thiết",
            "desc": "Thiên Cơ Các thu mua 1 Khai Thiên Thần Thiết tinh thuần từ đất Gia Định trù phú phương Nam để tu bổ phi thuyền và hộ sơn đại trận.",
            "itemId": "item.nam_viet_nl_khai_thien_than_thiet",
            "itemName": "Khai Thiên Thần Thiết",
            "qty": 1,
            "hintSlotId": "slot.2953",
            "hintPlaceName": "Thất Sơn Phong Chợ Tiên",
            "minRealm": 8,
            "ltReward": 198550,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_yt_cu_kinh_long_tu",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Cự Kình Long Tu",
            "desc": "Yêu thú thượng cổ hoành hành tại vùng hải đảo Nam Hải sóng dữ; hãy thu thập 1 Cự Kình Long Tu làm bằng chứng và nguyên liệu luyện khí.",
            "itemId": "item.nam_viet_yt_cu_kinh_long_tu",
            "itemName": "Cự Kình Long Tu",
            "qty": 1,
            "hintSlotId": "slot.0033",
            "hintPlaceName": "Đảo Phú Lâm Cổ Trấn",
            "minRealm": 6,
            "ltReward": 25500,
            "expReward": 1680
      },
      {
            "key": "base_nam_viet_yt_hai_long_vuong_ngoc_chau",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Hải Long Vương Ngọc Châu",
            "desc": "Thiên Cơ Các cần 1 Hải Long Vương Ngọc Châu mang sát khí tinh thuần để rèn binh khí trừ ma nơi miền Nhị Hà linh mạch.",
            "itemId": "item.nam_viet_yt_hai_long_vuong_ngoc_chau",
            "itemName": "Hải Long Vương Ngọc Châu",
            "qty": 1,
            "hintSlotId": "slot.0339",
            "hintPlaceName": "Bí Cảnh Đỉnh Fansipan",
            "minRealm": 7,
            "ltReward": 39125,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_yt_phuong_hoang_lac_viet_chan_vu",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Phượng Hoàng Lạc Việt Chân Vũ",
            "desc": "Trận tuyến vùng Thuận Hóa cổ thành cần gia cố cấm chế, Thiên Cơ Các ủy thác tìm hoặc họa 1 đạo Phượng Hoàng Lạc Việt Chân Vũ.",
            "itemId": "item.nam_viet_yt_phuong_hoang_lac_viet_chan_vu",
            "itemName": "Phượng Hoàng Lạc Việt Chân Vũ",
            "qty": 1,
            "hintSlotId": "slot.3103",
            "hintPlaceName": "Phong Nha Phong Di Tích",
            "minRealm": 8,
            "ltReward": 198550,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_yt_than_quy_luc_thuy_giap",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Thần Quy Lục Thủy Giáp",
            "desc": "Chiến lợi phẩm Thần Quy Lục Thủy Giáp từ đại yêu chốn sơn lâm cổ mộc Tây Nguyên đang được các tông môn tranh đoạt; hãy nộp 1 phần cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_yt_than_quy_luc_thuy_giap",
            "itemName": "Thần Quy Lục Thủy Giáp",
            "qty": 1,
            "hintSlotId": "slot.1599",
            "hintPlaceName": "Chợ Thảo Dược Ngọc Linh",
            "minRealm": 8,
            "ltReward": 195850,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_thai_hu_tu_vi_dan",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Thái Hư Tu Vi Đan",
            "desc": "Thiên Cơ Các đang khẩn cầu 1 viên Thái Hư Tu Vi Đan để trợ lực tu sĩ miền sông nước Cửu Long xung kích cảnh giới.",
            "itemId": "item.nam_viet_thai_hu_tu_vi_dan",
            "itemName": "Thái Hư Tu Vi Đan",
            "qty": 1,
            "hintSlotId": "slot.2077",
            "hintPlaceName": "Đồn Tây Ninh Bích",
            "minRealm": 6,
            "ltReward": 27525,
            "expReward": 1680
      },
      {
            "key": "base_nam_viet_hop_the_ngu_dao_dan",
            "type": "deliver_consumable",
            "regionKey": "nam_hai",
            "title": "Cung Ứng Thái Huyền Ngộ Đạo Đan",
            "desc": "Mục Dã Lão Nhân phát lệnh thu mua 1 Thái Huyền Ngộ Đạo Đan; có thể tự khai lò luyện chế hoặc tìm tại vùng biển khơi linh triều cuồn cuộn.",
            "itemId": "item.nam_viet_hop_the_ngu_dao_dan",
            "itemName": "Thái Huyền Ngộ Đạo Đan",
            "qty": 1,
            "hintSlotId": "slot.0033",
            "hintPlaceName": "Đảo Phú Lâm Cổ Trấn",
            "minRealm": 7,
            "ltReward": 38450,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_cuu_chuyen_bat_tu_dan",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Cửu Chuyển Bất Tử Đan",
            "desc": "Lò luyện đan tại đất Bắc Bộ cổ kính vừa tắt lửa, cần gấp 1 Cửu Chuyển Bất Tử Đan bổ sung vào kho dự trữ.",
            "itemId": "item.nam_viet_cuu_chuyen_bat_tu_dan",
            "itemName": "Cửu Chuyển Bất Tử Đan",
            "qty": 1,
            "hintSlotId": "slot.0339",
            "hintPlaceName": "Bí Cảnh Đỉnh Fansipan",
            "minRealm": 8,
            "ltReward": 157150,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_thai_thuong_vo_cuc_dan",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Thái Thượng Vô Cực Đan",
            "desc": "Thiên Cơ Các đang khẩn cầu 1 viên Thái Thượng Vô Cực Đan để trợ lực tu sĩ đất trung châu linh khí giao hòa xung kích cảnh giới.",
            "itemId": "item.nam_viet_thai_thuong_vo_cuc_dan",
            "itemName": "Thái Thượng Vô Cực Đan",
            "qty": 1,
            "hintSlotId": "slot.3103",
            "hintPlaceName": "Phong Nha Phong Di Tích",
            "minRealm": 8,
            "ltReward": 165700,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_pl_hu_khong_tram_phu",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Đoạn Không Trảm Phù",
            "desc": "Trận tuyến rừng thiêng Ngọc Linh sương phủ cần gia cố cấm chế, Thiên Cơ Các ủy thác tìm hoặc họa 1 đạo Đoạn Không Trảm Phù.",
            "itemId": "item.nam_viet_pl_hu_khong_tram_phu",
            "itemName": "Đoạn Không Trảm Phù",
            "qty": 1,
            "hintSlotId": "slot.1599",
            "hintPlaceName": "Chợ Thảo Dược Ngọc Linh",
            "minRealm": 6,
            "ltReward": 26400,
            "expReward": 1680
      },
      {
            "key": "base_nam_viet_pl_dao_van_kiem_trieu_phu",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Đạo Văn Kiếm Triệu Phù",
            "desc": "Linh văn cổ trận tại vùng rừng tràm U Minh bạt ngàn có dấu hiệu rạn nứt, cần 1 lá Đạo Văn Kiếm Triệu Phù để trấn áp kịp thời.",
            "itemId": "item.nam_viet_pl_dao_van_kiem_trieu_phu",
            "itemName": "Đạo Văn Kiếm Triệu Phù",
            "qty": 1,
            "hintSlotId": "slot.2953",
            "hintPlaceName": "Thất Sơn Phong Chợ Tiên",
            "minRealm": 7,
            "ltReward": 38450,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_pl_khai_thien_nhat_kich_phu",
            "type": "deliver_consumable",
            "regionKey": "nam_hai",
            "title": "Cung Ứng Khai Thiên Nhất Kích Phù",
            "desc": "Linh văn cổ trận tại miền đảo xa long mạch ẩn tàng có dấu hiệu rạn nứt, cần 1 lá Khai Thiên Nhất Kích Phù để trấn áp kịp thời.",
            "itemId": "item.nam_viet_pl_khai_thien_nhat_kich_phu",
            "itemName": "Khai Thiên Nhất Kích Phù",
            "qty": 1,
            "hintSlotId": "slot.0033",
            "hintPlaceName": "Đảo Phú Lâm Cổ Trấn",
            "minRealm": 8,
            "ltReward": 173350,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_pl_cuu_tieu_than_loi_phu",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Cửu Tiêu Thần Lôi Phù",
            "desc": "Trận tuyến đất Bắc Bộ cổ kính cần gia cố cấm chế, Thiên Cơ Các ủy thác tìm hoặc họa 1 đạo Cửu Tiêu Thần Lôi Phù.",
            "itemId": "item.nam_viet_pl_cuu_tieu_than_loi_phu",
            "itemName": "Cửu Tiêu Thần Lôi Phù",
            "qty": 1,
            "hintSlotId": "slot.0339",
            "hintPlaceName": "Bí Cảnh Đỉnh Fansipan",
            "minRealm": 8,
            "ltReward": 181000,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_no_than_lien_chau",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Nỏ Thần Liên Châu",
            "desc": "Để điều chế bí dược trấn áp tâm ma, Mục Dã Lão Nhân cần gấp 1 Nỏ Thần Liên Châu từ vùng đất trung châu linh khí giao hòa.",
            "itemId": "item.nam_viet_no_than_lien_chau",
            "itemName": "Nỏ Thần Liên Châu",
            "qty": 1,
            "hintSlotId": "slot.3103",
            "hintPlaceName": "Phong Nha Phong Di Tích",
            "minRealm": 7,
            "ltReward": 40925,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_nho_chu_van_an_luat_thu",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Chu Văn An Thất Trảm Sớ",
            "desc": "Kỳ trân Chu Văn An Thất Trảm Sớ của vùng chốn sơn lâm cổ mộc Tây Nguyên đang khan hiếm, Thiên Cơ Các treo thưởng tìm 1 phần.",
            "itemId": "item.nam_viet_nho_chu_van_an_luat_thu",
            "itemName": "Chu Văn An Thất Trảm Sớ",
            "qty": 1,
            "hintSlotId": "slot.1599",
            "hintPlaceName": "Chợ Thảo Dược Ngọc Linh",
            "minRealm": 7,
            "ltReward": 67700,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_huyet_huyet_hai_phan_thien_dao",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Huyết Hải Phần Thiên Đao",
            "desc": "Kỳ trân Huyết Hải Phần Thiên Đao của vùng đất Gia Định trù phú phương Nam đang khan hiếm, Thiên Cơ Các treo thưởng tìm 1 phần.",
            "itemId": "item.nam_viet_huyet_huyet_hai_phan_thien_dao",
            "itemName": "Huyết Hải Phần Thiên Đao",
            "qty": 1,
            "hintSlotId": "slot.2953",
            "hintPlaceName": "Thất Sơn Phong Chợ Tiên",
            "minRealm": 7,
            "ltReward": 74450,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_phu_dong_thiet_ma_giap",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Phù Đổng Thiết Mã Giáp",
            "desc": "Trận tuyến miền đảo xa long mạch ẩn tàng cần gia cố cấm chế, Thiên Cơ Các ủy thác tìm hoặc họa 1 đạo Phù Đổng Thiết Mã Giáp.",
            "itemId": "item.nam_viet_phu_dong_thiet_ma_giap",
            "itemName": "Phù Đổng Thiết Mã Giáp",
            "qty": 1,
            "hintSlotId": "slot.0033",
            "hintPlaceName": "Đảo Phú Lâm Cổ Trấn",
            "minRealm": 8,
            "ltReward": 189100,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_van_kiep_hoan_kiem_dao",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Vạn Kiếp Hoàn Kiếm Đạo",
            "desc": "Khí vận vùng kinh kỳ Thăng Long biến động, các đại tông môn đồng loạt đặt mua 1 Vạn Kiếp Hoàn Kiếm Đạo phòng khi đại chiến.",
            "itemId": "item.nam_viet_van_kiep_hoan_kiem_dao",
            "itemName": "Vạn Kiếp Hoàn Kiếm Đạo",
            "qty": 1,
            "hintSlotId": "slot.0339",
            "hintPlaceName": "Bí Cảnh Đỉnh Fansipan",
            "minRealm": 6,
            "ltReward": 34500,
            "expReward": 1680
      },
      {
            "key": "base_nam_viet_thanh_giong_thiet_cot_dao",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Thánh Gióng Thiết Cốt Đạo",
            "desc": "Thiên Cơ Các thu mua 1 Thánh Gióng Thiết Cốt Đạo tinh thuần từ miền Hoành Sơn hiểm trở để tu bổ phi thuyền và hộ sơn đại trận.",
            "itemId": "item.nam_viet_thanh_giong_thiet_cot_dao",
            "itemName": "Thánh Gióng Thiết Cốt Đạo",
            "qty": 1,
            "hintSlotId": "slot.3103",
            "hintPlaceName": "Phong Nha Phong Di Tích",
            "minRealm": 7,
            "ltReward": 40250,
            "expReward": 1940
      },
      {
            "key": "base_nam_viet_nho_thang_long_ngoc_gian",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Thăng Long Khuê Văn Ngọc Giản",
            "desc": "Luyện khí đại sư tại vùng cao nguyên gió đại ngàn đang đúc pháp bảo bản mệnh, khẩn thiết cần 1 khối Thăng Long Khuê Văn Ngọc Giản.",
            "itemId": "item.nam_viet_nho_thang_long_ngoc_gian",
            "itemName": "Thăng Long Khuê Văn Ngọc Giản",
            "qty": 1,
            "hintSlotId": "slot.1599",
            "hintPlaceName": "Chợ Thảo Dược Ngọc Linh",
            "minRealm": 8,
            "ltReward": 173800,
            "expReward": 2200
      },
      {
            "key": "base_nam_viet_huyet_co_viet_huyet_than_kinh",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Cổ Việt Huyết Thần Kinh",
            "desc": "Thiên Cơ Các mở yến tiệc chiêu đãi cao nhân vùng rừng tràm U Minh bạt ngàn, cần gấp 1 phần Cổ Việt Huyết Thần Kinh trứ danh.",
            "itemId": "item.nam_viet_huyet_co_viet_huyet_than_kinh",
            "itemName": "Cổ Việt Huyết Thần Kinh",
            "qty": 1,
            "hintSlotId": "slot.2953",
            "hintPlaceName": "Thất Sơn Phong Chợ Tiên",
            "minRealm": 8,
            "ltReward": 187300,
            "expReward": 2200
      },
      {
            "key": "dm_ds_tuyet_lien_mau_son",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Tuyết Liên Mẫu Sơn",
            "desc": "Thương hội vùng kinh kỳ Thăng Long đặt hàng 1 Tuyết Liên Mẫu Sơn thượng phẩm; hãy thu thập mang về giao cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_tuyet_lien_mau_son",
            "itemName": "Tuyết Liên Mẫu Sơn",
            "qty": 1,
            "hintSlotId": "slot.2288",
            "hintPlaceName": "Đồn Kẻ Chợ Huyền",
            "minRealm": 5,
            "ltReward": 3600,
            "expReward": 950
      },
      {
            "key": "dm_ds_linh_can_u_minh_co",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Linh Căn U Minh Cổ",
            "desc": "Danh vật Linh Căn U Minh Cổ nức tiếng một phương vùng rừng tràm U Minh bạt ngàn; Mục Dã Lão Nhân nhờ đạo hữu tìm giúp 1 phần.",
            "itemId": "item.nam_viet_ds_linh_can_u_minh_co",
            "itemName": "Linh Căn U Minh Cổ",
            "qty": 1,
            "hintSlotId": "slot.1659",
            "hintPlaceName": "Phường Thị Cần Giờ",
            "minRealm": 5,
            "ltReward": 3800,
            "expReward": 980
      },
      {
            "key": "dm_ds_huyet_ngoc_truong_sa",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Huyết Ngọc Trường Sa",
            "desc": "Thương hội vùng biển khơi linh triều cuồn cuộn đặt hàng 1 Huyết Ngọc Trường Sa thượng phẩm; hãy thu thập mang về giao cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_huyet_ngoc_truong_sa",
            "itemName": "Huyết Ngọc Trường Sa",
            "qty": 1,
            "hintSlotId": "slot.0012",
            "hintPlaceName": "Ải Song Tử Tây",
            "minRealm": 6,
            "ltReward": 5400,
            "expReward": 1400
      },
      {
            "key": "dm_ds_tien_tram_ngoc_linh",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Tiên Trầm Ngọc Linh",
            "desc": "Thiên Cơ Các mở yến tiệc chiêu đãi cao nhân đại ngàn Tây Nguyên thâm u, cần gấp 1 phần Tiên Trầm Ngọc Linh trứ danh.",
            "itemId": "item.nam_viet_ds_tien_tram_ngoc_linh",
            "itemName": "Tiên Trầm Ngọc Linh",
            "qty": 1,
            "hintSlotId": "slot.1599",
            "hintPlaceName": "Chợ Thảo Dược Ngọc Linh",
            "minRealm": 6,
            "ltReward": 5600,
            "expReward": 1450
      },
      {
            "key": "dm_ds_thien_loi_thach_truong_son",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Thiên Lôi Thạch Trường Sơn",
            "desc": "Danh vật Thiên Lôi Thạch Trường Sơn nức tiếng một phương vùng Thuận Hóa cổ thành; Mục Dã Lão Nhân nhờ đạo hữu tìm giúp 1 phần.",
            "itemId": "item.nam_viet_ds_thien_loi_thach_truong_son",
            "itemName": "Thiên Lôi Thạch Trường Sơn",
            "qty": 1,
            "hintSlotId": "slot.1600",
            "hintPlaceName": "Phường Thị Trầm Hương",
            "minRealm": 6,
            "ltReward": 5500,
            "expReward": 1420
      },
      {
            "key": "dm_ds_long_chau_bach_long_vi",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Long Châu Bạch Long Vĩ",
            "desc": "Danh vật Long Châu Bạch Long Vĩ nức tiếng một phương vùng hải đảo Nam Hải sóng dữ; Mục Dã Lão Nhân nhờ đạo hữu tìm giúp 1 phần.",
            "itemId": "item.nam_viet_ds_long_chau_bach_long_vi",
            "itemName": "Long Châu Bạch Long Vĩ",
            "qty": 1,
            "hintSlotId": "slot.3301",
            "hintPlaceName": "Bạch Long Vĩ Xích Cổ Địa",
            "minRealm": 7,
            "ltReward": 7800,
            "expReward": 2100
      },
      {
            "key": "dm_ds_thach_tinh_hoang_sa",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Thạch Tinh Hoàng Sa",
            "desc": "Thiên Cơ Các mở yến tiệc chiêu đãi cao nhân miền đảo xa long mạch ẩn tàng, cần gấp 1 phần Thạch Tinh Hoàng Sa trứ danh.",
            "itemId": "item.nam_viet_ds_thach_tinh_hoang_sa",
            "itemName": "Thạch Tinh Hoàng Sa",
            "qty": 1,
            "hintSlotId": "slot.0033",
            "hintPlaceName": "Đảo Phú Lâm Cổ Trấn",
            "minRealm": 7,
            "ltReward": 8000,
            "expReward": 2200
      },
      {
            "key": "dm_ds_hong_hoang_tien_tuy",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Hồng Hoang Tiên Tủy",
            "desc": "Thương hội đại ngàn Tây Nguyên thâm u đặt hàng 1 Hồng Hoang Tiên Tủy thượng phẩm; hãy thu thập mang về giao cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_hong_hoang_tien_tuy",
            "itemName": "Hồng Hoang Tiên Tủy",
            "qty": 1,
            "hintSlotId": "slot.1599",
            "hintPlaceName": "Chợ Thảo Dược Ngọc Linh",
            "minRealm": 8,
            "ltReward": 12500,
            "expReward": 3400
      },
      {
            "key": "dm_nguyen_anh_tu_tinh_dan",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Nguyên Anh Tụ Tinh Đan",
            "desc": "Khí vận vùng kinh kỳ Thăng Long biến động, các đại tông môn đồng loạt đặt mua 1 Nguyên Anh Tụ Tinh Đan phòng khi đại chiến.",
            "itemId": "item.nam_viet_nguyen_anh_tu_tinh_dan",
            "itemName": "Nguyên Anh Tụ Tinh Đan",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 4,
            "ltReward": 2800,
            "expReward": 760
      },
      {
            "key": "dm_luyen_hu_pha_gioi_dan",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Luyện Hư Phá Giới Đan",
            "desc": "Lò luyện đan tại dải đất Hoan Thuận gió cát vừa tắt lửa, cần gấp 1 Luyện Hư Phá Giới Đan bổ sung vào kho dự trữ.",
            "itemId": "item.nam_viet_luyen_hu_pha_gioi_dan",
            "itemName": "Luyện Hư Phá Giới Đan",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 6,
            "ltReward": 5800,
            "expReward": 1500
      },
      {
            "key": "dm_hop_the_an_than_hoan",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Hợp Thể An Thần Hoàn",
            "desc": "Thiên Cơ Các đang khẩn cầu 1 viên Hợp Thể An Thần Hoàn để trợ lực tu sĩ chốn sơn lâm cổ mộc Tây Nguyên xung kích cảnh giới.",
            "itemId": "item.nam_viet_hop_the_an_than_hoan",
            "itemName": "Hợp Thể An Thần Hoàn",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 7,
            "ltReward": 8200,
            "expReward": 2250
      },
      {
            "key": "dm_dai_thua_van_co_dan",
            "type": "deliver_consumable",
            "regionKey": "nam_hai",
            "title": "Cung Ứng Đại Thừa Vạn Cổ Đan",
            "desc": "Tàng Kinh Các thiếu hụt đan dược thượng phẩm; hãy mang 1 Đại Thừa Vạn Cổ Đan về giao cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_dai_thua_van_co_dan",
            "itemName": "Đại Thừa Vạn Cổ Đan",
            "qty": 1,
            "hintSlotId": "slot.0061",
            "hintPlaceName": "Đảo Côn Lôn",
            "minRealm": 8,
            "ltReward": 13000,
            "expReward": 3500
      },
      {
            "key": "dm_phu_nguyen_anh_ho_menh",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Nguyên Anh Hộ Mệnh Phù",
            "desc": "Thiên Cơ Các thu nạp 1 Nguyên Anh Hộ Mệnh Phù phục vụ đội tuần tra cao giai nơi miền Nhị Hà linh mạch.",
            "itemId": "item.nam_viet_phu_nguyen_anh_ho_menh",
            "itemName": "Nguyên Anh Hộ Mệnh Phù",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 4,
            "ltReward": 2700,
            "expReward": 740
      },
      {
            "key": "dm_phu_huyen_thien_diet_ma",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Huyền Thiên Diệt Ma Phù",
            "desc": "Hành giả vượt hiểm cảnh dải đất Hoan Thuận gió cát đang cần gấp 1 Huyền Thiên Diệt Ma Phù hộ thân; hãy mang về nộp cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_phu_huyen_thien_diet_ma",
            "itemName": "Huyền Thiên Diệt Ma Phù",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 6,
            "ltReward": 5600,
            "expReward": 1480
      },
      {
            "key": "dm_phu_dao_van_pha_khong",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Đạo Văn Phá Không Phù",
            "desc": "Linh văn cổ trận tại đất Gia Định trù phú phương Nam có dấu hiệu rạn nứt, cần 1 lá Đạo Văn Phá Không Phù để trấn áp kịp thời.",
            "itemId": "item.nam_viet_phu_dao_van_pha_khong",
            "itemName": "Đạo Văn Phá Không Phù",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 7,
            "ltReward": 8100,
            "expReward": 2200
      },
      {
            "key": "dm_phu_tien_gioi_van_ly_don",
            "type": "deliver_consumable",
            "regionKey": "nam_hai",
            "title": "Cung Ứng Tiên Giới Vạn Lý Độn Phù",
            "desc": "Trận tuyến miền đảo xa long mạch ẩn tàng cần gia cố cấm chế, Thiên Cơ Các ủy thác tìm hoặc họa 1 đạo Tiên Giới Vạn Lý Độn Phù.",
            "itemId": "item.nam_viet_phu_tien_gioi_van_ly_don",
            "itemName": "Tiên Giới Vạn Lý Độn Phù",
            "qty": 1,
            "hintSlotId": "slot.0061",
            "hintPlaceName": "Đảo Côn Lôn",
            "minRealm": 8,
            "ltReward": 12800,
            "expReward": 3450
      },
      {
            "key": "slay_kim_giap_tuong_ngoc_linh",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Kim Giáp Tướng Ngọc Linh",
            "desc": "Ác yêu Kim Giáp Tướng Ngọc Linh chiếm cứ linh mạch Rừng Cát Tiên Bắc, hãy xuất thủ hàng phục nó theo mật lệnh Thiên Cơ Các.",
            "targetSlotId": "slot.1620",
            "targetPlaceName": "Rừng Cát Tiên Bắc",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_kim_giap_tuong_ngoc_linh",
            "enemyName": "Kim Giáp Tướng Ngọc Linh",
            "required": 1,
            "minRealm": 5,
            "ltReward": 4200,
            "expReward": 1100
      },
      {
            "key": "slay_huyet_sat_thong_linh_hoan_thuan",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Trảm Huyết Sát Thống Lĩnh Hoan Thuận",
            "desc": "Khí tức hung sát bốc lên từ Động Cửa Tùng Nguyệt; hãy tới đó trảm trừ Huyết Sát Thống Lĩnh Hoan Thuận, trả lại thanh bình cho vùng Thuận Hóa cổ thành.",
            "targetSlotId": "slot.2890",
            "targetPlaceName": "Động Cửa Tùng Nguyệt",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_huyet_sat_thong_linh_hoan_thuan",
            "enemyName": "Huyết Sát Thống Lĩnh Hoan Thuận",
            "required": 1,
            "minRealm": 5,
            "ltReward": 4350,
            "expReward": 1150
      },
      {
            "key": "slay_bac_hai_giao_bach_long_vi",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Bắc Hải Giao Bạch Long Vĩ",
            "desc": "Ác yêu Bắc Hải Giao Bạch Long Vĩ chiếm cứ linh mạch Hải Vực Nghệ Tĩnh, hãy xuất thủ hàng phục nó theo mật lệnh Thiên Cơ Các.",
            "targetSlotId": "slot.1481",
            "targetPlaceName": "Hải Vực Nghệ Tĩnh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_bac_hai_giao_bach_long_vi",
            "enemyName": "Bắc Hải Giao Bạch Long Vĩ",
            "required": 1,
            "minRealm": 5,
            "ltReward": 4500,
            "expReward": 1200
      },
      {
            "key": "slay_chu_yang_thach_vuong",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Chư Yang Thạch Vương",
            "desc": "Đạo hữu tuần sơn ở rừng thiêng Ngọc Linh sương phủ bị tập kích; hãy thẳng tiến U Hùng Thạch Quật hạ gục Chư Yang Thạch Vương lập công.",
            "targetSlotId": "slot.2647",
            "targetPlaceName": "U Hùng Thạch Quật",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_chu_yang_thach_vuong",
            "enemyName": "Chư Yang Thạch Vương",
            "required": 1,
            "minRealm": 6,
            "ltReward": 6400,
            "expReward": 1700
      },
      {
            "key": "slay_hoang_sa_thuy_de",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Hoàng Sa Thủy Đế",
            "desc": "Khí tức hung sát bốc lên từ Rạn San Hô Lý Sơn; hãy tới đó trảm trừ Hoàng Sa Thủy Đế, trả lại thanh bình cho miền đảo xa long mạch ẩn tàng.",
            "targetSlotId": "slot.1486",
            "targetPlaceName": "Rạn San Hô Lý Sơn",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_hoang_sa_thuy_de",
            "enemyName": "Hoàng Sa Thủy Đế",
            "required": 1,
            "minRealm": 6,
            "ltReward": 6600,
            "expReward": 1750
      },
      {
            "key": "slay_u_minh_co_vuong",
            "type": "slay_beast",
            "regionKey": "gia_dinh",
            "title": "Trảm U Minh Cổ Vương",
            "desc": "Khí tức hung sát bốc lên từ Rừng Đa Nhim; hãy tới đó trảm trừ U Minh Cổ Vương, trả lại thanh bình cho vùng rừng tràm U Minh bạt ngàn.",
            "targetSlotId": "slot.1619",
            "targetPlaceName": "Rừng Đa Nhim",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_u_minh_co_vuong",
            "enemyName": "U Minh Cổ Vương",
            "required": 1,
            "minRealm": 6,
            "ltReward": 6500,
            "expReward": 1720
      },
      {
            "key": "slay_hong_hoang_hoa_phuong",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Hồng Hoang Hỏa Phượng",
            "desc": "Ác yêu Hồng Hoang Hỏa Phượng chiếm cứ linh mạch Tàn Bằng Tuyết Uyên, hãy xuất thủ hàng phục nó theo mật lệnh Thiên Cơ Các.",
            "targetSlotId": "slot.2128",
            "targetPlaceName": "Tàn Bằng Tuyết Uyên",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_hong_hoang_hoa_phuong",
            "enemyName": "Hồng Hoang Hỏa Phượng",
            "required": 1,
            "minRealm": 7,
            "ltReward": 9500,
            "expReward": 2600
      },
      {
            "key": "slay_bac_cuong_ma_ton",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Bắc Cương Ma Tôn",
            "desc": "Bản đồ Thiên Cơ báo động Bắc Cương Ma Tôn đang tụ yêu tại Tàn Bằng Tuyết Uyên; mau tiến đến tiêu diệt trừ hậu họa.",
            "targetSlotId": "slot.2128",
            "targetPlaceName": "Tàn Bằng Tuyết Uyên",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_bac_cuong_ma_ton",
            "enemyName": "Bắc Cương Ma Tôn",
            "required": 1,
            "minRealm": 7,
            "ltReward": 9800,
            "expReward": 2700
      },
      {
            "key": "slay_truong_sa_thai_co_long_vuong",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Trường Sa Thái Cổ Long Vương",
            "desc": "Lệnh truy sát cấp cao từ miền đảo xa long mạch ẩn tàng: tìm đến Trường Sa và tiêu diệt hoàn toàn Trường Sa Thái Cổ Long Vương.",
            "targetSlotId": "slot.0064",
            "targetPlaceName": "Trường Sa",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_truong_sa_thai_co_long_vuong",
            "enemyName": "Trường Sa Thái Cổ Long Vương",
            "required": 1,
            "minRealm": 8,
            "ltReward": 15000,
            "expReward": 4200
      },
      {
            "key": "elite_tcl_500_long_mach",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Tinh Anh · Hộ Vệ Long Mạch Đỉnh Thiên",
            "desc": "Nghênh chiến Hộ Vệ Long Mạch Đỉnh Thiên tại Thương Cảng Hoài Phố.",
            "targetSlotId": "slot.2890",
            "targetPlaceName": "Động Cửa Tùng Nguyệt",
            "encounterId": "ev.nam_viet_enc_tcl_500_long_mach",
            "enemyId": "enemy.nam_viet_huyet_sat_thong_linh_hoan_thuan",
            "enemyName": "Hộ Vệ Long Mạch Đỉnh Thiên",
            "required": 1,
            "minRealm": 5,
            "ltReward": 5200,
            "expReward": 1400
      },
      {
            "key": "elite_tcl_3000_ma_ton",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Tinh Anh · Ma Tôn Phá Trận",
            "desc": "Phá giải uy hiếp của Ma Tôn Phá Trận tại Bí Cảnh Đỉnh Fansipan.",
            "targetSlotId": "slot.2128",
            "targetPlaceName": "Tàn Bằng Tuyết Uyên",
            "encounterId": "ev.nam_viet_enc_tcl_3000_ma_ton",
            "enemyId": "enemy.nam_viet_bac_cuong_ma_ton",
            "enemyName": "Ma Tôn Phá Trận",
            "required": 1,
            "minRealm": 7,
            "ltReward": 8600,
            "expReward": 2300
      },
      {
            "key": "elite_tcl_6000_van_dao",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Tinh Anh · Vạn Đạo Tranh Phong",
            "desc": "Thí luyện trước Vạn Đạo Tranh Phong tại Chư Yang Sin.",
            "targetSlotId": "slot.2647",
            "targetPlaceName": "U Hùng Thạch Quật",
            "encounterId": "ev.nam_viet_enc_tcl_6000_van_dao",
            "enemyId": "enemy.nam_viet_chu_yang_thach_vuong",
            "enemyName": "Thủ Hộ Giả Vạn Đạo",
            "required": 1,
            "minRealm": 6,
            "ltReward": 11500,
            "expReward": 3100
      },
      {
            "key": "elite_hoang_sa_8000",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Tinh Anh Tuyệt Đỉnh · Hoàng Sa Long Vương",
            "desc": "Thách đấu Thái Cổ Long Vương tại Hoàng Sa Phú Lâm.",
            "targetSlotId": "slot.0064",
            "targetPlaceName": "Trường Sa",
            "encounterId": "ev.nam_viet_enc_tinh_anh_hoang_sa_8000",
            "enemyId": "enemy.nam_viet_truong_sa_thai_co_long_vuong",
            "enemyName": "Thái Cổ Long Vương",
            "required": 1,
            "minRealm": 8,
            "ltReward": 18000,
            "expReward": 4800
      },
      {
            "key": "scout_dm_hoa_lu",
            "type": "scout_landmark",
            "regionKey": "dai_viet",
            "title": "Thăm Dò Bí Cảnh Hoa Lư Cổ Mộ",
            "desc": "Tới Cố Đô Hoa Lư thám sát khí tức Bí Cảnh Hoa Lư Cổ Mộ.",
            "targetSlotId": "slot.0022",
            "targetPlaceName": "Cố Đô Hoa Lư",
            "biCanhId": "bc.khuon.nam_viet_hoa_lu_co_mo",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1800,
            "expReward": 520
      },
      {
            "key": "scout_dm_rung_sac",
            "type": "scout_landmark",
            "regionKey": "gia_dinh",
            "title": "Thăm Dò Bí Cảnh Rừng Sác U Minh",
            "desc": "Tiến vào Rừng Sác Bí Cảnh điều tra chướng khí cổ trận.",
            "targetSlotId": "slot.0050",
            "targetPlaceName": "Mê Cung Rừng Sác",
            "biCanhId": "bc.khuon.nam_viet_rung_sac_u_minh",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2800,
            "expReward": 780
      },
      {
            "key": "scout_dm_lang_biang",
            "type": "scout_landmark",
            "regionKey": "tay_nguyen",
            "title": "Thăm Dò Bí Cảnh Lang Biang Tuyết Lĩnh",
            "desc": "Đăng đỉnh Lang Biang Tuyết Các khảo sát tuyết mạch thượng cổ.",
            "targetSlotId": "slot.0292",
            "targetPlaceName": "Lang Biang Tuyết Các",
            "biCanhId": "bc.khuon.nam_viet_lang_biang_tuyet_linh",
            "required": 1,
            "minRealm": 6,
            "ltReward": 5800,
            "expReward": 1550
      },
      {
            "key": "scout_dm_hoang_sa",
            "type": "scout_landmark",
            "regionKey": "nam_hai",
            "title": "Thăm Dò Bí Cảnh Hoàng Sa Cổ Trận",
            "desc": "Vượt biển tới Hoàng Sa Bí Cảnh thám sát cổ trận vạn lý.",
            "targetSlotId": "slot.0051",
            "targetPlaceName": "Bí Cảnh Hoàng Sa",
            "biCanhId": "bc.khuon.nam_viet_hoang_sa_co_tran",
            "required": 1,
            "minRealm": 7,
            "ltReward": 9200,
            "expReward": 2450
      }
],
    questPool: [
      {
            "key": "spec_dai_viet",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Trà Lá Vối Bến Đò",
            "desc": "Sản vật Trà Lá Vối Bến Đò nức tiếng dải sơn hà Bắc Quốc; hãy tìm 2 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.nam_viet_ds_tra_la_voi_ben_do",
            "itemName": "Trà Lá Vối Bến Đò",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 450,
            "expReward": 120
      },
      {
            "key": "spec_hoan_thuan",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Trầm Hương Thiên Ấn",
            "desc": "Khách lữ hành qua vùng Thuận Hóa cổ thành đều tìm mua Trầm Hương Thiên Ấn; hãy gom 2 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_tram_huong_thien_an",
            "itemName": "Trầm Hương Thiên Ấn",
            "qty": 2,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 2,
            "ltReward": 850,
            "expReward": 240
      },
      {
            "key": "spec_tay_nguyen",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Sâm Ngọc Linh Ngàn Năm",
            "desc": "Tìm Sâm Ngọc Linh Ngàn Năm ẩn sâu trong đại ngàn Tây Nguyên.",
            "itemId": "item.nam_viet_ds_sam_ngoc_linh_ngan_nam",
            "itemName": "Sâm Ngọc Linh Ngàn Năm",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 3,
            "ltReward": 1800,
            "expReward": 480
      },
      {
            "key": "spec_gia_dinh",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Mật Ong Rừng Tràm",
            "desc": "Ghé các chợ phiên hoặc địa danh đất Gia Định trù phú phương Nam tìm 2 phần Mật Ong Rừng Tràm giao về Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_mat_ong_rung_tram",
            "itemName": "Mật Ong Rừng Tràm",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 0,
            "ltReward": 500,
            "expReward": 140
      },
      {
            "key": "spec_nam_hai",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Hải Sâm Đảo Côn Lôn",
            "desc": "Sản vật Hải Sâm Đảo Côn Lôn nức tiếng miền đảo xa long mạch ẩn tàng; hãy tìm 2 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.nam_viet_ds_hai_sam_con_lon",
            "itemName": "Hải Sâm Đảo Côn Lôn",
            "qty": 2,
            "hintSlotId": "slot.0061",
            "hintPlaceName": "Đảo Côn Lôn",
            "minRealm": 6,
            "ltReward": 1200,
            "expReward": 340
      },
      {
            "key": "slay_tn_cg0",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Yêu Đại Ngàn (Sơ)",
            "desc": "Yêu vật Chó Rừng Đại Ngàn thường xuyên quấy nhiễu người qua lại quanh Đại Ngàn Sê San Thủy; hãy ra tay dọn sạch.",
            "targetSlotId": "slot.2196",
            "targetPlaceName": "Đại Ngàn Sê San Thủy",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_cho_rung_tay_nguyen",
            "enemyName": "Chó Rừng Đại Ngàn",
            "required": 1,
            "minRealm": 0,
            "ltReward": 350,
            "expReward": 100
      },
      {
            "key": "slay_ht_cg1",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Trảm Yêu Đèo Hải Vân",
            "desc": "Thanh trừ Bạch Viên Đỉnh Bạch Mã tại vùng Hoan Thuận.",
            "targetSlotId": "slot.2467",
            "targetPlaceName": "Núi Trà Khúc Tinh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_vuon_trang_bach_ma",
            "enemyName": "Bạch Viên Đỉnh Bạch Mã",
            "required": 1,
            "minRealm": 1,
            "ltReward": 550,
            "expReward": 160
      },
      {
            "key": "slay_ht_cg2",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Trảm Yêu Ngũ Hành Sơn",
            "desc": "Đánh bại Thạch Khôi Ngũ Hành Sơn tại Ngũ Hành Sơn.",
            "targetSlotId": "slot.2467",
            "targetPlaceName": "Núi Trà Khúc Tinh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_quy_nham_ngu_hanh_son",
            "enemyName": "Thạch Khôi Ngũ Hành Sơn",
            "required": 1,
            "minRealm": 2,
            "ltReward": 900,
            "expReward": 260
      },
      {
            "key": "slay_tn_cg3",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Yêu Bản Đôn",
            "desc": "Hàng phục Tượng Vương Đá Bản Đôn tại Đại Ngàn Yok Đôn.",
            "targetSlotId": "slot.2196",
            "targetPlaceName": "Đại Ngàn Sê San Thủy",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_voi_chien_don_ban",
            "enemyName": "Tượng Vương Đá Bản Đôn",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1900,
            "expReward": 520
      },
      {
            "key": "slay_tn_cg4",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Yêu Thác Yaly",
            "desc": "Săn diệt Lôi Ưng Thác Yaly tại Đại Ngàn Yok Đôn.",
            "targetSlotId": "slot.3172",
            "targetPlaceName": "Núi Măng Đen Hổ",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_loi_ung_yaly",
            "enemyName": "Lôi Ưng Thác Yaly",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2600,
            "expReward": 720
      },
      {
            "key": "slay_ht_cg4",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Trảm Yêu Trường Sơn Đông",
            "desc": "Khí tức yêu tà quanh Hà Phong Nha Vân ngày một nồng; hãy săn diệt Lôi Giao Trường Sơn Đông để giữ yên địa giới miền Hoành Sơn hiểm trở.",
            "targetSlotId": "slot.2051",
            "targetPlaceName": "Hà Phong Nha Vân",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_loi_long_truong_son",
            "enemyName": "Lôi Giao Trường Sơn Đông",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2800,
            "expReward": 760
      },
      {
            "key": "sea_cat_ba",
            "type": "sea_courier",
            "regionKey": "dai_viet",
            "routeId": "do_son_cat_ba",
            "title": "Mật Thư Cát Bà",
            "desc": "Vượt tuyến biển Đồ Sơn – Cát Bà, đưa mật thư tới Đảo Cát Bà.",
            "fromSlotId": "slot.0013",
            "targetSlotId": "slot.0059",
            "targetPlaceName": "Đảo Cát Bà",
            "required": 1,
            "minRealm": 3,
            "ltReward": 950,
            "expReward": 280
      },
      {
            "key": "sea_phu_quoc",
            "type": "sea_courier",
            "regionKey": "nam_hai",
            "routeId": "ha_tien_phu_quoc",
            "title": "Mật Thư Phú Quốc",
            "desc": "Vượt tuyến biển Hà Tiên – Phú Quốc, đưa mật thư tới Đảo Ngọc Phú Quốc.",
            "fromSlotId": "slot.0018",
            "targetSlotId": "slot.0060",
            "targetPlaceName": "Đảo Ngọc Phú Quốc",
            "required": 1,
            "minRealm": 4,
            "ltReward": 1500,
            "expReward": 420
      },
      {
            "key": "sea_hoang_sa",
            "type": "sea_courier",
            "regionKey": "nam_hai",
            "routeId": "hoai_pho_hoang_sa",
            "title": "Hải Lệnh Hoàng Sa",
            "desc": "Vượt tuyến biển Hoài Phố – Hoàng Sa, đưa mật thư tới Hoàng Sa - Vạn Lý Thạch Sàng.",
            "fromSlotId": "slot.0015",
            "targetSlotId": "slot.0063",
            "targetPlaceName": "Hoàng Sa - Vạn Lý Thạch Sàng",
            "required": 1,
            "minRealm": 6,
            "ltReward": 3600,
            "expReward": 900
      },
      {
            "key": "sea_con_lon",
            "type": "sea_courier",
            "regionKey": "nam_hai",
            "routeId": "gia_dinh_con_lon",
            "title": "Hải Lệnh Côn Lôn",
            "desc": "Vượt tuyến biển Gia Định – Côn Lôn, đưa mật thư tới Đảo Côn Lôn.",
            "fromSlotId": "slot.0003",
            "targetSlotId": "slot.0061",
            "targetPlaceName": "Đảo Côn Lôn",
            "required": 1,
            "minRealm": 6,
            "ltReward": 3800,
            "expReward": 950
      },
      {
            "key": "sea_truong_sa",
            "type": "sea_courier",
            "regionKey": "nam_hai",
            "routeId": "hoang_sa_truong_sa",
            "title": "Thiên Cơ Lệnh · Trường Sa",
            "desc": "Vượt tuyến biển Hoàng Sa – Trường Sa, đưa mật thư tới Trường Sa.",
            "fromSlotId": "slot.0063",
            "targetSlotId": "slot.0064",
            "targetPlaceName": "Trường Sa",
            "required": 1,
            "minRealm": 7,
            "ltReward": 6500,
            "expReward": 1600
      },
      {
            "key": "cons_bo_khi",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Tản Viên Bổ Khí Hoàn",
            "desc": "Mục Dã Lão Nhân dặn chuẩn bị 2 Tản Viên Bổ Khí Hoàn, dùng phòng thân cho các đệ tử mới nhập môn ở miền Nhị Hà linh mạch.",
            "itemId": "item.nam_viet_tan_vien_bo_khi_hoan",
            "itemName": "Tản Viên Bổ Khí Hoàn",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 420,
            "expReward": 120
      },
      {
            "key": "cons_lac_hong_phu",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Lạc Hồng Hộ Thân Phù",
            "desc": "Cửa ải đất Bắc Bộ cổ kính cần bổ sung 2 đạo Lạc Hồng Hộ Thân Phù; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_phu_lac_hong_ho_than",
            "itemName": "Lạc Hồng Hộ Thân Phù",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 480,
            "expReward": 130
      },
      {
            "key": "cons_tay_tuy_dan",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Huyết Liên Tẩy Tủy Đan",
            "desc": "Thu thập đủ 1 Huyết Liên Tẩy Tủy Đan để hỗ trợ thương binh nơi tiền tuyến đất trung châu linh khí giao hòa.",
            "itemId": "item.nam_viet_huyet_lien_tay_tuy_dan",
            "itemName": "Huyết Liên Tẩy Tủy Đan",
            "qty": 1,
            "hintSlotId": "slot.0002",
            "hintPlaceName": "Phú Xuân Kinh Thành",
            "minRealm": 1,
            "ltReward": 680,
            "expReward": 190
      },
      {
            "key": "cons_ti_doc_phu",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Ngũ Cổ Tị Độc Phù",
            "desc": "Họa phù hoặc tìm mua 2 lá Ngũ Cổ Tị Độc Phù giúp tuần tiễu rừng thiêng Ngọc Linh sương phủ vượt qua chướng khí.",
            "itemId": "item.nam_viet_phu_ngu_co_ti_doc",
            "itemName": "Ngũ Cổ Tị Độc Phù",
            "qty": 2,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 2,
            "ltReward": 1100,
            "expReward": 300
      },
      {
            "key": "cons_kiem_y_dan",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Hồng Lĩnh Kiếm Ý Đan",
            "desc": "Mục Dã Lão Nhân dặn chuẩn bị 1 Hồng Lĩnh Kiếm Ý Đan, dùng phòng thân cho các đệ tử mới nhập môn ở miền Hoành Sơn hiểm trở.",
            "itemId": "item.nam_viet_hong_linh_kiem_y_dan",
            "itemName": "Hồng Lĩnh Kiếm Ý Đan",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 3,
            "ltReward": 1850,
            "expReward": 490
      },
      {
            "key": "cons_tran_thuy_phu",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Bạch Đằng Trấn Thủy Phù",
            "desc": "Chuẩn bị 1 lá Bạch Đằng Trấn Thủy Phù làm vật hộ thân cho đoàn sứ giả sắp rời vùng rừng tràm U Minh bạt ngàn.",
            "itemId": "item.nam_viet_phu_bach_dang_tran_thuy",
            "itemName": "Bạch Đằng Trấn Thủy Phù",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 3,
            "ltReward": 1750,
            "expReward": 460
      },
      {
            "key": "spec_ext_banh_gai",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Bánh Gai Tứ Trụ",
            "desc": "Ghé các chợ phiên hoặc địa danh miền Nhị Hà linh mạch tìm 2 phần Bánh Gai Tứ Trụ giao về Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_banh_gai_tu_tru",
            "itemName": "Bánh Gai Tứ Trụ",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 400,
            "expReward": 110
      },
      {
            "key": "spec_ext_vai_thieu",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Vải Thiều Lục Ngạn Linh Quả",
            "desc": "Khách lữ hành qua vùng kinh kỳ Thăng Long đều tìm mua Vải Thiều Lục Ngạn Linh Quả; hãy gom 2 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_vai_thieu_luc_ngan",
            "itemName": "Vải Thiều Lục Ngạn Linh Quả",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 1,
            "ltReward": 620,
            "expReward": 170
      },
      {
            "key": "spec_ext_che_tan_cuong",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Chè Tân Cương Thái Nguyên",
            "desc": "Sản vật Chè Tân Cương Thái Nguyên nức tiếng vùng kinh kỳ Thăng Long; hãy tìm 2 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.nam_viet_ds_che_tan_cuong_thai_nguyen",
            "itemName": "Chè Tân Cương Thái Nguyên",
            "qty": 2,
            "hintSlotId": "slot.0020",
            "hintPlaceName": "Cổ Loa Thành",
            "minRealm": 2,
            "ltReward": 900,
            "expReward": 250
      },
      {
            "key": "spec_ext_thach_nhu",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Thạch Nhũ Tam Cốc",
            "desc": "Thiên Cơ Các cần 1 phần Thạch Nhũ Tam Cốc đặc sản vùng kinh kỳ Thăng Long để tiếp đón đồng đạo phương xa.",
            "itemId": "item.nam_viet_ds_thach_nhu_tam_coc",
            "itemName": "Thạch Nhũ Tam Cốc",
            "qty": 1,
            "hintSlotId": "slot.2014",
            "hintPlaceName": "Vân Đồn Thái",
            "minRealm": 3,
            "ltReward": 1500,
            "expReward": 400
      },
      {
            "key": "spec_ext_che_xanh_nghe",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Chè Xanh Đất Nghệ",
            "desc": "Ghé các chợ phiên hoặc địa danh dải đất Hoan Thuận gió cát tìm 2 phần Chè Xanh Đất Nghệ giao về Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_nuoc_che_xanh_nghe_an",
            "itemName": "Chè Xanh Đất Nghệ",
            "qty": 2,
            "hintSlotId": "slot.0025",
            "hintPlaceName": "Thành Phượng Hoàng Trung Đô",
            "minRealm": 0,
            "ltReward": 420,
            "expReward": 115
      },
      {
            "key": "spec_ext_keo_cu_do",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Kẹo Cu Đơ Mật Mía Hà Tĩnh",
            "desc": "Sản vật Kẹo Cu Đơ Mật Mía Hà Tĩnh nức tiếng vùng Thuận Hóa cổ thành; hãy tìm 2 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.nam_viet_ds_keo_cu_do_ha_tinh",
            "itemName": "Kẹo Cu Đơ Mật Mía Hà Tĩnh",
            "qty": 2,
            "hintSlotId": "slot.0025",
            "hintPlaceName": "Thành Phượng Hoàng Trung Đô",
            "minRealm": 1,
            "ltReward": 640,
            "expReward": 175
      },
      {
            "key": "spec_ext_tra_cung_dinh",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Trà Cung Đình Phú Xuân",
            "desc": "Cửa ải miền Hoành Sơn hiểm trở cần bổ sung 2 đạo Trà Cung Đình Phú Xuân; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_tra_cung_dinh_phu_xuan",
            "itemName": "Trà Cung Đình Phú Xuân",
            "qty": 2,
            "hintSlotId": "slot.0002",
            "hintPlaceName": "Phú Xuân Kinh Thành",
            "minRealm": 2,
            "ltReward": 920,
            "expReward": 260
      },
      {
            "key": "spec_ext_da_non_nuoc",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Đá Non Nước Ngũ Hành Sơn",
            "desc": "Sản vật Đá Non Nước Ngũ Hành Sơn nức tiếng đất trung châu linh khí giao hòa; hãy tìm 1 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.nam_viet_ds_da_non_nuoc_ngu_hanh",
            "itemName": "Đá Non Nước Ngũ Hành Sơn",
            "qty": 1,
            "hintSlotId": "slot.0191",
            "hintPlaceName": "Phường Thị Vinh",
            "minRealm": 3,
            "ltReward": 1550,
            "expReward": 410
      },
      {
            "key": "spec_ext_mang_rung",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Măng Rừng Khộp Kon Tum",
            "desc": "Thiên Cơ Các cần 2 phần Măng Rừng Khộp Kon Tum đặc sản rừng thiêng Ngọc Linh sương phủ để tiếp đón đồng đạo phương xa.",
            "itemId": "item.nam_viet_ds_mang_rung_kon_tum",
            "itemName": "Măng Rừng Khộp Kon Tum",
            "qty": 2,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 0,
            "ltReward": 460,
            "expReward": 125
      },
      {
            "key": "spec_ext_ruou_can",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Rượu Cần Bản Đôn",
            "desc": "Thiên Cơ Các cần 2 phần Rượu Cần Bản Đôn đặc sản đại ngàn Tây Nguyên thâm u để tiếp đón đồng đạo phương xa.",
            "itemId": "item.nam_viet_ds_ruou_can_buon_don",
            "itemName": "Rượu Cần Bản Đôn",
            "qty": 2,
            "hintSlotId": "slot.0234",
            "hintPlaceName": "Thành Chà Bàn",
            "minRealm": 1,
            "ltReward": 680,
            "expReward": 185
      },
      {
            "key": "spec_ext_thach_anh",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Đá Thạch Anh Đà Lạt",
            "desc": "Khách lữ hành qua vùng cao nguyên gió đại ngàn đều tìm mua Đá Thạch Anh Đà Lạt; hãy gom 1 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_da_thach_anh_da_lat",
            "itemName": "Đá Thạch Anh Đà Lạt",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 2,
            "ltReward": 960,
            "expReward": 270
      },
      {
            "key": "spec_ext_nhua_thong",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Nhựa Thông Cổ Lang Biang",
            "desc": "Ghé các chợ phiên hoặc địa danh rừng thiêng Ngọc Linh sương phủ tìm 1 phần Nhựa Thông Cổ Lang Biang giao về Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_nhua_thong_lang_biang",
            "itemName": "Nhựa Thông Cổ Lang Biang",
            "qty": 1,
            "hintSlotId": "slot.1616",
            "hintPlaceName": "Rừng Cổ Thụ Chư Yang Sin",
            "minRealm": 4,
            "ltReward": 2400,
            "expReward": 650
      },
      {
            "key": "spec_ext_gao_nang_huong",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Gạo Nàng Hương Chợ Đào",
            "desc": "Khách lữ hành qua vùng rừng tràm U Minh bạt ngàn đều tìm mua Gạo Nàng Hương Chợ Đào; hãy gom 2 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_gao_nang_huong_cho_dao",
            "itemName": "Gạo Nàng Hương Chợ Đào",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 0,
            "ltReward": 430,
            "expReward": 120
      },
      {
            "key": "spec_ext_dua_sap",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Dừa Sáp Cầu Kè",
            "desc": "Sản vật Dừa Sáp Cầu Kè nức tiếng chốn Nam Bộ thủy mạch thông linh; hãy tìm 2 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.nam_viet_ds_dua_sap_cau_ke",
            "itemName": "Dừa Sáp Cầu Kè",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 1,
            "ltReward": 650,
            "expReward": 180
      },
      {
            "key": "spec_ext_nuoc_mam",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Nước Mắm Nhĩ Phú Quốc",
            "desc": "Cửa ải miền đảo xa long mạch ẩn tàng cần bổ sung 2 đạo Nước Mắm Nhĩ Phú Quốc; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_nuoc_mam_nhi_phu_quoc",
            "itemName": "Nước Mắm Nhĩ Phú Quốc",
            "qty": 2,
            "hintSlotId": "slot.0060",
            "hintPlaceName": "Đảo Ngọc Phú Quốc",
            "minRealm": 4,
            "ltReward": 780,
            "expReward": 210
      },
      {
            "key": "spec_ext_ngoc_trai_co_to",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Ngọc Trai Đảo Cô Tô",
            "desc": "Sản vật Ngọc Trai Đảo Cô Tô nức tiếng vùng kinh kỳ Thăng Long; hãy tìm 1 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.nam_viet_ds_ngoc_trai_co_to",
            "itemName": "Ngọc Trai Đảo Cô Tô",
            "qty": 1,
            "hintSlotId": "slot.0059",
            "hintPlaceName": "Đảo Cát Bà",
            "minRealm": 2,
            "ltReward": 1050,
            "expReward": 290
      },
      {
            "key": "spec_ext_to_sa",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Tơ Sa Hoàng Sa",
            "desc": "Khách lữ hành qua vùng hải đảo Nam Hải sóng dữ đều tìm mua Tơ Sa Hoàng Sa; hãy gom 1 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_to_sa_hoang_sa",
            "itemName": "Tơ Sa Hoàng Sa",
            "qty": 1,
            "hintSlotId": "slot.0063",
            "hintPlaceName": "Hoàng Sa - Vạn Lý Thạch Sàng",
            "minRealm": 6,
            "ltReward": 1680,
            "expReward": 450
      },
      {
            "key": "spec_ext_linh_ngoc_truong_sa",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Linh Ngọc San Hô Trường Sa",
            "desc": "Khách lữ hành qua vùng biển khơi linh triều cuồn cuộn đều tìm mua Linh Ngọc San Hô Trường Sa; hãy gom 1 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ds_linh_ngoc_truong_sa",
            "itemName": "Linh Ngọc San Hô Trường Sa",
            "qty": 1,
            "hintSlotId": "slot.0064",
            "hintPlaceName": "Trường Sa",
            "minRealm": 7,
            "ltReward": 2700,
            "expReward": 720
      },
      {
            "key": "slay_ext_chi_lang",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Sơn Tặc Ải Chi Lăng",
            "desc": "Đường hành thương qua Đỉnh Phú Thọ Nhật bị Sơn Tặc Ải Chi Lăng chặn lối, cần tu sĩ ra tay thanh trừ.",
            "targetSlotId": "slot.2792",
            "targetPlaceName": "Đỉnh Phú Thọ Nhật",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_son_tac_chi_lang",
            "enemyName": "Sơn Tặc Ải Chi Lăng",
            "required": 1,
            "minRealm": 0,
            "ltReward": 380,
            "expReward": 110
      },
      {
            "key": "slay_ext_song_da",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Thảo Khấu Sông Đà",
            "desc": "Đuổi đánh Thảo Khấu Sông Đà.",
            "targetSlotId": "slot.2995",
            "targetPlaceName": "Hồ Phú Thọ Hàn",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_thao_khau_song_da",
            "enemyName": "Thảo Khấu Sông Đà",
            "required": 1,
            "minRealm": 1,
            "ltReward": 580,
            "expReward": 165
      },
      {
            "key": "slay_ext_tam_dao",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Hắc Phong Đạo Tặc Tam Đảo",
            "desc": "Thanh trừ Hắc Phong Đạo Tặc Tam Đảo.",
            "targetSlotId": "slot.2293",
            "targetPlaceName": "Lâm Sơn Tây Hạc",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_hac_phong_dao_tac_tam_dao",
            "enemyName": "Hắc Phong Đạo Tặc Tam Đảo",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1750,
            "expReward": 480
      },
      {
            "key": "slay_ext_hoang_lien",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Bạch Hổ Hoàng Liên Sơn",
            "desc": "Hàng phục Bạch Hổ Hoàng Liên Sơn.",
            "targetSlotId": "slot.2360",
            "targetPlaceName": "Sơn Cổ Loa Tinh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_ho_bao_hoang_lien",
            "enemyName": "Bạch Hổ Hoàng Liên Sơn",
            "required": 1,
            "minRealm": 5,
            "ltReward": 3800,
            "expReward": 1000
      },
      {
            "key": "slay_ext_vam_co",
            "type": "slay_beast",
            "regionKey": "gia_dinh",
            "title": "Trảm Thủy Tặc Vàm Cỏ",
            "desc": "Khí tức yêu tà quanh Đầm Rạch Giá Bạch ngày một nồng; hãy săn diệt Thủy Tặc Vàm Cỏ để giữ yên địa giới đất Gia Định trù phú phương Nam.",
            "targetSlotId": "slot.2711",
            "targetPlaceName": "Đầm Rạch Giá Bạch",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_thuy_tac_vam_co",
            "enemyName": "Thủy Tặc Vàm Cỏ",
            "required": 1,
            "minRealm": 0,
            "ltReward": 390,
            "expReward": 115
      },
      {
            "key": "slay_ext_dong_thap",
            "type": "slay_beast",
            "regionKey": "gia_dinh",
            "title": "Trảm Địa Long Đồng Tháp",
            "desc": "Thiên Cơ Các giao nhiệm vụ rèn giũa thực chiến: đến Đầm Rạch Giá Bạch đánh bại Địa Long Đồng Tháp.",
            "targetSlotId": "slot.2711",
            "targetPlaceName": "Đầm Rạch Giá Bạch",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_dia_long_dong_thap",
            "enemyName": "Địa Long Đồng Tháp",
            "required": 1,
            "minRealm": 2,
            "ltReward": 950,
            "expReward": 270
      },
      {
            "key": "slay_ext_hoa_xa_u_minh",
            "type": "slay_beast",
            "regionKey": "gia_dinh",
            "title": "Trảm Hỏa Xà Rừng U Minh",
            "desc": "Săn diệt Hỏa Xà Rừng U Minh.",
            "targetSlotId": "slot.2871",
            "targetPlaceName": "Đại Ngàn Tây Ninh Nguyệt",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_hoa_xa_u_minh",
            "enemyName": "Hỏa Xà Rừng U Minh",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1820,
            "expReward": 500
      },
      {
            "key": "slay_ext_cho_noi",
            "type": "slay_beast",
            "regionKey": "gia_dinh",
            "title": "Trảm Ác Bá Chợ Nổi",
            "desc": "Trừng trị Ác Bá Chợ Nổi vùng sông nước.",
            "targetSlotId": "slot.2913",
            "targetPlaceName": "Khê Châu Đốc Lôi",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_ac_ba_cho_noi",
            "enemyName": "Ác Bá Chợ Nổi",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2650,
            "expReward": 730
      },
      {
            "key": "slay_ext_cat_ba",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Hải Khấu Đảo Cát Bà",
            "desc": "Đuổi đánh Hải Khấu Đảo Cát Bà.",
            "targetSlotId": "slot.0059",
            "targetPlaceName": "Đảo Cát Bà",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_hai_khau_cat_ba",
            "enemyName": "Hải Khấu Đảo Cát Bà",
            "required": 1,
            "minRealm": 1,
            "ltReward": 620,
            "expReward": 180
      },
      {
            "key": "slay_ext_tho_chu",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Thủy Quái Thổ Chu",
            "desc": "Đường hành thương qua Hải Vực Vịnh Bắc Bộ bị Thủy Quái Hải Vực Thổ Chu chặn lối, cần tu sĩ ra tay thanh trừ.",
            "targetSlotId": "slot.1479",
            "targetPlaceName": "Hải Vực Vịnh Bắc Bộ",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_thuy_quai_tho_chu",
            "enemyName": "Thủy Quái Hải Vực Thổ Chu",
            "required": 1,
            "minRealm": 2,
            "ltReward": 1050,
            "expReward": 290
      },
      {
            "key": "slay_ext_hoang_sa",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Giao Nhân Hoàng Sa",
            "desc": "Chiến thắng Giao Nhân Vệ Sĩ Hoàng Sa.",
            "targetSlotId": "slot.0063",
            "targetPlaceName": "Hoàng Sa - Vạn Lý Thạch Sàng",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_giao_nhan_hoang_sa",
            "enemyName": "Giao Nhân Vệ Sĩ Hoàng Sa",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2800,
            "expReward": 770
      },
      {
            "key": "slay_ext_con_lon",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Hải Kiếm Khách Côn Lôn",
            "desc": "Đánh bại Hải Kiếm Khách Côn Lôn.",
            "targetSlotId": "slot.0061",
            "targetPlaceName": "Đảo Côn Lôn",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_hai_kiem_khach_con_lon",
            "enemyName": "Hải Kiếm Khách Côn Lôn",
            "required": 1,
            "minRealm": 5,
            "ltReward": 4100,
            "expReward": 1080
      },
      {
            "key": "slay_ext_lang_biang",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Thông Tinh Lang Biang",
            "desc": "Thanh trừ Thông Tinh Lang Biang.",
            "targetSlotId": "slot.2196",
            "targetPlaceName": "Đại Ngàn Sê San Thủy",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_tinh_yeu_thong_lang_biang",
            "enemyName": "Thông Tinh Lang Biang",
            "required": 1,
            "minRealm": 1,
            "ltReward": 600,
            "expReward": 175
      },
      {
            "key": "slay_ext_ea_sup",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Thổ Khôi Cổ Mộ Ea Súp",
            "desc": "Phá hủy Thổ Khôi Cổ Mộ Ea Súp.",
            "targetSlotId": "slot.3172",
            "targetPlaceName": "Núi Măng Đen Hổ",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_tho_khoi_ea_sup",
            "enemyName": "Thổ Khôi Cổ Mộ Ea Súp",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1880,
            "expReward": 510
      },
      {
            "key": "slay_ext_chu_dang_ya",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Huyết Ưng Chư Đăng Ya",
            "desc": "Săn diệt Huyết Ưng Chư Đăng Ya.",
            "targetSlotId": "slot.2636",
            "targetPlaceName": "Thanh Khâu Hồ Huyệt",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_cao",
            "enemyId": "enemy.nam_viet_huyet_ung_chu_dang_ya",
            "enemyName": "Huyết Ưng Chư Đăng Ya",
            "required": 1,
            "minRealm": 5,
            "ltReward": 4000,
            "expReward": 1050
      },
      {
            "key": "slay_ext_deo_ngang",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Trảm Lưu Khấu Đèo Ngang",
            "desc": "Dẹp tan Lưu Khấu Đèo Ngang.",
            "targetSlotId": "slot.2396",
            "targetPlaceName": "Hang Đèo Ngang Thanh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_luu_khau_deo_ngang",
            "enemyName": "Lưu Khấu Đèo Ngang",
            "required": 1,
            "minRealm": 0,
            "ltReward": 380,
            "expReward": 110
      },
      {
            "key": "slay_ext_tra_kieu",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Trảm Cổ Linh Thành Trà Kiệu",
            "desc": "Thu phục Cổ Linh Thành Trà Kiệu.",
            "targetSlotId": "slot.2467",
            "targetPlaceName": "Núi Trà Khúc Tinh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_co_linh_tra_kieu",
            "enemyName": "Cổ Linh Thành Trà Kiệu",
            "required": 1,
            "minRealm": 2,
            "ltReward": 940,
            "expReward": 265
      },
      {
            "key": "slay_ext_my_son",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Trảm Thạch Sư Hộ Bảo Mỹ Sơn",
            "desc": "Vượt qua Thạch Sư Hộ Bảo Mỹ Sơn.",
            "targetSlotId": "slot.3179",
            "targetPlaceName": "Lĩnh Hải Vân Cổ",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_ho_bao_my_son",
            "enemyName": "Thạch Sư Hộ Bảo Mỹ Sơn",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2750,
            "expReward": 750
      },
      {
            "key": "cons_ext_ho_tam",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Hộ Tâm Tiểu Hoàn",
            "desc": "Luyện chế hoặc tìm kiếm 2 viên Hộ Tâm Tiểu Hoàn tại dải sơn hà Bắc Quốc để tiếp tế cho tu sĩ tuần tra.",
            "itemId": "item.nam_viet_ho_tam_tieu_hoan",
            "itemName": "Hộ Tâm Tiểu Hoàn",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 440,
            "expReward": 125
      },
      {
            "key": "cons_ext_bo_huyet",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Bổ Huyết Linh Cao",
            "desc": "Thu thập đủ 2 Bổ Huyết Linh Cao để hỗ trợ thương binh nơi tiền tuyến miền Hoành Sơn hiểm trở.",
            "itemId": "item.nam_viet_bo_huyet_linh_cao",
            "itemName": "Bổ Huyết Linh Cao",
            "qty": 2,
            "hintSlotId": "slot.0002",
            "hintPlaceName": "Phú Xuân Kinh Thành",
            "minRealm": 1,
            "ltReward": 700,
            "expReward": 195
      },
      {
            "key": "cons_ext_dinh_than",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Định Thần An Phách Đan",
            "desc": "Đan phường đại ngàn Tây Nguyên thâm u đang thiếu 1 Định Thần An Phách Đan; hãy mang về giao cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_dinh_than_an_phach_dan",
            "itemName": "Định Thần An Phách Đan",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 2,
            "ltReward": 1050,
            "expReward": 290
      },
      {
            "key": "cons_ext_ty_chuong",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Tị Chướng Giải Độc Hoàn",
            "desc": "Đan phường chốn sơn lâm cổ mộc Tây Nguyên đang thiếu 1 Tị Chướng Giải Độc Hoàn; hãy mang về giao cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_ty_chuong_giai_doc_hoan",
            "itemName": "Tị Chướng Giải Độc Hoàn",
            "qty": 1,
            "hintSlotId": "slot.0234",
            "hintPlaceName": "Thành Chà Bàn",
            "minRealm": 3,
            "ltReward": 1750,
            "expReward": 470
      },
      {
            "key": "cons_ext_tu_nguyen",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Tụ Nguyên Hóa Thần Đan",
            "desc": "Đan phường dải sơn hà Bắc Quốc đang thiếu 1 Tụ Nguyên Hóa Thần Đan; hãy mang về giao cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_tu_nguyen_hoa_than_dan",
            "itemName": "Tụ Nguyên Hóa Thần Đan",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 5,
            "ltReward": 3900,
            "expReward": 1020
      },
      {
            "key": "cons_ext_tinh_than_phu",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Tỉnh Thần Sơ Nhập Phù",
            "desc": "Họa phù hoặc tìm mua 2 lá Tỉnh Thần Sơ Nhập Phù giúp tuần tiễu vùng kinh kỳ Thăng Long vượt qua chướng khí.",
            "itemId": "item.nam_viet_phu_tinh_than_so_nhap",
            "itemName": "Tỉnh Thần Sơ Nhập Phù",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 430,
            "expReward": 120
      },
      {
            "key": "cons_ext_tranh_hiem_phu",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Tứ Phương Tránh Hiểm Phù",
            "desc": "Họa phù hoặc tìm mua 2 lá Tứ Phương Tránh Hiểm Phù giúp tuần tiễu đất Gia Định trù phú phương Nam vượt qua chướng khí.",
            "itemId": "item.nam_viet_phu_tu_phuong_tranh_hiem",
            "itemName": "Tứ Phương Tránh Hiểm Phù",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 1,
            "ltReward": 690,
            "expReward": 190
      },
      {
            "key": "cons_ext_pha_song_phu",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Cửu Long Phá Sóng Phù",
            "desc": "Cửa ải chốn Nam Bộ thủy mạch thông linh cần bổ sung 1 đạo Cửu Long Phá Sóng Phù; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_phu_cuu_long_pha_song",
            "itemName": "Cửu Long Phá Sóng Phù",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 2,
            "ltReward": 1020,
            "expReward": 280
      },
      {
            "key": "cons_ext_hai_van_phu",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Hải Vân Phong Ấn Phù",
            "desc": "Chuẩn bị 1 lá Hải Vân Phong Ấn Phù làm vật hộ thân cho đoàn sứ giả sắp rời đất trung châu linh khí giao hòa.",
            "itemId": "item.nam_viet_phu_hai_van_phong_an",
            "itemName": "Hải Vân Phong Ấn Phù",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 3,
            "ltReward": 1720,
            "expReward": 460
      },
      {
            "key": "cons_ext_tran_hai_phu",
            "type": "deliver_consumable",
            "regionKey": "nam_hai",
            "title": "Cung Ứng Trấn Hải Bảo Hộ Phù",
            "desc": "Cửa ải vùng hải đảo Nam Hải sóng dữ cần bổ sung 1 đạo Trấn Hải Bảo Hộ Phù; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.nam_viet_phu_tran_hai_bao_ho",
            "itemName": "Trấn Hải Bảo Hộ Phù",
            "qty": 1,
            "hintSlotId": "slot.0063",
            "hintPlaceName": "Hoàng Sa - Vạn Lý Thạch Sàng",
            "minRealm": 6,
            "ltReward": 3850,
            "expReward": 1000
      },
      {
            "key": "scout_co_loa",
            "type": "scout_landmark",
            "regionKey": "dai_viet",
            "title": "Thăm Dò Cổ Loa Thành",
            "desc": "Đích thân tới Cổ Loa Thành quan sát dị động địa mạch.",
            "targetSlotId": "slot.0020",
            "targetPlaceName": "Cổ Loa Thành",
            "required": 1,
            "minRealm": 0,
            "ltReward": 380,
            "expReward": 110
      },
      {
            "key": "scout_my_son",
            "type": "scout_landmark",
            "regionKey": "hoan_thuan",
            "title": "Thăm Dò Thánh Địa Mỹ Sơn",
            "desc": "Tới Thánh Địa Mỹ Sơn khảo sát cổ trận di lưu.",
            "targetSlotId": "slot.0048",
            "targetPlaceName": "Thánh Địa Mỹ Sơn",
            "required": 1,
            "minRealm": 2,
            "ltReward": 950,
            "expReward": 270
      },
      {
            "key": "scout_ganh_da_dia",
            "type": "scout_landmark",
            "regionKey": "tay_nguyen",
            "title": "Thăm Dò Bí Cảnh Gành Đá Đĩa",
            "desc": "Đặt chân tới Bí Cảnh Gành Đá Đĩa đo lường linh khí.",
            "targetSlotId": "slot.0352",
            "targetPlaceName": "Bí Cảnh Gành Đá Đĩa",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1650,
            "expReward": 440
      },
      {
            "key": "scout_bien_ho",
            "type": "scout_landmark",
            "regionKey": "tay_nguyen",
            "title": "Thăm Dò Bí Cảnh Biển Hồ",
            "desc": "Tiến vào Bí Cảnh Biển Hồ dò xét thủy mạch Tây Nguyên.",
            "targetSlotId": "slot.0049",
            "targetPlaceName": "Bí Cảnh Biển Hồ",
            "required": 1,
            "minRealm": 5,
            "ltReward": 3200,
            "expReward": 850
      },
      {
            "key": "scout_ba_den",
            "type": "scout_landmark",
            "regionKey": "gia_dinh",
            "title": "Thăm Dò Núi Bà Đen",
            "desc": "Đăng đỉnh Núi Bà Đen quan sát khí tượng phương Nam.",
            "targetSlotId": "slot.2067",
            "targetPlaceName": "Hải Tần Hà Tiên Hàn",
            "required": 1,
            "minRealm": 5,
            "ltReward": 3300,
            "expReward": 880
      },
      {
            "key": "scout_son_doong",
            "type": "scout_landmark",
            "regionKey": "hoan_thuan",
            "title": "Thăm Dò Bí Cảnh Sơn Đoòng Địa Tâm",
            "desc": "Thám hiểm Bí Cảnh Sơn Đoòng Địa Tâm ghi chép địa đồ.",
            "targetSlotId": "slot.0348",
            "targetPlaceName": "Bí Cảnh Sơn Đoòng Địa Tâm",
            "required": 1,
            "minRealm": 6,
            "ltReward": 4800,
            "expReward": 1250
      },
      {
            "key": "escort_dai_viet",
            "type": "escort_caravan",
            "regionKey": "dai_viet",
            "title": "Hộ Tống Thương Đội Tam Cốc",
            "desc": "Tới Động Tam Cốc giải vây thương đội bị sơn tặc chặn đường.",
            "targetSlotId": "slot.2534",
            "targetPlaceName": "Hòn Cổ Loa Phượng",
            "encounterId": "ev.nam_viet_enc_ho_tong_tieu_xa",
            "enemyId": "enemy.nam_viet_hai_tac_cua_tung",
            "enemyName": "Thảo Khấu Chặn Đường",
            "required": 1,
            "minRealm": 0,
            "ltReward": 520,
            "expReward": 150
      },
      {
            "key": "escort_hoan_thuan",
            "type": "escort_caravan",
            "regionKey": "hoan_thuan",
            "title": "Giải Vây Tiêu Xa Hải Vân",
            "desc": "Tới Thành Quảng Trị hộ tống tiêu xa vượt đoạn đèo hiểm trở.",
            "targetSlotId": "slot.2467",
            "targetPlaceName": "Núi Trà Khúc Tinh",
            "encounterId": "ev.nam_viet_enc_ho_tong_tieu_xa",
            "enemyId": "enemy.nam_viet_hong_linh_kiem_no",
            "enemyName": "Phản Đồ Chặn Tiêu",
            "required": 1,
            "minRealm": 2,
            "ltReward": 1050,
            "expReward": 300
      },
      {
            "key": "escort_tay_nguyen",
            "type": "escort_caravan",
            "regionKey": "tay_nguyen",
            "title": "Hộ Tống Tiêu Xa Chà Bàn",
            "desc": "Bảo vệ thương đoàn thảo dược tại Thành Chà Bàn khỏi yêu thú.",
            "targetSlotId": "slot.2196",
            "targetPlaceName": "Đại Ngàn Sê San Thủy",
            "encounterId": "ev.nam_viet_enc_giai_vay_thuong_doi",
            "enemyId": "enemy.nam_viet_bao_gam_dai_ngan",
            "enemyName": "Báo Gấm Đại Ngàn",
            "required": 1,
            "minRealm": 2,
            "ltReward": 1250,
            "expReward": 350
      },
      {
            "key": "escort_gia_dinh",
            "type": "escort_caravan",
            "regionKey": "gia_dinh",
            "title": "Giải Vây Thương Thuyền Cửu Long",
            "desc": "Tới Thành Bạc Liêu đánh đuổi thủy phỉ cướp hàng.",
            "targetSlotId": "slot.2711",
            "targetPlaceName": "Đầm Rạch Giá Bạch",
            "encounterId": "ev.nam_viet_enc_ho_tong_tieu_xa",
            "enemyId": "enemy.nam_viet_ca_sau_pha_tam_giang",
            "enemyName": "Thủy Quái Cửu Long",
            "required": 1,
            "minRealm": 0,
            "ltReward": 680,
            "expReward": 190
      },
      {
            "key": "escort_nam_hai",
            "type": "escort_caravan",
            "regionKey": "nam_hai",
            "title": "Hộ Tống Bảo Thuyền Phú Quý",
            "desc": "Tới Phú Quý Nguyệt Di Tích hộ tống bảo thuyền qua vùng hải tặc.",
            "targetSlotId": "slot.3629",
            "targetPlaceName": "Động Phú Quý Lôi",
            "encounterId": "ev.nam_viet_enc_giai_vay_thuong_doi",
            "enemyId": "enemy.nam_viet_huyet_sat_tham_ma",
            "enemyName": "Hải Khấu Huyết Sát",
            "required": 1,
            "minRealm": 3,
            "ltReward": 2100,
            "expReward": 560
      },
      {
            "key": "base_thanh_tam_thao",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Thanh Tâm Thảo",
            "desc": "Tìm đủ 2 phần Thanh Tâm Thảo từ vùng dải sơn hà Bắc Quốc nộp về Thiên Cơ Các.",
            "itemId": "item.thanh_tam_thao",
            "itemName": "Thanh Tâm Thảo",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_son_sam",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Sơn Sâm",
            "desc": "Tìm đủ 2 phần Sơn Sâm từ vùng dải đất Hoan Thuận gió cát nộp về Thiên Cơ Các.",
            "itemId": "item.son_sam",
            "itemName": "Sơn Sâm",
            "qty": 2,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_huyet_linh_chi",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Huyết Linh Chi",
            "desc": "Y quán vùng cao nguyên gió đại ngàn đang cần 2 Huyết Linh Chi để bào chế thuốc giải độc cho dân chúng.",
            "itemId": "item.huyet_linh_chi",
            "itemName": "Huyết Linh Chi",
            "qty": 2,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 1,
            "ltReward": 368,
            "expReward": 380
      },
      {
            "key": "base_bang_phach_lien",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Băng Phách Liên",
            "desc": "Linh thảo Băng Phách Liên mọc rải rác nơi vùng rừng tràm U Minh bạt ngàn; hãy hái hoặc thu mua 2 phần mang về.",
            "itemId": "item.bang_phach_lien",
            "itemName": "Băng Phách Liên",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 2,
            "ltReward": 754,
            "expReward": 640
      },
      {
            "key": "base_u_minh_thiet",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập U Minh Thiết",
            "desc": "Lò rèn miền đảo xa long mạch ẩn tàng cần thêm 2 U Minh Thiết để đúc binh khí cho vệ đội địa phương.",
            "itemId": "item.u_minh_thiet",
            "itemName": "U Minh Thiết",
            "qty": 2,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_chu_sa",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Chu Sa",
            "desc": "Thu thập 2 phần Chu Sa quanh vùng miền Nhị Hà linh mạch giao cho Thiên Cơ Các.",
            "itemId": "item.chu_sa",
            "itemName": "Chu Sa",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_phoi_thanh_ngoc",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Thanh Ngọc Phôi",
            "desc": "Lò rèn đất trung châu linh khí giao hòa cần thêm 2 Thanh Ngọc Phôi để đúc binh khí cho vệ đội địa phương.",
            "itemId": "item.phoi_thanh_ngoc",
            "itemName": "Thanh Ngọc Phôi",
            "qty": 2,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 1,
            "ltReward": 377,
            "expReward": 380
      },
      {
            "key": "base_tu_kim",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Tử Kim",
            "desc": "Lò rèn đại ngàn Tây Nguyên thâm u cần thêm 2 Tử Kim để đúc binh khí cho vệ đội địa phương.",
            "itemId": "item.tu_kim",
            "itemName": "Tử Kim",
            "qty": 2,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 2,
            "ltReward": 925,
            "expReward": 640
      },
      {
            "key": "base_xich_lan_ly",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Xích Lân Lý",
            "desc": "Sản vật Xích Lân Lý nức tiếng miền sông nước Cửu Long; hãy tìm 2 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.xich_lan_ly",
            "itemName": "Xích Lân Lý",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_trung_giap_phien",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Trùng Giáp Phiến",
            "desc": "Thiên Cơ Các cần 2 phần Trùng Giáp Phiến đặc sản chốn Biển Đông vạn lý khói sóng để tiếp đón đồng đạo phương xa.",
            "itemId": "item.trung_giap_phien",
            "itemName": "Trùng Giáp Phiến",
            "qty": 2,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_ngoc_bi_ngu",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Ngọc Bì Ngư",
            "desc": "Thu thập 2 phần Ngọc Bì Ngư quanh vùng dải sơn hà Bắc Quốc giao cho Thiên Cơ Các.",
            "itemId": "item.ngoc_bi_ngu",
            "itemName": "Ngọc Bì Ngư",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 1,
            "ltReward": 364,
            "expReward": 380
      },
      {
            "key": "base_kim_cot_ngu",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Kim Cốt Ngư",
            "desc": "Lò rèn đất trung châu linh khí giao hòa cần thêm 2 Kim Cốt Ngư để đúc binh khí cho vệ đội địa phương.",
            "itemId": "item.kim_cot_ngu",
            "itemName": "Kim Cốt Ngư",
            "qty": 2,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 2,
            "ltReward": 754,
            "expReward": 640
      },
      {
            "key": "base_van_bao_tieu_hoan",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Vạn Bảo Tiểu Hoàn",
            "desc": "Đan phường chốn sơn lâm cổ mộc Tây Nguyên đang thiếu 2 Vạn Bảo Tiểu Hoàn; hãy mang về giao cho Thiên Cơ Các.",
            "itemId": "item.van_bao_tieu_hoan",
            "itemName": "Vạn Bảo Tiểu Hoàn",
            "qty": 2,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_thiet_huyet_tan",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Thiết Huyết Tán",
            "desc": "Luyện chế hoặc tìm kiếm 2 viên Thiết Huyết Tán tại miền sông nước Cửu Long để tiếp tế cho tu sĩ tuần tra.",
            "itemId": "item.thiet_huyet_tan",
            "itemName": "Thiết Huyết Tán",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_truc_co_dan",
            "type": "deliver_consumable",
            "regionKey": "nam_hai",
            "title": "Cung Ứng Trúc Cơ Đan",
            "desc": "Đan phường vùng hải đảo Nam Hải sóng dữ đang thiếu 2 Trúc Cơ Đan; hãy mang về giao cho Thiên Cơ Các.",
            "itemId": "item.truc_co_dan",
            "itemName": "Trúc Cơ Đan",
            "qty": 2,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 1,
            "ltReward": 485,
            "expReward": 380
      },
      {
            "key": "base_ket_kim_dan",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Kết Kim Đan",
            "desc": "Mục Dã Lão Nhân dặn chuẩn bị 2 Kết Kim Đan, dùng phòng thân cho các đệ tử mới nhập môn ở miền Nhị Hà linh mạch.",
            "itemId": "item.ket_kim_dan",
            "itemName": "Kết Kim Đan",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 2,
            "ltReward": 1240,
            "expReward": 640
      },
      {
            "key": "base_na_di_phu",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Na Di Phù",
            "desc": "Cửa ải đất trung châu linh khí giao hòa cần bổ sung 2 đạo Na Di Phù; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.na_di_phu",
            "itemName": "Na Di Phù",
            "qty": 2,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_bua_tru_ta",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Bùa trừ tà",
            "desc": "Thiên Cơ Các cần 2 phần Bùa trừ tà đặc sản vùng cao nguyên gió đại ngàn để tiếp đón đồng đạo phương xa.",
            "itemId": "item.bua_tru_ta",
            "itemName": "Bùa trừ tà",
            "qty": 2,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_thanh_phong_phu",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Thanh Phong Phù",
            "desc": "Chuẩn bị 2 lá Thanh Phong Phù làm vật hộ thân cho đoàn sứ giả sắp rời đất Gia Định trù phú phương Nam.",
            "itemId": "item.thanh_phong_phu",
            "itemName": "Thanh Phong Phù",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 1,
            "ltReward": 413,
            "expReward": 380
      },
      {
            "key": "base_tu_tieu_loi_phu",
            "type": "deliver_consumable",
            "regionKey": "nam_hai",
            "title": "Cung Ứng Tử Tiêu Lôi Phù",
            "desc": "Chuẩn bị 2 lá Tử Tiêu Lôi Phù làm vật hộ thân cho đoàn sứ giả sắp rời vùng biển khơi linh triều cuồn cuộn.",
            "itemId": "item.tu_tieu_loi_phu",
            "itemName": "Tử Tiêu Lôi Phù",
            "qty": 2,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 2,
            "ltReward": 925,
            "expReward": 640
      },
      {
            "key": "base_ngu_gia_dang_bai",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Ngũ Gia Đằng Bài",
            "desc": "Thiên Cơ Các cần 2 phần Ngũ Gia Đằng Bài đặc sản dải sơn hà Bắc Quốc để tiếp đón đồng đạo phương xa.",
            "itemId": "item.ngu_gia_dang_bai",
            "itemName": "Ngũ Gia Đằng Bài",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_vu_van_ho_phu",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Vũ Văn Hổ Phù",
            "desc": "Chuẩn bị 2 lá Vũ Văn Hổ Phù làm vật hộ thân cho đoàn sứ giả sắp rời miền Hoành Sơn hiểm trở.",
            "itemId": "item.vu_van_ho_phu",
            "itemName": "Vũ Văn Hổ Phù",
            "qty": 2,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 1,
            "ltReward": 462,
            "expReward": 380
      },
      {
            "key": "base_han_dong_bang_tam",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Hàn Động Băng Tâm",
            "desc": "Khách lữ hành qua vùng cao nguyên gió đại ngàn đều tìm mua Hàn Động Băng Tâm; hãy gom 2 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.han_dong_bang_tam",
            "itemName": "Hàn Động Băng Tâm",
            "qty": 2,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 2,
            "ltReward": 1150,
            "expReward": 640
      },
      {
            "key": "base_chuyen_luan_thuan",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Chuyển Luân Thuẫn",
            "desc": "Thiên Cơ Các cần 2 phần Chuyển Luân Thuẫn đặc sản miền sông nước Cửu Long để tiếp đón đồng đạo phương xa.",
            "itemId": "item.chuyen_luan_thuan",
            "itemName": "Chuyển Luân Thuẫn",
            "qty": 2,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 2,
            "ltReward": 1150,
            "expReward": 640
      },
      {
            "key": "base_thu_mien_quyet",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Thú Miên Quyết",
            "desc": "Thiên Cơ Các cần 2 phần Thú Miên Quyết đặc sản chốn Biển Đông vạn lý khói sóng để tiếp đón đồng đạo phương xa.",
            "itemId": "item.thu_mien_quyet",
            "itemName": "Thú Miên Quyết",
            "qty": 2,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 0,
            "ltReward": 250,
            "expReward": 120
      },
      {
            "key": "base_lenh_ho_an_duong_quyet",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Lệnh Hồ Ẩn Dương Quyết",
            "desc": "Ghé các chợ phiên hoặc địa danh miền Nhị Hà linh mạch tìm 2 phần Lệnh Hồ Ẩn Dương Quyết giao về Thiên Cơ Các.",
            "itemId": "item.lenh_ho_an_duong_quyet",
            "itemName": "Lệnh Hồ Ẩn Dương Quyết",
            "qty": 2,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 1,
            "ltReward": 476,
            "expReward": 380
      },
      {
            "key": "base_doc_co_co_hong_kiem",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Độc Cô Cô Hồng Kiếm",
            "desc": "Ghé các chợ phiên hoặc địa danh đất trung châu linh khí giao hòa tìm 2 phần Độc Cô Cô Hồng Kiếm giao về Thiên Cơ Các.",
            "itemId": "item.doc_co_co_hong_kiem",
            "itemName": "Độc Cô Cô Hồng Kiếm",
            "qty": 2,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 2,
            "ltReward": 1218,
            "expReward": 640
      },
      {
            "key": "base_tam_khao_tang_chan_quyet",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Tam Khảo Tàng Chân Quyết",
            "desc": "Thiên Cơ Các cần 2 phần Tam Khảo Tàng Chân Quyết đặc sản đại ngàn Tây Nguyên thâm u để tiếp đón đồng đạo phương xa.",
            "itemId": "item.tam_khao_tang_chan_quyet",
            "itemName": "Tam Khảo Tàng Chân Quyết",
            "qty": 2,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 2,
            "ltReward": 1128,
            "expReward": 640
      },
      {
            "key": "base_van_nien_tung_chi",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Vạn Niên Tùng Chi",
            "desc": "Y quán vùng rừng tràm U Minh bạt ngàn đang cần 1 Vạn Niên Tùng Chi để bào chế thuốc giải độc cho dân chúng.",
            "itemId": "item.van_nien_tung_chi",
            "itemName": "Vạn Niên Tùng Chi",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 3,
            "ltReward": 1500,
            "expReward": 900
      },
      {
            "key": "base_cuu_khuc_hoang_tinh",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Cửu Khúc Hoàng Tinh",
            "desc": "Sản vật Cửu Khúc Hoàng Tinh nức tiếng miền đảo xa long mạch ẩn tàng; hãy tìm 1 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.cuu_khuc_hoang_tinh",
            "itemName": "Cửu Khúc Hoàng Tinh",
            "qty": 1,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 3,
            "ltReward": 1455,
            "expReward": 900
      },
      {
            "key": "base_van_nien_ban_dao",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Vạn Niên Bàn Đào",
            "desc": "Khách lữ hành qua vùng kinh kỳ Thăng Long đều tìm mua Vạn Niên Bàn Đào; hãy gom 1 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.van_nien_ban_dao",
            "itemName": "Vạn Niên Bàn Đào",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 4,
            "ltReward": 5000,
            "expReward": 1160
      },
      {
            "key": "base_cuu_thien_bat_tu_thao",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Cửu Thiên Bất Tử Thảo",
            "desc": "Linh thảo Cửu Thiên Bất Tử Thảo mọc rải rác nơi vùng Thuận Hóa cổ thành; hãy hái hoặc thu mua 1 phần mang về.",
            "itemId": "item.cuu_thien_bat_tu_thao",
            "itemName": "Cửu Thiên Bất Tử Thảo",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 5,
            "ltReward": 13000,
            "expReward": 1420
      },
      {
            "key": "base_thien_ngoai_van_thiet",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Thiên Ngoại Vẫn Thiết",
            "desc": "Thu thập 1 phần Thiên Ngoại Vẫn Thiết quanh vùng rừng thiêng Ngọc Linh sương phủ giao cho Thiên Cơ Các.",
            "itemId": "item.thien_ngoai_van_thiet",
            "itemName": "Thiên Ngoại Vẫn Thiết",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 3,
            "ltReward": 1860,
            "expReward": 900
      },
      {
            "key": "base_han_dong_huyen_tinh",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Hàn Động Huyền Tinh",
            "desc": "Thiên Cơ Các cần 1 phần Hàn Động Huyền Tinh đặc sản miền sông nước Cửu Long để tiếp đón đồng đạo phương xa.",
            "itemId": "item.han_dong_huyen_tinh",
            "itemName": "Hàn Động Huyền Tinh",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 3,
            "ltReward": 1725,
            "expReward": 900
      },
      {
            "key": "base_canh_kim_tinh",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Canh Kim Tinh",
            "desc": "Lò rèn vùng biển khơi linh triều cuồn cuộn cần thêm 1 Canh Kim Tinh để đúc binh khí cho vệ đội địa phương.",
            "itemId": "item.canh_kim_tinh",
            "itemName": "Canh Kim Tinh",
            "qty": 1,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 4,
            "ltReward": 4100,
            "expReward": 1160
      },
      {
            "key": "base_ngu_sac_than_thach",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Ngũ Sắc Thần Thạch",
            "desc": "Thu thập 1 phần Ngũ Sắc Thần Thạch quanh vùng vùng kinh kỳ Thăng Long giao cho Thiên Cơ Các.",
            "itemId": "item.ngu_sac_than_thach",
            "itemName": "Ngũ Sắc Thần Thạch",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 5,
            "ltReward": 9850,
            "expReward": 1420
      },
      {
            "key": "base_hong_hoang_thu_tuy",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Hồng Hoang Thú Tủy",
            "desc": "Ghé các chợ phiên hoặc địa danh vùng Thuận Hóa cổ thành tìm 1 phần Hồng Hoang Thú Tủy giao về Thiên Cơ Các.",
            "itemId": "item.hong_hoang_thu_tuy",
            "itemName": "Hồng Hoang Thú Tủy",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 3,
            "ltReward": 2175,
            "expReward": 900
      },
      {
            "key": "base_cu_thu_tam_hach",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Cự Thú Tâm Hạch",
            "desc": "Khách lữ hành qua rừng thiêng Ngọc Linh sương phủ đều tìm mua Cự Thú Tâm Hạch; hãy gom 1 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.cu_thu_tam_hach",
            "itemName": "Cự Thú Tâm Hạch",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 3,
            "ltReward": 3750,
            "expReward": 900
      },
      {
            "key": "base_hoa_long_ly",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Hóa Long Lý",
            "desc": "Thiên Cơ Các cần 1 phần Hóa Long Lý đặc sản miền sông nước Cửu Long để tiếp đón đồng đạo phương xa.",
            "itemId": "item.hoa_long_ly",
            "itemName": "Hóa Long Lý",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 4,
            "ltReward": 3560,
            "expReward": 1160
      },
      {
            "key": "base_kim_o_vu",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Kim Ô Vũ",
            "desc": "Lò rèn miền đảo xa long mạch ẩn tàng cần thêm 1 Kim Ô Vũ để đúc binh khí cho vệ đội địa phương.",
            "itemId": "item.kim_o_vu",
            "itemName": "Kim Ô Vũ",
            "qty": 1,
            "hintSlotId": "slot.3396",
            "hintPlaceName": "Phố Nam Du Long",
            "minRealm": 5,
            "ltReward": 3775,
            "expReward": 1420
      },
      {
            "key": "base_duong_anh_dan",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Dưỡng Anh Đan",
            "desc": "Đan phường đất Bắc Bộ cổ kính đang thiếu 1 Dưỡng Anh Đan; hãy mang về giao cho Thiên Cơ Các.",
            "itemId": "item.duong_anh_dan",
            "itemName": "Dưỡng Anh Đan",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 3,
            "ltReward": 2850,
            "expReward": 900
      },
      {
            "key": "base_ngo_dao_tra",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Ngộ Đạo Trà",
            "desc": "Linh thảo Ngộ Đạo Trà mọc rải rác nơi đất trung châu linh khí giao hòa; hãy hái hoặc thu mua 1 phần mang về.",
            "itemId": "item.ngo_dao_tra",
            "itemName": "Ngộ Đạo Trà",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 4,
            "ltReward": 5900,
            "expReward": 1160
      },
      {
            "key": "base_bo_thien_dan",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Bổ Thiên Đan",
            "desc": "Đan phường vùng cao nguyên gió đại ngàn đang thiếu 1 Bổ Thiên Đan; hãy mang về giao cho Thiên Cơ Các.",
            "itemId": "item.bo_thien_dan",
            "itemName": "Bổ Thiên Đan",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 4,
            "ltReward": 5900,
            "expReward": 1160
      },
      {
            "key": "base_pha_hu_dan",
            "type": "deliver_consumable",
            "regionKey": "gia_dinh",
            "title": "Cung Ứng Phá Hư Đan",
            "desc": "Thu thập đủ 1 Phá Hư Đan để hỗ trợ thương binh nơi tiền tuyến đất Gia Định trù phú phương Nam.",
            "itemId": "item.pha_hu_dan",
            "itemName": "Phá Hư Đan",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 5,
            "ltReward": 4450,
            "expReward": 1420
      },
      {
            "key": "base_cuu_tieu_phong_phu",
            "type": "deliver_consumable",
            "regionKey": "nam_hai",
            "title": "Cung Ứng Cửu Tiêu Phong Phù",
            "desc": "Cửa ải miền đảo xa long mạch ẩn tàng cần bổ sung 1 đạo Cửu Tiêu Phong Phù; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.cuu_tieu_phong_phu",
            "itemName": "Cửu Tiêu Phong Phù",
            "qty": 1,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 3,
            "ltReward": 2130,
            "expReward": 900
      },
      {
            "key": "base_thien_loi_phu",
            "type": "deliver_consumable",
            "regionKey": "dai_viet",
            "title": "Cung Ứng Thiên Lôi Phù",
            "desc": "Cửa ải đất Bắc Bộ cổ kính cần bổ sung 1 đạo Thiên Lôi Phù; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.thien_loi_phu",
            "itemName": "Thiên Lôi Phù",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 3,
            "ltReward": 1950,
            "expReward": 900
      },
      {
            "key": "base_tam_muoi_hoa_phu",
            "type": "deliver_consumable",
            "regionKey": "hoan_thuan",
            "title": "Cung Ứng Tam Muội Hỏa Phù",
            "desc": "Cửa ải miền Hoành Sơn hiểm trở cần bổ sung 1 đạo Tam Muội Hỏa Phù; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.tam_muoi_hoa_phu",
            "itemName": "Tam Muội Hỏa Phù",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 4,
            "ltReward": 3380,
            "expReward": 1160
      },
      {
            "key": "base_tram_than_phu",
            "type": "deliver_consumable",
            "regionKey": "tay_nguyen",
            "title": "Cung Ứng Trảm Thần Phù",
            "desc": "Cửa ải vùng cao nguyên gió đại ngàn cần bổ sung 1 đạo Trảm Thần Phù; hãy giao nộp sớm cho Thiên Cơ Các.",
            "itemId": "item.tram_than_phu",
            "itemName": "Trảm Thần Phù",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 5,
            "ltReward": 5800,
            "expReward": 1420
      },
      {
            "key": "base_huyet_tri_ky",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Huyết Trì Kỳ",
            "desc": "Ghé các chợ phiên hoặc địa danh miền sông nước Cửu Long tìm 1 phần Huyết Trì Kỳ giao về Thiên Cơ Các.",
            "itemId": "item.huyet_tri_ky",
            "itemName": "Huyết Trì Kỳ",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 3,
            "ltReward": 2490,
            "expReward": 900
      },
      {
            "key": "base_duoc_vuong_moc_tam",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Dược Vương Mộc Tâm",
            "desc": "Khách lữ hành qua chốn Biển Đông vạn lý khói sóng đều tìm mua Dược Vương Mộc Tâm; hãy gom 1 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.duoc_vuong_moc_tam",
            "itemName": "Dược Vương Mộc Tâm",
            "qty": 1,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 3,
            "ltReward": 2580,
            "expReward": 900
      },
      {
            "key": "base_thien_co_tam_hach",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Thiên Cơ Tâm Hạch",
            "desc": "Thiên Cơ Các cần 1 phần Thiên Cơ Tâm Hạch đặc sản dải sơn hà Bắc Quốc để tiếp đón đồng đạo phương xa.",
            "itemId": "item.thien_co_tam_hach",
            "itemName": "Thiên Cơ Tâm Hạch",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 4,
            "ltReward": 5090,
            "expReward": 1160
      },
      {
            "key": "base_than_lau_chau",
            "type": "collect_specialty",
            "regionKey": "hoan_thuan",
            "title": "Thu Thập Thận Lâu Châu",
            "desc": "Khách lữ hành qua đất trung châu linh khí giao hòa đều tìm mua Thận Lâu Châu; hãy gom 1 phần nộp cho Thiên Cơ Các.",
            "itemId": "item.than_lau_chau",
            "itemName": "Thận Lâu Châu",
            "qty": 1,
            "hintSlotId": "slot.0015",
            "hintPlaceName": "Thương Cảng Hoài Phố",
            "minRealm": 5,
            "ltReward": 13000,
            "expReward": 1420
      },
      {
            "key": "base_thien_co_toan_kinh",
            "type": "collect_specialty",
            "regionKey": "tay_nguyen",
            "title": "Thu Thập Thiên Cơ Toán Kinh",
            "desc": "Thiên Cơ Các cần 1 phần Thiên Cơ Toán Kinh đặc sản vùng cao nguyên gió đại ngàn để tiếp đón đồng đạo phương xa.",
            "itemId": "item.thien_co_toan_kinh",
            "itemName": "Thiên Cơ Toán Kinh",
            "qty": 1,
            "hintSlotId": "slot.0028",
            "hintPlaceName": "Thành Pleiku",
            "minRealm": 3,
            "ltReward": 2490,
            "expReward": 900
      },
      {
            "key": "base_ngung_phach_kinh",
            "type": "collect_specialty",
            "regionKey": "gia_dinh",
            "title": "Thu Thập Ngưng Phách Kinh",
            "desc": "Ghé các chợ phiên hoặc địa danh miền sông nước Cửu Long tìm 1 phần Ngưng Phách Kinh giao về Thiên Cơ Các.",
            "itemId": "item.ngung_phach_kinh",
            "itemName": "Ngưng Phách Kinh",
            "qty": 1,
            "hintSlotId": "slot.0003",
            "hintPlaceName": "Gia Định Thành",
            "minRealm": 3,
            "ltReward": 2490,
            "expReward": 900
      },
      {
            "key": "base_huyen_minh_chan_kinh",
            "type": "collect_specialty",
            "regionKey": "nam_hai",
            "title": "Thu Thập Huyền Minh Chân Kinh",
            "desc": "Sản vật Huyền Minh Chân Kinh nức tiếng vùng hải đảo Nam Hải sóng dữ; hãy tìm 1 phần mang về biếu Mục Dã Lão Nhân.",
            "itemId": "item.huyen_minh_chan_kinh",
            "itemName": "Huyền Minh Chân Kinh",
            "qty": 1,
            "hintSlotId": "slot.3568",
            "hintPlaceName": "Đồn Cát Bà U",
            "minRealm": 4,
            "ltReward": 5225,
            "expReward": 1160
      },
      {
            "key": "base_cuu_minh_chan_kinh",
            "type": "collect_specialty",
            "regionKey": "dai_viet",
            "title": "Thu Thập Cửu Minh Chân Kinh",
            "desc": "Thiên Cơ Các cần 1 phần Cửu Minh Chân Kinh đặc sản miền Nhị Hà linh mạch để tiếp đón đồng đạo phương xa.",
            "itemId": "item.cuu_minh_chan_kinh",
            "itemName": "Cửu Minh Chân Kinh",
            "qty": 1,
            "hintSlotId": "slot.0001",
            "hintPlaceName": "Thăng Long Thành",
            "minRealm": 5,
            "ltReward": 13450,
            "expReward": 1420
      },
      {
            "key": "slay_so_nhap_ho_ba_be",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Sơ Nhập Hồ Ba Bể",
            "desc": "Dân chúng miền Nhị Hà linh mạch báo tin Sơ Nhập Hồ Ba Bể lén lút xuất hiện gần Hồ Phú Thọ Hàn, mau tới trừ khử.",
            "targetSlotId": "slot.2995",
            "targetPlaceName": "Hồ Phú Thọ Hàn",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_so_nhap_ho_ba_be",
            "enemyName": "Sơ Nhập Hồ Ba Bể",
            "required": 1,
            "minRealm": 0,
            "ltReward": 380,
            "expReward": 110
      },
      {
            "key": "slay_linh_cau_cao_nguyen",
            "type": "slay_beast",
            "regionKey": "tay_nguyen",
            "title": "Trảm Linh Cẩu Cao Nguyên",
            "desc": "Dân chúng vùng cao nguyên gió đại ngàn báo tin Linh Cẩu Cao Nguyên lén lút xuất hiện gần Đại Ngàn Sê San Thủy, mau tới trừ khử.",
            "targetSlotId": "slot.2196",
            "targetPlaceName": "Đại Ngàn Sê San Thủy",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_linh_cau_cao_nguyen",
            "enemyName": "Linh Cẩu Cao Nguyên",
            "required": 1,
            "minRealm": 1,
            "ltReward": 560,
            "expReward": 160
      },
      {
            "key": "slay_hai_phi_phu_quy",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Hải Phỉ Phú Quý",
            "desc": "Khí tức yêu tà quanh Đảo Phú Quý ngày một nồng; hãy săn diệt Hải Phỉ Phú Quý để giữ yên địa giới miền đảo xa long mạch ẩn tàng.",
            "targetSlotId": "slot.1505",
            "targetPlaceName": "Đảo Phú Quý",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_hai_phi_phu_quy",
            "enemyName": "Hải Phỉ Phú Quý",
            "required": 1,
            "minRealm": 2,
            "ltReward": 920,
            "expReward": 270
      },
      {
            "key": "slay_o_long_bac_lieu",
            "type": "slay_beast",
            "regionKey": "gia_dinh",
            "title": "Trảm Ô Long Bạc Liêu",
            "desc": "Đường hành thương qua Khê U Minh Thương bị Ô Long Bạc Liêu chặn lối, cần tu sĩ ra tay thanh trừ.",
            "targetSlotId": "slot.2689",
            "targetPlaceName": "Khê U Minh Thương",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_so",
            "enemyId": "enemy.nam_viet_o_long_bac_lieu",
            "enemyName": "Ô Long Bạc Liêu",
            "required": 1,
            "minRealm": 2,
            "ltReward": 950,
            "expReward": 280
      },
      {
            "key": "slay_tinh_linh_tuyen_quang",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Tinh Linh Tuyên Quang",
            "desc": "Dân chúng vùng kinh kỳ Thăng Long báo tin Tinh Linh Tuyên Quang lén lút xuất hiện gần Lâm Sơn Tây Hạc, mau tới trừ khử.",
            "targetSlotId": "slot.2293",
            "targetPlaceName": "Lâm Sơn Tây Hạc",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_tinh_linh_tuyen_quang",
            "enemyName": "Tinh Linh Tuyên Quang",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1750,
            "expReward": 480
      },
      {
            "key": "slay_ta_tu_tay_ninh",
            "type": "slay_beast",
            "regionKey": "gia_dinh",
            "title": "Trảm Tà Tu Tây Ninh",
            "desc": "Yêu vật Tà Tu Tây Ninh thường xuyên quấy nhiễu người qua lại quanh Lĩnh Long Xuyên Thanh; hãy ra tay dọn sạch.",
            "targetSlotId": "slot.2016",
            "targetPlaceName": "Lĩnh Long Xuyên Thanh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_ta_tu_tay_ninh",
            "enemyName": "Tà Tu Tây Ninh",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1800,
            "expReward": 490
      },
      {
            "key": "slay_thach_tinh_hai_van",
            "type": "slay_beast",
            "regionKey": "hoan_thuan",
            "title": "Trảm Thạch Tinh Hải Vân",
            "desc": "Yêu vật Thạch Tinh Hải Vân thường xuyên quấy nhiễu người qua lại quanh Hang Đèo Ngang Thanh; hãy ra tay dọn sạch.",
            "targetSlotId": "slot.2396",
            "targetPlaceName": "Hang Đèo Ngang Thanh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_thach_tinh_hai_van",
            "enemyName": "Thạch Tinh Hải Vân",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1850,
            "expReward": 500
      },
      {
            "key": "slay_huyet_ho_cu_lao_cham",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Huyết Hổ Cù Lao Chàm",
            "desc": "Khí tức yêu tà quanh Cù Lao Chàm ngày một nồng; hãy săn diệt Huyết Hổ Cù Lao Chàm để giữ yên địa giới miền đảo xa long mạch ẩn tàng.",
            "targetSlotId": "slot.1503",
            "targetPlaceName": "Cù Lao Chàm",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_huyet_ho_cu_lao_cham",
            "enemyName": "Huyết Hổ Cù Lao Chàm",
            "required": 1,
            "minRealm": 3,
            "ltReward": 1900,
            "expReward": 520
      },
      {
            "key": "slay_phong_ung_mau_son",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Phong Ưng Mẫu Sơn",
            "desc": "Dân chúng miền Nhị Hà linh mạch báo tin Phong Ưng Mẫu Sơn lén lút xuất hiện gần Sơn Cổ Loa Tinh, mau tới trừ khử.",
            "targetSlotId": "slot.2360",
            "targetPlaceName": "Sơn Cổ Loa Tinh",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_phong_ung_mau_son",
            "enemyName": "Phong Ưng Mẫu Sơn",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2650,
            "expReward": 720
      },
      {
            "key": "slay_ma_tu_hon_khoai",
            "type": "slay_beast",
            "regionKey": "nam_hai",
            "title": "Trảm Ma Tu Hòn Khoai",
            "desc": "Khí tức yêu tà quanh Đảo Hòn Khoai ngày một nồng; hãy săn diệt Ma Tu Hòn Khoai để giữ yên địa giới vùng biển khơi linh triều cuồn cuộn.",
            "targetSlotId": "slot.1508",
            "targetPlaceName": "Đảo Hòn Khoai",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_ma_tu_hon_khoai",
            "enemyName": "Ma Tu Hòn Khoai",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2750,
            "expReward": 750
      },
      {
            "key": "slay_oan_hon_co_thanh_hoa_lu",
            "type": "slay_beast",
            "regionKey": "dai_viet",
            "title": "Trảm Oán Hồn Cổ Thành Hoa Lư",
            "desc": "Thiên Cơ Các giao nhiệm vụ rèn giũa thực chiến: đến Rừng Vũ Quang đánh bại Oán Hồn Cổ Thành Hoa Lư.",
            "targetSlotId": "slot.1564",
            "targetPlaceName": "Rừng Vũ Quang",
            "encounterId": "ev.nam_viet_enc_ho_bao_yeu_tuong_trung",
            "enemyId": "enemy.nam_viet_oan_hon_co_thanh_hoa_lu",
            "enemyName": "Oán Hồn Cổ Thành Hoa Lư",
            "required": 1,
            "minRealm": 4,
            "ltReward": 2800,
            "expReward": 760
      }
],
  },
  treasureMap: {
    // 3 cấp Tàng Bảo Đồ: Tàn Đồ Phàm Phẩm (CG0-2), Sơn Hà Tàng Bảo Đồ (CG3-5), Thượng Cổ Bí Đồ (CG6-8)
    mapTiers: {
      so:  ['item.nam_viet_tan_do_pham_pham', 'item.nam_viet_son_ha_bao_do_so', 'item.nam_viet_lac_hong_tang_bao_do'],
      trung: ['item.nam_viet_son_ha_bao_do_trung', 'item.nam_viet_son_ha_bao_do_hoan_chinh'],
      cao: ['item.nam_viet_thuong_co_bi_do', 'item.nam_viet_son_ha_bao_do_cao'],
    },
    fullMapItemId: 'item.nam_viet_son_ha_bao_do_hoan_chinh',
    validMapItemIds: [
      'item.nam_viet_thuong_co_bi_do',
      'item.nam_viet_son_ha_bao_do_cao',
      'item.nam_viet_son_ha_bao_do_hoan_chinh',
      'item.nam_viet_son_ha_bao_do_trung',
      'item.nam_viet_lac_hong_tang_bao_do',
      'item.nam_viet_son_ha_bao_do_so',
      'item.nam_viet_tan_do_pham_pham',
    ],
    fragmentItemIds: [
      'item.nam_viet_bao_do_manh_1',
      'item.nam_viet_bao_do_manh_2',
      'item.nam_viet_bao_do_manh_3',
      'item.nam_viet_bao_do_manh_4',
    ],
    regionalFragmentItemIds: [
      'item.nam_viet_tan_phien_tay_nguyen',
      'item.nam_viet_hai_do_nam_hai',
      'item.nam_viet_hong_linh_co_do',
    ],
    // 90 tọa độ slotId thật từ mod_nam_viet/map/data/slot.json phủ khắp 5 vùng (18 điểm/vùng)
    digSites: [
      { slotId: 'slot.0339', placeName: 'Bí Cảnh Đỉnh Fansipan', regionKey: 'dai_viet', loai: 'bi_canh', cap: 8.0, tier: 'cao', weight: 2 },
      { slotId: 'slot.0762', placeName: 'Núi Fansipan', regionKey: 'dai_viet', loai: 'nui', cap: 7.6, tier: 'cao', weight: 2 },
      { slotId: 'slot.0765', placeName: 'Núi Tà Xùa', regionKey: 'dai_viet', loai: 'nui', cap: 6.6, tier: 'cao', weight: 2 },
      { slotId: 'slot.2995', placeName: 'Hồ Phú Thọ Hàn', regionKey: 'dai_viet', loai: 'dam', cap: 1.3, tier: 'so', weight: 2 },
      { slotId: 'slot.2792', placeName: 'Đỉnh Phú Thọ Nhật', regionKey: 'dai_viet', loai: 'nui', cap: 1.2, tier: 'so', weight: 2 },
      { slotId: 'slot.0020', placeName: 'Cổ Loa Thành', regionKey: 'dai_viet', loai: 'thanh', cap: 1.1, tier: 'so', weight: 2 },
      { slotId: 'slot.1325', placeName: 'Hồ Cấm Sơn', regionKey: 'dai_viet', loai: 'dam', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.0447', placeName: 'Đảo Vĩnh Thực', regionKey: 'dai_viet', loai: 'dao', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.0384', placeName: 'Linh Mạch Sông Hồng', regionKey: 'dai_viet', loai: 'linh_mach', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.0857', placeName: 'Rừng Xuân Sơn', regionKey: 'dai_viet', loai: 'rung', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.0047', placeName: 'Thăng Long Long Mạch', regionKey: 'dai_viet', loai: 'bi_canh', cap: 2.5, tier: 'so', weight: 2 },
      { slotId: 'slot.0341', placeName: 'Bí Cảnh Tam Cốc Huyền Cảnh', regionKey: 'dai_viet', loai: 'bi_canh', cap: 2.4, tier: 'so', weight: 2 },
      { slotId: 'slot.2085', placeName: 'Đông Sơn Linh Linh Uyên', regionKey: 'dai_viet', loai: 'bi_canh', cap: 2.4, tier: 'so', weight: 2 },
      { slotId: 'slot.2086', placeName: 'Tản Viên Hạc Huyễn Cảnh', regionKey: 'dai_viet', loai: 'bi_canh', cap: 2.4, tier: 'so', weight: 2 },
      { slotId: 'slot.2254', placeName: 'Ba Vì Huyền Huyễn Cảnh', regionKey: 'dai_viet', loai: 'bi_canh', cap: 2.7, tier: 'so', weight: 2 },
      { slotId: 'slot.2353', placeName: 'Tràng An Kim Tiên Quật', regionKey: 'dai_viet', loai: 'bi_canh', cap: 2.4, tier: 'so', weight: 2 },
      { slotId: 'slot.2463', placeName: 'Tam Đảo Nguyệt Huyễn Cảnh', regionKey: 'dai_viet', loai: 'bi_canh', cap: 2.7, tier: 'so', weight: 2 },
      { slotId: 'slot.2550', placeName: 'Thái Nguyên Xích Huyễn Cảnh', regionKey: 'dai_viet', loai: 'bi_canh', cap: 2.2, tier: 'so', weight: 2 },
      { slotId: 'slot.0348', placeName: 'Bí Cảnh Sơn Đoòng Địa Tâm', regionKey: 'hoan_thuan', loai: 'bi_canh', cap: 7.4, tier: 'cao', weight: 2 },
      { slotId: 'slot.1355', placeName: 'Động Sơn Đoòng', regionKey: 'hoan_thuan', loai: 'dong', cap: 6.4, tier: 'cao', weight: 2 },
      { slotId: 'slot.0056', placeName: 'Linh Mạch Dray Nur', regionKey: 'hoan_thuan', loai: 'linh_mach', cap: 5.8, tier: 'cao', weight: 2 },
      { slotId: 'slot.1356', placeName: 'Vịnh Quy Nhơn', regionKey: 'hoan_thuan', loai: 'bien', cap: 2.2, tier: 'so', weight: 2 },
      { slotId: 'slot.0097', placeName: 'Ngũ Hành Sơn', regionKey: 'hoan_thuan', loai: 'nui', cap: 2.0, tier: 'so', weight: 2 },
      { slotId: 'slot.0025', placeName: 'Thành Phượng Hoàng Trung Đô', regionKey: 'hoan_thuan', loai: 'thanh', cap: 1.5, tier: 'so', weight: 2 },
      { slotId: 'slot.2351', placeName: 'Trạch Lam Thành Bích', regionKey: 'hoan_thuan', loai: 'dam', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.2396', placeName: 'Hang Đèo Ngang Thanh', regionKey: 'hoan_thuan', loai: 'dong', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.2357', placeName: 'Lâm Hương Giang Huyền', regionKey: 'hoan_thuan', loai: 'rung', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.0231', placeName: 'Thành Quảng Trị', regionKey: 'hoan_thuan', loai: 'thanh', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.1581', placeName: 'Vịnh Cửa Lò', regionKey: 'hoan_thuan', loai: 'bien', cap: 2.7, tier: 'so', weight: 2 },
      { slotId: 'slot.2038', placeName: 'Vịnh Thiên Ấn Ngọc', regionKey: 'hoan_thuan', loai: 'bien', cap: 2.8, tier: 'so', weight: 2 },
      { slotId: 'slot.2229', placeName: 'Thạch Thất Thiên Ấn Ngọc', regionKey: 'hoan_thuan', loai: 'dong', cap: 2.7, tier: 'so', weight: 2 },
      { slotId: 'slot.0006', placeName: 'Ải Hải Vân', regionKey: 'hoan_thuan', loai: 'nui', cap: 2.5, tier: 'so', weight: 2 },
      { slotId: 'slot.0096', placeName: 'Núi Hồng Lĩnh', regionKey: 'hoan_thuan', loai: 'nui', cap: 2.2, tier: 'so', weight: 2 },
      { slotId: 'slot.2240', placeName: 'Sơn Hoành Sơn Thương', regionKey: 'hoan_thuan', loai: 'nui', cap: 2.7, tier: 'so', weight: 2 },
      { slotId: 'slot.2467', placeName: 'Núi Trà Khúc Tinh', regionKey: 'hoan_thuan', loai: 'nui', cap: 2.2, tier: 'so', weight: 2 },
      { slotId: 'slot.3119', placeName: 'Núi Hương Giang Quy', regionKey: 'hoan_thuan', loai: 'nui', cap: 2.8, tier: 'so', weight: 2 },
      { slotId: 'slot.0049', placeName: 'Bí Cảnh Biển Hồ', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 6.0, tier: 'cao', weight: 2 },
      { slotId: 'slot.3183', placeName: 'Bãi Đá Sê San Vân', regionKey: 'tay_nguyen', loai: 'dao', cap: 6.1, tier: 'cao', weight: 2 },
      { slotId: 'slot.1616', placeName: 'Rừng Cổ Thụ Chư Yang Sin', regionKey: 'tay_nguyen', loai: 'rung', cap: 6.2, tier: 'cao', weight: 2 },
      { slotId: 'slot.2745', placeName: 'Cửa Biển Đại Ngàn Bạch', regionKey: 'tay_nguyen', loai: 'bien', cap: 2.4, tier: 'so', weight: 2 },
      { slotId: 'slot.0234', placeName: 'Thành Chà Bàn', regionKey: 'tay_nguyen', loai: 'thanh', cap: 2.8, tier: 'so', weight: 2 },
      { slotId: 'slot.0352', placeName: 'Bí Cảnh Gành Đá Đĩa', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 3.5, tier: 'trung', weight: 2 },
      { slotId: 'slot.0414', placeName: 'Địa Mạch Mộc Nam', regionKey: 'tay_nguyen', loai: 'linh_mach', cap: 3.5, tier: 'trung', weight: 2 },
      { slotId: 'slot.3172', placeName: 'Núi Măng Đen Hổ', regionKey: 'tay_nguyen', loai: 'nui', cap: 4.2, tier: 'trung', weight: 2 },
      { slotId: 'slot.2196', placeName: 'Đại Ngàn Sê San Thủy', regionKey: 'tay_nguyen', loai: 'rung', cap: 3.8, tier: 'trung', weight: 2 },
      { slotId: 'slot.0237', placeName: 'Địa Nguyên Lộc', regionKey: 'tay_nguyen', loai: 'thanh', cap: 4.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.0349', placeName: 'Bí Cảnh Bạch Mã Tiên Giới', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 3.7, tier: 'trung', weight: 2 },
      { slotId: 'slot.0361', placeName: 'Bí Cảnh Vườn Quốc Gia Yok Đôn', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 5.2, tier: 'trung', weight: 2 },
      { slotId: 'slot.0367', placeName: 'Bí Cảnh Núi Lửa Chư Đăng Ya', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 4.8, tier: 'trung', weight: 2 },
      { slotId: 'slot.0368', placeName: 'Bí Cảnh Hang Chư Bluk', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 5.3, tier: 'trung', weight: 2 },
      { slotId: 'slot.2144', placeName: 'Krông Pắc Thủy Linh Uyên', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 3.9, tier: 'trung', weight: 2 },
      { slotId: 'slot.2225', placeName: 'Đại Ngàn Long Huyễn Cảnh', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 5.4, tier: 'trung', weight: 2 },
      { slotId: 'slot.2263', placeName: 'Đức Trọng Linh Linh Uyên', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 5.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.2806', placeName: 'Sê San Thiên Cổ Địa', regionKey: 'tay_nguyen', loai: 'bi_canh', cap: 4.8, tier: 'trung', weight: 2 },
      { slotId: 'slot.1661', placeName: 'Cửu Long Thủy Mạch', regionKey: 'gia_dinh', loai: 'linh_mach', cap: 6.3, tier: 'cao', weight: 2 },
      { slotId: 'slot.0102', placeName: 'Núi Bà Đen', regionKey: 'gia_dinh', loai: 'nui', cap: 6.0, tier: 'cao', weight: 2 },
      { slotId: 'slot.1643', placeName: 'Rừng Cấm Thất Sơn', regionKey: 'gia_dinh', loai: 'rung', cap: 6.1, tier: 'cao', weight: 2 },
      { slotId: 'slot.2711', placeName: 'Đầm Rạch Giá Bạch', regionKey: 'gia_dinh', loai: 'dam', cap: 1.4, tier: 'so', weight: 2 },
      { slotId: 'slot.0931', placeName: 'Rừng Cần Giờ', regionKey: 'gia_dinh', loai: 'rung', cap: 1.5, tier: 'so', weight: 2 },
      { slotId: 'slot.0247', placeName: 'Thành Bạc Liêu', regionKey: 'gia_dinh', loai: 'thanh', cap: 1.2, tier: 'so', weight: 2 },
      { slotId: 'slot.1414', placeName: 'Cửa Biển Cần Giờ', regionKey: 'gia_dinh', loai: 'bien', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.0451', placeName: 'Đảo Cù Lao Dung', regionKey: 'gia_dinh', loai: 'dao', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.2016', placeName: 'Lĩnh Long Xuyên Thanh', regionKey: 'gia_dinh', loai: 'nui', cap: 3.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.0370', placeName: 'Bí Cảnh Đỉnh Bà Đen', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 2.2, tier: 'so', weight: 2 },
      { slotId: 'slot.0371', placeName: 'Bí Cảnh Thất Sơn Cổ Địa', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 2.6, tier: 'so', weight: 2 },
      { slotId: 'slot.0374', placeName: 'Bí Cảnh U Minh Thượng', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 2.4, tier: 'so', weight: 2 },
      { slotId: 'slot.0379', placeName: 'Bí Cảnh Đảo Long Sơn', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 2.6, tier: 'so', weight: 2 },
      { slotId: 'slot.2152', placeName: 'Vĩnh Long Thái Bí Cảnh', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 2.5, tier: 'so', weight: 2 },
      { slotId: 'slot.2212', placeName: 'Tây Ninh Vân Cổ Địa', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 1.9, tier: 'so', weight: 2 },
      { slotId: 'slot.2251', placeName: 'Sa Đéc Quy Cổ Địa', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 2.2, tier: 'so', weight: 2 },
      { slotId: 'slot.2276', placeName: 'Châu Đốc Linh Bí Cảnh', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 2.3, tier: 'so', weight: 2 },
      { slotId: 'slot.2366', placeName: 'Thất Sơn Linh Linh Uyên', regionKey: 'gia_dinh', loai: 'bi_canh', cap: 2.4, tier: 'so', weight: 2 },
      { slotId: 'slot.1486', placeName: 'Rạn San Hô Lý Sơn', regionKey: 'nam_hai', loai: 'bien', cap: 6.0, tier: 'cao', weight: 2 },
      { slotId: 'slot.3503', placeName: 'Nam Du Nguyệt Di Tích', regionKey: 'nam_hai', loai: 'di_tich', cap: 6.0, tier: 'cao', weight: 2 },
      { slotId: 'slot.3453', placeName: 'Động An Bang Long', regionKey: 'nam_hai', loai: 'dong', cap: 6.0, tier: 'cao', weight: 2 },
      { slotId: 'slot.1514', placeName: 'Hỏa Mạch Đáy Biển Lý Sơn', regionKey: 'nam_hai', loai: 'linh_mach', cap: 6.0, tier: 'cao', weight: 2 },
      { slotId: 'slot.3521', placeName: 'Phủ Thành Bạch Long Vĩ Tiên', regionKey: 'nam_hai', loai: 'thanh', cap: 6.0, tier: 'cao', weight: 2 },
      { slotId: 'slot.1479', placeName: 'Hải Vực Vịnh Bắc Bộ', regionKey: 'nam_hai', loai: 'bien', cap: 4.6, tier: 'trung', weight: 2 },
      { slotId: 'slot.3534', placeName: 'Phú Quý Nguyệt Di Tích', regionKey: 'nam_hai', loai: 'di_tich', cap: 3.5, tier: 'trung', weight: 2 },
      { slotId: 'slot.3629', placeName: 'Động Phú Quý Lôi', regionKey: 'nam_hai', loai: 'dong', cap: 4.2, tier: 'trung', weight: 2 },
      { slotId: 'slot.3655', placeName: 'Thổ Chu Kim Linh Tuyền', regionKey: 'nam_hai', loai: 'linh_mach', cap: 3.8, tier: 'trung', weight: 2 },
      { slotId: 'slot.3357', placeName: 'Thổ Chu Thái Linh Uyên', regionKey: 'nam_hai', loai: 'bi_canh', cap: 5.3, tier: 'trung', weight: 2 },
      { slotId: 'slot.3391', placeName: 'Nam Hải Thanh Tiên Quật', regionKey: 'nam_hai', loai: 'bi_canh', cap: 4.9, tier: 'trung', weight: 2 },
      { slotId: 'slot.3466', placeName: 'Cát Bà Long Huyễn Cảnh', regionKey: 'nam_hai', loai: 'bi_canh', cap: 5.4, tier: 'trung', weight: 2 },
      { slotId: 'slot.3592', placeName: 'Bạch Long Vĩ Thái Huyễn Cảnh', regionKey: 'nam_hai', loai: 'bi_canh', cap: 5.4, tier: 'trung', weight: 2 },
      { slotId: 'slot.1480', placeName: 'Luồng Hải Lưu Bạch Long', regionKey: 'nam_hai', loai: 'bien', cap: 5.2, tier: 'trung', weight: 2 },
      { slotId: 'slot.1481', placeName: 'Hải Vực Nghệ Tĩnh', regionKey: 'nam_hai', loai: 'bien', cap: 5.0, tier: 'trung', weight: 2 },
      { slotId: 'slot.1500', placeName: 'Hải Vực Vịnh Xiêm Đông', regionKey: 'nam_hai', loai: 'bien', cap: 5.4, tier: 'trung', weight: 2 },
      { slotId: 'slot.1501', placeName: 'Hải Vực Nam Du', regionKey: 'nam_hai', loai: 'bien', cap: 5.2, tier: 'trung', weight: 2 },
      { slotId: 'slot.3321', placeName: 'Hải Tần Cát Bà Nhật', regionKey: 'nam_hai', loai: 'bien', cap: 5.1, tier: 'trung', weight: 2 },
    ],
    // 8 nhánh kết quả khai quật (100% ID thật từ Track B)
    outcomes: {
      co_mo_tien_nhan: {
        weight: 18,
        encounterSo: 'ev.nam_viet_enc_co_mo_tien_nhan_so',
        encounterTrung: 'ev.nam_viet_enc_co_mo_tien_nhan_trung',
        encounterCao: 'ev.nam_viet_enc_co_mo_tien_nhan_cao',
        rewardItemId: 'item.nam_viet_lac_hong_tang_bao_do',
        rewardItemName: 'Lạc Hồng Tàng Bảo Đồ',
        baseLt: 40,
        ltPerCap: 150,
      },
      linh_mach_an_tang: {
        weight: 16,
        encounterSo: 'ev.nam_viet_enc_linh_mach_an_tang_so',
        encounterTrung: 'ev.nam_viet_enc_linh_mach_an_tang_trung',
        encounterCao: 'ev.nam_viet_enc_linh_mach_an_tang_cao',
        rewardItemId: 'item.nam_viet_huyen_thap_tinh_thach',
        rewardItemName: 'Huyền Tháp Tinh Thạch',
        baseExp: 2,
        expPerCap: 80,
      },
      ho_bao_yeu_tuong: {
        weight: 16,
        encounterSo: 'ev.nam_viet_enc_ho_bao_yeu_tuong_so',
        encounterTrung: 'ev.nam_viet_enc_ho_bao_yeu_tuong_trung',
        encounterCao: 'ev.nam_viet_enc_ho_bao_yeu_tuong_cao',
        rewardItemId: 'item.nam_viet_son_ha_bao_do_cao',
        rewardItemName: 'Sơn Hà Tàng Bảo Đồ (Thượng Quyển)',
        baseLt: 60,
        ltPerCap: 200,
      },
      thuong_co_truyen_thua_bia: {
        weight: 12,
        encounterSo: 'ev.nam_viet_enc_truyen_thua_bia_so',
        encounterTrung: 'ev.nam_viet_enc_truyen_thua_bia_trung',
        encounterCao: 'ev.nam_viet_enc_truyen_thua_bia_cao',
        rewardByTier: {
          so: 'item.nam_viet_tq_hong_linh_kiem_y',
          trung: 'item.nam_viet_tq_luc_thuy_vo_ngan',
          cao: 'item.nam_viet_tq_nam_hai_long_ngam',
        },
        rewardItemName: 'Tàn Quyển Truyền Thừa',
        baseExp: 2,
        expPerCap: 100,
      },
      linh_thao_di_duoc_vien: {
        weight: 12,
        encounterSo: 'ev.nam_viet_enc_di_duoc_vien_so',
        encounterTrung: 'ev.nam_viet_enc_di_duoc_vien_trung',
        encounterCao: 'ev.nam_viet_enc_di_duoc_vien_cao',
        rewardByTier: {
          so: 'item.nam_viet_ld_huyet_ngoc_linh_chi',
          trung: 'item.nam_viet_hong_linh_kiem_y_dan',
          cao: 'item.nam_viet_ld_tu_sam_ngan_nam',
        },
        baseLt: 150,
      },
      hac_thi_thuong_nhan: {
        weight: 10,
        encounterSo: 'ev.nam_viet_enc_hac_thi_bat_ngo_so',
        encounterTrung: 'ev.nam_viet_enc_hac_thi_bat_ngo_trung',
        encounterCao: 'ev.nam_viet_enc_hac_thi_bat_ngo_cao',
        rewardByTier: {
          so: 'item.nam_viet_huyen_thiet_phoi_kiem',
          trung: 'item.nam_viet_tb_xich_huyet_nghich_lan',
          cao: 'item.nam_viet_phoi_than_binh_thuong_co',
        },
        baseLt: 100,
        ltPerCap: 120,
      },
      co_tran_phong_an: {
        weight: 8,
        encounterSo: 'ev.nam_viet_enc_co_tran_phong_an_so',
        encounterTrung: 'ev.nam_viet_enc_co_tran_phong_an_trung',
        encounterCao: 'ev.nam_viet_enc_co_tran_phong_an_cao',
        rewardByTier: {
          so: 'item.nam_viet_pha_ai_lenh',
          trung: 'item.nam_viet_thien_co_bao_hap',
          cao: 'item.nam_viet_thien_co_bi_hap',
        },
        rewardItemName: 'Thiên Cơ Bảo Hạp',
        crystalQty: 3,
        baseLt: 120,
        ltPerCap: 150,
      },
      tan_hon_tien_boi: {
        weight: 8,
        encounterSo: 'ev.nam_viet_enc_tan_hon_chi_diem_so',
        encounterTrung: 'ev.nam_viet_enc_tan_hon_chi_diem_trung',
        encounterCao: 'ev.nam_viet_enc_tan_hon_chi_diem_cao',
        rewardByTier: {
          so: 'item.nam_viet_thien_co_lenh',
          trung: 'item.nam_viet_thien_co_lenh',
          cao: 'item.nam_viet_chi_ton_thien_co_lenh',
        },
        rewardItemName: 'Thiên Cơ Lệnh',
        baseExp: 2,
        expPerCap: 120,
      },
    },
  },
};

const TOWER_BASE_HP = [30, 115, 297, 769, 1988, 5139, 13287, 34354, 88822];
const TOWER_BASE_SP = [4, 15, 39, 100, 259, 670, 1732, 4479, 11580];

const generateTowerFloor = (rawFloor) => {
  const f = Math.max(1, Math.floor(Number(rawFloor) || 1));
  const archList = TRACK_C_CONFIG.tower.archetypes;
  const arch = archList[(f - 1) % archList.length];
  const isBoss = f % 10 === 0;
  const isElite = !isBoss && f % 5 === 0;
  const enemyCg = Math.min(8, Math.floor((f - 1) / 5));
  const tieuCg = f >= 46 ? 5 : ((f - 1) % 5) + 1;
  const cgT = Math.max(0, Math.min(1, (f - 1) / 44));
  const cgHpMult = Number((0.85 * Math.pow(0.10 / 0.85, cgT)).toFixed(4));
  const cgSpMult = Number((0.85 + (0.155 - 0.85) * cgT).toFixed(4));
  const cgGuardMult = Number((0.90 + (0.28 - 0.90) * cgT).toFixed(4));
  const endlessHpSp = f <= 45 ? 1.0 : 1.48 * Math.pow(1.025, f - 45);
  const endlessTdThu = f <= 45 ? 1.0 : Math.min(1.60, 1.10 + 0.012 * (f - 45));

  const tierMult = isBoss
    ? { hp: 1.18, sp: 1.12, td: 1.12, thu: 1.12 }
    : isElite
      ? { hp: 0.95, sp: 1.10, td: 1.06, thu: 1.06 }
      : { hp: 0.72, sp: 0.88, td: 1.00, thu: 1.00 };

  const bossLtMult = isBoss ? 2.5 : isElite ? 1.5 : 1.0;
  const bossTvMult = isBoss ? 2.0 : isElite ? 1.5 : 1.0;
  const crystalBonus = isBoss ? 3 : isElite ? 1 : 0;

  const crystal = 1 + Math.floor((f - 1) / 10) + crystalBonus;
  const towerBaseLt = (typeof THIEN_CO_BASE_LT !== 'undefined' ? THIEN_CO_BASE_LT[enemyCg] : null) ?? ([10, 32, 100, 300, 750, 2000, 7500, 20000, 48000][enemyCg] ?? 10);
  const towerTuViCap = [20, 40, 130, 800, 2000, 4000, 12000, 32000, 80000][enemyCg] ?? 20;
  const tieuLtScale = 1 + 0.12 * (tieuCg - 1);
  const endlessRewMult = f <= 45 ? 1 : (1 + 0.025 * (f - 45));
  const endlessTvMult = f <= 45 ? 1 : (1 + 0.015 * (f - 45));
  const tierTvPct = isBoss ? 0.05 : (isElite ? 0.032 : 0.02);
  const lt = Math.round(towerBaseLt * 0.55 * tieuLtScale * bossLtMult * endlessRewMult);
  const tuVi = Math.round(towerTuViCap * tierTvPct * endlessTvMult * 10) / 10;

  const tierTag = isBoss ? ' [Thủ Lĩnh]' : isElite ? ' [Tinh Anh]' : '';
  const enemyName = `Tầng ${f} · ${arch.title}${tierTag}`;
  const skillCount = isBoss ? arch.skills.length : isElite ? Math.min(arch.skills.length, 3) : Math.min(arch.skills.length, 2 + (enemyCg >= 3 ? 1 : 0));
  const skills = arch.skills.slice(0, skillCount);

  const tieuFactor = 1 + 0.15 * (tieuCg - 1);
  const estHp = Math.max(1, Math.round(TOWER_BASE_HP[enemyCg] * tieuFactor * arch.roleHp * tierMult.hp * endlessHpSp * cgHpMult));
  const estSp = Math.max(1, Math.round(TOWER_BASE_SP[enemyCg] * tieuFactor * arch.roleSp * tierMult.sp * endlessHpSp * cgSpMult));

  return {
    floor: f,
    name: `Tầng ${f} · ${arch.name}${tierTag}`,
    enemyName,
    arch,
    isBoss,
    isElite,
    requirePass: isBoss,
    enemyCg,
    tieuCg,
    tierMult,
    cgHpMult,
    cgSpMult,
    cgGuardMult,
    endlessHpSp,
    endlessTdThu,
    skills,
    crystal,
    lt,
    tuVi,
    estHp,
    estSp,
    encounterId: 'ev.nam_viet_huyen_thap_endless',
    enemyId: 'enemy.nam_viet_huyen_thap_endless',
    clearTitle: isBoss ? `Thủ Phá Huyền Tháp · Tầng ${f}` : null,
  };
};

const createTrackCSystems = (tt) => {
  const stripNullsDeep = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj)) {
      for (const item of obj) stripNullsDeep(item);
      return;
    }
    for (const [k, v] of Object.entries(obj)) {
      if (v === null || v === undefined) {
        delete obj[k];
      } else if (typeof v === 'object') {
        stripNullsDeep(v);
      }
    }
  };

  const ensureModRoot = (run) => {
    if (!run || typeof run !== 'object') return null;
    if (!run.modData || typeof run.modData !== 'object') run.modData = {};
    if (!run.modData.nam_viet || typeof run.modData.nam_viet !== 'object') run.modData.nam_viet = {};
    stripNullsDeep(run.modData.nam_viet);
    return run.modData.nam_viet;
  };

  const ensureTowerState = (run) => {
    const root = ensureModRoot(run);
    if (!root) return null;
    if (!root.huyenThap || typeof root.huyenThap !== 'object') {
      root.huyenThap = {
        highestFloor: 0,
        clearedFloors: [],
        firstClears: {},
        titles: [],
        totalRuns: 0,
      };
    }
    const ht = root.huyenThap;
    if (typeof ht.highestFloor !== 'number') ht.highestFloor = 0;
    if (!Array.isArray(ht.clearedFloors)) ht.clearedFloors = [];
    if (!ht.firstClears || typeof ht.firstClears !== 'object') ht.firstClears = {};
    if (!Array.isArray(ht.titles)) ht.titles = [];
    if (typeof ht.totalRuns !== 'number') ht.totalRuns = 0;
    return ht;
  };


  const ensureThienCoState = (run) => {
    const root = ensureModRoot(run);
    if (!root) return null;
    if (!root.thienCoLenh || typeof root.thienCoLenh !== 'object') {
      root.thienCoLenh = {
        streak: 0,
        totalCompleted: 0,
        cycleCount: 0,
        milestonesClaimed: [],
        historyCount: 0,
      };
    }
    const tc = root.thienCoLenh;
    if (typeof tc.streak !== 'number') tc.streak = 0;
    if (typeof tc.totalCompleted !== 'number') tc.totalCompleted = 0;
    if (typeof tc.cycleCount !== 'number') tc.cycleCount = 0;
    if (!Array.isArray(tc.milestonesClaimed)) tc.milestonesClaimed = [];
    if (typeof tc.historyCount !== 'number') tc.historyCount = 0;
    if (typeof tc.rerollsUsed !== 'number') tc.rerollsUsed = 0;
    return tc;
  };

  const ensureTreasureState = (run) => {
    const root = ensureModRoot(run);
    if (!root) return null;
    if (!root.tangBaoDo || typeof root.tangBaoDo !== 'object') {
      root.tangBaoDo = {
        dugCount: 0,
      };
    }
    const tb = root.tangBaoDo;
    if (typeof tb.dugCount !== 'number') tb.dugCount = 0;
    return tb;
  };

  const addBagItem = (nv, itemId, qty = 1) => {
    const q = Math.floor(Number(qty));
    if (!nv || !itemId || !Number.isFinite(q) || q <= 0) return;
    if (!nv.tuiDo || typeof nv.tuiDo !== 'object') nv.tuiDo = {};
    const cur = Math.max(0, Math.floor(Number(nv.tuiDo[itemId] ?? 0)) || 0);
    nv.tuiDo[itemId] = cur + q;
  };

  const consumeBagItem = (nv, itemId, qty = 1) => {
    const q = Math.floor(Number(qty));
    if (!nv?.tuiDo || !itemId || !Number.isFinite(q) || q <= 0) return false;
    const cur = Math.max(0, Math.floor(Number(nv.tuiDo[itemId] ?? 0)) || 0);
    if (cur < q) return false;
    const next = cur - q;
    if (next <= 0) delete nv.tuiDo[itemId];
    else nv.tuiDo[itemId] = next;
    return true;
  };

  const addJournal = (run, text) => {
    if (!run || !text) return;
    const msg = String(text);
    const nam = Number.isFinite(run.nam) ? run.nam : 0;
    run.thongBao = msg;
    if (!Array.isArray(run.log)) run.log = [];
    run.log.push({ nam, text: msg });
    if (run.log.length > 200) run.log.splice(0, run.log.length - 200);
    if (Array.isArray(run.nhatKy)) {
      run.nhatKy.push({ nam, text: msg });
    }
  };

  const resolveMapTier = (itemId, nv) => {
    const tiers = TRACK_C_CONFIG.treasureMap.mapTiers;
    if (itemId) {
      if (tiers.cao.includes(itemId)) return 'cao';
      if (tiers.trung.includes(itemId)) return 'trung';
      if (tiers.so.includes(itemId)) return 'so';
    }
    const cg = Math.max(0, Math.floor(nv?.canhGioi ?? 0));
    return cg >= 6 ? 'cao' : (cg >= 3 ? 'trung' : 'so');
  };

  const NAM_HAI_DIG_MIN_REALM = {
    'slot.1479': 3, 'slot.3321': 3, 'slot.3466': 3,
    'slot.1486': 5, 'slot.1500': 5, 'slot.1501': 5, 'slot.1514': 5,
    'slot.3357': 5, 'slot.3503': 5, 'slot.3534': 5, 'slot.3629': 5, 'slot.3655': 5,
    'slot.1480': 6, 'slot.1481': 6, 'slot.3391': 6, 'slot.3521': 6, 'slot.3592': 6,
    'slot.3453': 7,
  };

  const pickDigSite = (nv, mapTier) => {
    const cg = Math.max(0, Math.floor(nv?.canhGioi ?? 0));
    const hasPass = (nv?.tuiDo?.['item.nam_viet_lenh_bai_hoang_thanh'] ?? 0) > 0 || (nv?.tuiDo?.['item.lenh_bai_hoang_thanh'] ?? 0) > 0;
    const minSeaRealm = Math.min(...SEA_ROUTE_RULES.map((r) => r.minRealm ?? 0));
    const canSea = cg >= minSeaRealm;
    let hopMap = null;
    try {
      const world = getWorld(tt);
      if (world) {
        hopMap = computeSafeHopMap(tt, { nhanVat: nv, viTri: 'slot.0001' });
      }
    } catch {}

    const reachable = TRACK_C_CONFIG.treasureMap.digSites.filter((s) => {
      if (s.regionKey === 'nam_hai') {
        if (!canSea) return false;
        const islandMin = NAM_HAI_DIG_MIN_REALM[s.slotId] ?? 5;
        if (cg < islandMin) return false;
      }
      if (s.slotId === 'slot.0007' && !hasPass) return false;
      if (hopMap && hopMap.size > 0 && s.slotId !== 'slot.0001' && !hopMap.has(s.slotId)) return false;
      return true;
    });
    const tierPool = mapTier ? reachable.filter((s) => s.tier === mapTier) : [];
    const candidates = tierPool.length ? tierPool : (reachable.length ? reachable : TRACK_C_CONFIG.treasureMap.digSites.filter((s) => s.regionKey !== 'nam_hai'));
    const totalW = candidates.reduce((acc, s) => acc + (s.weight ?? 1), 0);
    let roll = Math.random() * totalW;
    for (const site of candidates) {
      roll -= (site.weight ?? 1);
      if (roll <= 0) return { ...site };
    }
    return { ...candidates[0] };
  };

  const PER_SUB_FALLBACK = [12, 40, 120, 450, 1500, 4500, 12000, 32000, 80000];
  const calibrateTreasureEncounter = (content, encId, nv) => {
    const enc = content?.encounters?.get?.(encId);
    if (!enc || !Array.isArray(enc.choices)) return;
    const cg = Math.max(0, Math.min(8, Math.floor(nv?.canhGioi ?? 0)));
    const perSub = tt?.core?.['core/kernel/realms']?.canhGioi?.(cg)?.tuViMoiTieu ?? PER_SUB_FALLBACK[cg] ?? 12;

    if (encId === 'ev.nam_viet_enc_hac_thi_bat_ngo_so') {
      const c0 = enc.choices[0];
      if (c0) {
        c0.text = 'Bỏ 120 linh thạch đổi lấy Thiên Cơ Lệnh và Tàn Phiến Tây Nguyên';
        if (c0.requires) c0.requires.linh_thach = 120;
        if (Array.isArray(c0.effects)) {
          for (const ef of c0.effects) {
            if (ef?.linh_thach && typeof ef.linh_thach === 'object') ef.linh_thach = { so: -120 };
            if (ef?.add_item === 'item.nam_viet_tan_do_pham_pham') ef.add_item = 'item.nam_viet_thien_co_lenh';
          }
        }
      }
      return;
    }
    if (encId === 'ev.nam_viet_enc_hac_thi_bat_ngo_trung') {
      const c0 = enc.choices[0];
      if (c0) {
        c0.text = 'Xuất 650 linh thạch mua lại Huyền Thiết Phôi Kiếm và Hải Đồ Nam Hải';
        if (c0.requires) c0.requires.linh_thach = 650;
        if (Array.isArray(c0.effects)) {
          for (const ef of c0.effects) {
            if (ef?.linh_thach && typeof ef.linh_thach === 'object') ef.linh_thach = { so: -650 };
          }
        }
      }
      return;
    }
    if (encId === 'ev.nam_viet_enc_hac_thi_bat_ngo_cao') {
      const c0 = enc.choices[0];
      if (c0) {
        c0.text = 'Dùng 6.500 linh thạch mua lấy Phôi Thần Binh Thượng Cổ và Huyền Tháp Tinh Thạch';
        if (c0.requires) c0.requires.linh_thach = 6500;
        if (Array.isArray(c0.effects)) {
          for (const ef of c0.effects) {
            if (ef?.linh_thach && typeof ef.linh_thach === 'object') ef.linh_thach = { so: -6500 };
            if (ef?.add_item === 'item.nam_viet_thuong_co_bi_do') ef.add_item = 'item.nam_viet_huyen_thap_tinh_thach';
          }
        }
      }
      return;
    }

    const isScaledEnc = encId.startsWith('ev.nam_viet_enc_linh_mach_an_tang_')
      || encId.startsWith('ev.nam_viet_enc_co_mo_tien_nhan_')
      || encId.startsWith('ev.nam_viet_enc_tan_hon_chi_diem_');
    if (!isScaledEnc) return;

    const isCao = encId.endsWith('_cao');
    const isTrung = encId.endsWith('_trung');
    const targetLt = isCao
      ? (cg <= 6 ? 4000 : (cg === 7 ? 6000 : 8000))
      : (isTrung ? Math.round(400 + Math.max(0, cg - 3) * 200) : Math.round(30 + cg * 20));
    const TU_VI_BY_CG = [0.2, 0.3, 0.5, 1.0, 2.2, 4.5, 15, 36, 85];
    const targetTuVi = TU_VI_BY_CG[cg] ?? 36;

    for (const ch of enc.choices) {
      if (!Array.isArray(ch?.effects)) continue;
      for (const ef of ch.effects) {
        if (!ef || typeof ef !== 'object') continue;
        if (typeof ef.tu_vi === 'number' && ef.tu_vi > 0) {
          ef.tu_vi = targetTuVi;
        }
        if (ef.linh_thach !== undefined) {
          if (typeof ef.linh_thach === 'number' && ef.linh_thach > 0) {
            ef.linh_thach = { so: targetLt };
          } else if (ef.linh_thach && typeof ef.linh_thach === 'object') {
            if (ef.linh_thach.bac !== undefined || (typeof ef.linh_thach.so === 'number' && ef.linh_thach.so > 0)) {
              ef.linh_thach = { so: targetLt };
            }
          }
        }
      }
    }
  };

  const TREASURE_CALIBRATED_ENCS = [
    'ev.nam_viet_enc_hac_thi_bat_ngo_so',
    'ev.nam_viet_enc_hac_thi_bat_ngo_trung',
    'ev.nam_viet_enc_hac_thi_bat_ngo_cao',
    'ev.nam_viet_enc_linh_mach_an_tang_so',
    'ev.nam_viet_enc_linh_mach_an_tang_trung',
    'ev.nam_viet_enc_linh_mach_an_tang_cao',
    'ev.nam_viet_enc_co_mo_tien_nhan_so',
    'ev.nam_viet_enc_co_mo_tien_nhan_trung',
    'ev.nam_viet_enc_co_mo_tien_nhan_cao',
    'ev.nam_viet_enc_tan_hon_chi_diem_so',
    'ev.nam_viet_enc_tan_hon_chi_diem_trung',
    'ev.nam_viet_enc_tan_hon_chi_diem_cao',
  ];
  let _lastCalibratedCg = null;
  const calibrateAllTreasureEncounters = (content, nv, force = false) => {
    if (!content?.encounters) return;
    const cg = Math.max(0, Math.min(8, Math.floor(nv?.canhGioi ?? 0)));
    if (!force && _lastCalibratedCg === cg) return;
    _lastCalibratedCg = cg;
    for (const id of TREASURE_CALIBRATED_ENCS) {
      calibrateTreasureEncounter(content, id, nv);
    }
  };

  const rollTreasureOutcome = () => {
    const o = TRACK_C_CONFIG.treasureMap.outcomes;
    const entries = Object.entries(o).map(([k, v]) => [k, Number(v?.weight ?? 1)]);
    const total = entries.reduce((acc, [, w]) => acc + w, 0);
    let roll = Math.random() * total;
    for (const [key, w] of entries) {
      roll -= w;
      if (roll <= 0) return key;
    }
    return 'co_mo_tien_nhan';
  };

  const THIEN_CO_BASE_LT = [10, 32, 100, 300, 750, 2000, 7500, 20000, 48000];
  const THIEN_CO_BASE_TU_VI = [0.3, 0.6, 2, 10, 25, 50, 150, 400, 1000];
  const computeMajorMilestoneLt = (cyclePos, reward, cgArg = 0) => {
    const baseMsLt = Number(reward?.lt ?? 0);
    const cg = Math.max(0, Math.min(8, Math.floor(Number(cgArg) || 0)));
    const baseLt = THIEN_CO_BASE_LT[cg] ?? THIEN_CO_BASE_LT[0];
    const multMap = { 5: 0.4, 10: 0.8, 25: 1.5, 50: 2.5, 100: 5, 200: 7, 350: 8.5, 500: 10, 1000: 20, 2000: 25, 4000: 30, 8000: 40 };
    const k = multMap[Number(cyclePos)] ?? 0;
    return Math.max(baseMsLt, Math.round(k * baseLt));
  };
  const computeMinorMilestoneLt = (kind, cgArg = 0) => {
    const cg = Math.max(0, Math.min(8, Math.floor(Number(cgArg) || 0)));
    const baseLt = THIEN_CO_BASE_LT[cg] ?? THIEN_CO_BASE_LT[0];
    if (kind === 'every50') {
      const baseMsLt = Number(TRACK_C_CONFIG.thienCoLenh.minorMilestones?.every50?.lt ?? 600);
      return Math.max(baseMsLt, Math.round(2.0 * baseLt));
    }
    const baseMsLt = Number(TRACK_C_CONFIG.thienCoLenh.minorMilestones?.every10?.lt ?? 100);
    return Math.max(baseMsLt, Math.round(0.5 * baseLt));
  };

  const getThienCoTypeMult = (type) => {
    if (type === 'slay_beast' || type === 'escort_caravan') return 1.0;
    return 0.8;
  };

  const getItemGiaFromContent = (itemId) => {
    if (!itemId) return 0;
    try {
      const baseId = typeof tt?.itemBase === 'function' ? tt.itemBase(itemId) : itemId;
      const item = tt?.content?.items?.get?.(baseId) ?? tt?.content?.items?.get?.(itemId);
      return Number(item?.gia ?? 0) || 0;
    } catch {
      return 0;
    }
  };

  const computeThienCoRerollCost = (nv, tc, q) => {
    const cg = Math.max(0, Math.min(8, Math.floor(nv?.canhGioi ?? 0)));
    const streak = Math.max(0, Math.floor(tc?.streak ?? 0));
    const rerollCount = Math.max(0, Math.floor(q?.rerollCount ?? 0));
    return Math.round(THIEN_CO_BASE_LT[cg] * (0.5 + 0.5 * rerollCount) * (1 + Math.min(1.0, streak / 500)));
  };

  const computeSafeNavRoute = (ttApi, run, targetSlotId, targetPlaceName = '') => {
    if (!run?.viTri || !targetSlotId) return null;
    try {
      const st = safeState(ttApi);
      const world = getWorld(ttApi, st);
      if (!world?.slots) return null;
      const nv = run.nhanVat;
      const playerCg = Math.max(0, Math.floor(nv?.canhGioi ?? 0));
      const nodes = [];
      const byId = new Map();
      const byDiaDanh = new Map();
      for (const sl of iterMap(world.slots)) {
        if (!sl?.id || typeof sl.x !== 'number' || typeof sl.y !== 'number') continue;
        const { dd } = getSlotAndPlace(world, sl.id, sl.dia_danh ?? sl.diaDanh);
        const isTuDia = sl.tu_dia === true || dd?.tu_dia === true || dd?.loai === 'tu_dia';
        const locked = isIslandOrLockedSlot(world, sl, dd, playerCg, nv);
        const inFog = typeof ttApi?.map?.trongMay === 'function' ? Boolean(ttApi.map.trongMay(sl.x, sl.y)) : false;
        const slotRealm = Number(sl.cap_nen ?? dd?.cap_nen ?? 0);
        const overRealmDiff = slotRealm > playerCg + 1.5 ? (slotRealm - (playerCg + 1.5)) : 0;
        const ddId = dd?.id ?? sl.dia_danh ?? sl.diaDanh ?? null;
        const node = {
          id: sl.id,
          x: sl.x,
          y: sl.y,
          name: dd?.ten ?? sl.ten ?? sl.id,
          ddId,
          isTuDia,
          locked,
          inFog,
          overRealmDiff,
        };
        nodes.push(node);
        byId.set(node.id, node);
        if (ddId) {
          let arr = byDiaDanh.get(ddId);
          if (!arr) { arr = []; byDiaDanh.set(ddId, arr); }
          arr.push(node);
        }
      }
      const startNode = byId.get(run.viTri);
      const endNode = byId.get(targetSlotId);
      if (!startNode || !endNode) return null;
      if (startNode.id === endNode.id) {
        return {
          fromSlotId: run.viTri,
          targetSlotId,
          targetPlaceName: endNode.name || targetPlaceName,
          path: [{ slotId: startNode.id, x: startNode.x, y: startNode.y, name: startNode.name }],
        };
      }

      const K = 7;
      const maxStepDist = 160;
      const cellSize = maxStepDist;
      const grid = new Map();
      for (const n of nodes) {
        const key = `${Math.floor(n.x / cellSize)},${Math.floor(n.y / cellSize)}`;
        let arr = grid.get(key);
        if (!arr) { arr = []; grid.set(key, arr); }
        arr.push(n);
      }

      const adj = new Map();
      const addEdge = (a, b, d) => {
        let listA = adj.get(a.id);
        if (!listA) { listA = []; adj.set(a.id, listA); }
        listA.push({ node: b, d });
      };

      for (const n of nodes) {
        if (n.id !== startNode.id && (n.isTuDia || n.locked)) continue;
        const cx = Math.floor(n.x / cellSize);
        const cy = Math.floor(n.y / cellSize);
        const near = [];
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const bucket = grid.get(`${cx + dx},${cy + dy}`);
            if (!bucket) continue;
            for (const nb of bucket) {
              if (nb.id === n.id || nb.isTuDia || nb.locked) continue;
              const seaRule = matchSeaRouteWith(ttApi, st, n.id, nb.id);
              if (seaRule && playerCg < (seaRule.minRealm ?? 0)) continue;
              const d = Math.hypot(nb.x - n.x, nb.y - n.y);
              if (d <= maxStepDist) near.push({ node: nb, d });
            }
          }
        }
        near.sort((a, b) => a.d - b.d);
        const picked = near.slice(0, K);
        for (const e of picked) {
          addEdge(n, e.node, e.d);
          addEdge(e.node, n, e.d);
        }
      }
      for (const r of SEA_ROUTE_RULES) {
        if (playerCg < (r.minRealm ?? 0)) continue;
        const listA = byDiaDanh.get(r.ben[0]) ?? [];
        const listB = byDiaDanh.get(r.ben[1]) ?? [];
        for (const a of listA) {
          if (a.isTuDia || a.locked) continue;
          for (const b of listB) {
            if (b.isTuDia || b.locked) continue;
            const d = Math.hypot(b.x - a.x, b.y - a.y);
            addEdge(a, b, d);
            addEdge(b, a, d);
          }
        }
      }

      const dist = new Map([[startNode.id, 0]]);
      const prev = new Map();
      const visited = new Set();
      const heap = [{ node: startNode, cost: 0 }];
      const pushHeap = (item) => {
        heap.push(item);
        let idx = heap.length - 1;
        while (idx > 0) {
          const p = (idx - 1) >> 1;
          if (heap[p].cost <= heap[idx].cost) break;
          [heap[p], heap[idx]] = [heap[idx], heap[p]];
          idx = p;
        }
      };
      const popHeap = () => {
        const top = heap[0];
        const last = heap.pop();
        if (heap.length > 0) {
          heap[0] = last;
          let idx = 0;
          while (true) {
            let best = idx;
            const l = 2 * idx + 1;
            const r = 2 * idx + 2;
            if (l < heap.length && heap[l].cost < heap[best].cost) best = l;
            if (r < heap.length && heap[r].cost < heap[best].cost) best = r;
            if (best === idx) break;
            [heap[idx], heap[best]] = [heap[best], heap[idx]];
            idx = best;
          }
        }
        return top;
      };

      let path = null;
      while (heap.length > 0) {
        const { node: cur, cost: curCost } = popHeap();
        if (visited.has(cur.id)) continue;
        visited.add(cur.id);
        if (cur.id === endNode.id) {
          path = [];
          let trace = cur;
          while (trace) {
            path.unshift({ slotId: trace.id, x: trace.x, y: trace.y, name: trace.name });
            trace = prev.get(trace.id);
          }
          break;
        }
        const edges = adj.get(cur.id) || [];
        for (const { node: nb, d } of edges) {
          if (visited.has(nb.id)) continue;
          let mult = 1;
          if (nb.id !== endNode.id) {
            if (nb.inFog) mult *= 1.3;
            if (nb.overRealmDiff > 0) mult *= (1 + nb.overRealmDiff * 1.8);
          }
          const nextCost = curCost + d * d * mult;
          if (nextCost < (dist.get(nb.id) ?? Infinity)) {
            dist.set(nb.id, nextCost);
            prev.set(nb.id, cur);
            pushHeap({ node: nb, cost: nextCost });
          }
        }
      }

      if (!path) return null;
      return {
        fromSlotId: run.viTri,
        targetSlotId,
        targetPlaceName: endNode.name || targetPlaceName,
        path,
      };
    } catch {
      return null;
    }
  };

  const getDifficultyBracket = (streak) => {
    const s = Math.max(0, Math.floor(streak ?? 0));
    const list = TRACK_C_CONFIG.thienCoLenh.difficultyBrackets ?? [];
    for (const b of list) {
      if (s >= b.minStreak && s <= b.maxStreak) return b;
    }
    return list[0] ?? { key: '1_50', minRealm: 0, maxRealm: 2, qtyScale: 1, ltMult: 1.0, expMult: 1.0, label: 'Sơ Nhập Giang Hồ' };
  };

  const isIslandOrLockedSlot = (world, sl, dd, playerCg, nv) => {
    if (!sl) return false;
    if (sl.id === 'slot.0007') {
      const hasToken = Boolean(
        nv?.tuiDo?.['item.nam_viet_lenh_bai_hoang_thanh'] > 0
        || nv?.tuiDo?.['item.lenh_bai_hoang_thanh'] > 0
        || nv?.tuiDo?.['item.nam_viet_lenh_bai_nam_quan'] > 0
      );
      if (!hasToken) return true;
    }
    const ddId = dd?.id ?? sl.dia_danh ?? sl.diaDanh ?? null;
    if (ddId && SEA_ISLAND_RULES[ddId] && playerCg < (SEA_ISLAND_RULES[ddId].minRealm ?? 0)) {
      return true;
    }
    if (ddId) {
      const routeReqs = SEA_ROUTE_RULES.filter((r) => r.ben[1] === ddId || (r.ben[0] === ddId && (sl.dao === true || dd?.loai === 'dao')));
      if (routeReqs.length) {
        const minReq = Math.min(...routeReqs.map((r) => r.minRealm ?? 0));
        if (playerCg < minReq) return true;
      }
    }
    const isSea = sl.tho === 'dong' || sl.dao === true || dd?.the_luc === 'nam_hai' || sl.the_luc === 'nam_hai';
    if (isSea && playerCg < 3) return true;
    return false;
  };

  const computeSafeHopMap = (ttApi, run) => {
    const hopMap = new Map();
    if (!run?.viTri || !ttApi) return hopMap;
    try {
      const st = safeState(ttApi);
      const world = getWorld(ttApi, st);
      if (!world?.slots) return hopMap;
      const nv = run.nhanVat;
      const playerCg = Math.max(0, Math.floor(nv?.canhGioi ?? 0));
      const nodes = [];
      const byId = new Map();
      const byDiaDanh = new Map();
      for (const sl of iterMap(world.slots)) {
        if (!sl?.id || typeof sl.x !== 'number' || typeof sl.y !== 'number') continue;
        const { dd } = getSlotAndPlace(world, sl.id, sl.dia_danh ?? sl.diaDanh);
        const isTuDia = sl.tu_dia === true || dd?.tu_dia === true || dd?.loai === 'tu_dia';
        const locked = isIslandOrLockedSlot(world, sl, dd, playerCg, nv);
        const ddId = dd?.id ?? sl.dia_danh ?? sl.diaDanh ?? null;
        const node = { id: sl.id, x: sl.x, y: sl.y, ddId, isTuDia, locked };
        nodes.push(node);
        byId.set(node.id, node);
        if (ddId) {
          let arr = byDiaDanh.get(ddId);
          if (!arr) { arr = []; byDiaDanh.set(ddId, arr); }
          arr.push(node);
        }
      }
      const startNode = byId.get(run.viTri);
      if (!startNode) return hopMap;
      hopMap.set(startNode.id, 0);

      const K = 7;
      const maxStepDist = 160;
      const cellSize = maxStepDist;
      const grid = new Map();
      for (const n of nodes) {
        const key = `${Math.floor(n.x / cellSize)},${Math.floor(n.y / cellSize)}`;
        let arr = grid.get(key);
        if (!arr) { arr = []; grid.set(key, arr); }
        arr.push(n);
      }
      const adj = new Map();
      const addEdge = (a, b) => {
        let listA = adj.get(a.id);
        if (!listA) { listA = []; adj.set(a.id, listA); }
        listA.push(b);
      };
      for (const n of nodes) {
        if (n.id !== startNode.id && (n.isTuDia || n.locked)) continue;
        const cx = Math.floor(n.x / cellSize);
        const cy = Math.floor(n.y / cellSize);
        const near = [];
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const bucket = grid.get(`${cx + dx},${cy + dy}`);
            if (!bucket) continue;
            for (const nb of bucket) {
              if (nb.id === n.id || nb.isTuDia || nb.locked) continue;
              const seaRule = matchSeaRouteWith(ttApi, st, n.id, nb.id);
              if (seaRule && playerCg < (seaRule.minRealm ?? 0)) continue;
              const d = Math.hypot(nb.x - n.x, nb.y - n.y);
              if (d <= maxStepDist) near.push({ node: nb, d });
            }
          }
        }
        near.sort((a, b) => a.d - b.d);
        const picked = near.slice(0, K);
        for (const e of picked) {
          addEdge(n, e.node);
          addEdge(e.node, n);
        }
      }
      for (const r of SEA_ROUTE_RULES) {
        if (playerCg < (r.minRealm ?? 0)) continue;
        const listA = byDiaDanh.get(r.ben[0]) ?? [];
        const listB = byDiaDanh.get(r.ben[1]) ?? [];
        for (const a of listA) {
          if (a.isTuDia || a.locked) continue;
          for (const b of listB) {
            if (b.isTuDia || b.locked) continue;
            addEdge(a, b);
            addEdge(b, a);
          }
        }
      }

      const queue = [startNode.id];
      let head = 0;
      while (head < queue.length) {
        const curId = queue[head++];
        const curHops = hopMap.get(curId);
        for (const nb of (adj.get(curId) ?? [])) {
          if (!hopMap.has(nb.id)) {
            hopMap.set(nb.id, curHops + 1);
            queue.push(nb.id);
          }
        }
      }
    } catch {}
    return hopMap;
  };

  const computeHopCount = (ttApi, run, targetSlotId) => {
    if (!targetSlotId || !run?.viTri) return null;
    if (run.viTri === targetSlotId) return 0;
    const map = computeSafeHopMap(ttApi, run);
    return map.has(targetSlotId) ? map.get(targetSlotId) : null;
  };

  const ensureQuestEncounter = (content, q) => {
    if (!q || (q.type !== 'slay_beast' && q.type !== 'escort_caravan') || !q.enemyId) return null;
    const encId = 'ev.nam_viet_tcl_hunt_' + String(q.key || q.enemyId).replace(/[^a-z0-9_]/gi, '_');
    q.encounterId = encId;
    if (content?.encounters && !content.encounters.has(encId)) {
      const enemyDef = content.enemies?.get?.(q.enemyId);
      content.encounters.set(encId, {
        id: encId,
        kind: 'chien_dau',
        ten: q.title || ('Trảm Yêu: ' + (q.enemyName || q.enemyId)),
        tags: { noi: ['hoang_da', 'son_thuy', 'di_tich'], canh_gioi: [0, 8] },
        weight: 0,
        text: q.desc || ('Chạm trán ' + (q.enemyName || 'yêu ma') + ' theo ủy thác Thiên Cơ Lệnh.'),
        choices: [
          { text: 'Giao chiến', effects: [{ combat: q.enemyId, muc: enemyDef?.muc || 'thuong' }] },
          { text: 'Tạm lùi chờ thời cơ', effects: [{ time: 0.01 }] },
        ],
      });
    }
    return encId;
  };

  const hasAccessibleItemSource = (ttApi, world, q, cg, nv) => {
    if (!q?.itemId || !ttApi?.content) return true;
    const content = ttApi.content;
    const baseId = typeof ttApi.itemBase === 'function' ? ttApi.itemBase(q.itemId) : q.itemId;
    const rawId = String(baseId ?? '').replace(/^item\./, '');
    const itData = content.items?.get?.(baseId) ?? content.items?.get?.(q.itemId);
    const loai = itData?.loai ?? '';
    const itemCg = Math.max(0, Math.floor(Number(itData?.canh_gioi ?? 0)));
    const PHAM_CAP_GRADE = {
      pham_pham: 1, hoang_pham: 2, huyen_pham: 3, dia_pham: 4,
      thien_pham: 5, hu_pham: 6, dao_pham: 7, tien_pham: 8,
    };
    const rawPc = itData?.pham_cap;
    const itemGrade = typeof rawPc === 'number'
      ? rawPc
      : (PHAM_CAP_GRADE[String(rawPc ?? '').trim()] ?? (itemCg || 2));

    if (content.donPhuong?.values) {
      for (const dp of content.donPhuong.values()) {
        if (dp && (dp.ra === baseId || dp.ra === rawId || dp.ra_cuc === baseId || dp.ra_cuc === rawId)) {
          return true;
        }
      }
    }
    if (content.enemies?.values) {
      for (const en of content.enemies.values()) {
        if (!en || !Array.isArray(en.roi)) continue;
        if (Number(en.canh_gioi ?? 0) > cg) continue;
        const dropsIt = en.roi.some((r) => r && typeof r === 'object' && Object.keys(r).some((k) => k !== 'if' && k !== 'ngau_nhien' && (k === baseId || k === rawId || r[k] === baseId || r[k] === rawId)));
        if (dropsIt) return true;
      }
    }
    if (content.realmTemplates?.values) {
      for (const bc of content.realmTemplates.values()) {
        const vat = bc?.co_duyen?.vat;
        if (!vat || typeof vat !== 'object') continue;
        const list = Object.values(vat).flat();
        if (list.includes(baseId) || list.includes(rawId)) return true;
      }
    }
    const isShopStockLoai = loai === 'dan_duoc' || loai === 'hoi_phuc' || loai === 'dot_pha' || loai === 'linh_duoc' || loai === 'nguyen_lieu';
    if (isShopStockLoai && itemGrade < 7 && itemCg < 7 && world?.slots) {
      const minShopCap = Math.max(
        itemCg >= 2 ? Math.max(1, itemCg - 1) : 0,
        itemGrade >= 4 ? Math.max(1, itemGrade - 1) : 0,
      );
      for (const sl of iterMap(world.slots)) {
        if (!sl?.co_dinh) continue;
        const { dd } = getSlotAndPlace(world, sl.id, sl.dia_danh ?? sl.diaDanh);
        if (isIslandOrLockedSlot(world, sl, dd, cg, nv)) continue;
        const l = dd?.loai ?? sl.loai;
        if (l === 'phuong_thi' || l === 'thanh' || l === 'tran' || l === 'kinh_do') {
          const capNen = Number(sl.cap_nen ?? dd?.cap_nen ?? 0);
          if (capNen >= minShopCap && capNen <= cg + 0.5) return true;
        }
      }
    }
    return false;
  };

  const recordRecentQuest = (tc, questKey) => {
    if (!tc || !questKey) return;
    tc.lastQuestId = questKey;
    const prev = Array.isArray(tc.recentQuestIds) ? tc.recentQuestIds : [];
    tc.recentQuestIds = [...prev.filter((k) => k !== questKey), questKey].slice(-8);
  };

  const pickCommission = (nv, tc, run = null, ttApi = null) => {
    const cg = Math.max(0, Math.min(8, Math.floor(nv?.canhGioi ?? run?.canhGioi ?? 0)));
    const streak = Math.max(0, Math.floor(tc?.streak ?? 0));
    const bracket = getDifficultyBracket(streak);
    const basePool = [
      ...(TRACK_C_CONFIG.thienCoLenh.questPool ?? []),
      ...(TRACK_C_CONFIG.thienCoLenh.highTierQuestPool ?? []),
    ].filter((q) => q && typeof q === 'object');

    const st = ttApi ? safeState(ttApi) : null;
    const world = ttApi ? getWorld(ttApi, st) : null;
    const minAllowedRealm = cg >= 1 ? Math.max(0, cg - 2) : 0;

    const realmFiltered = basePool.filter((q) => {
      const mr = q.minRealm ?? 0;
      if (cg === 0) {
        if (mr !== 0) return false;
      } else {
        if (mr < minAllowedRealm || mr > cg) return false;
      }

      if (q.enemyId) {
        const en = ttApi?.content?.enemies?.get?.(q.enemyId);
        const enemyCg = Number(en?.canh_gioi ?? mr);
        if (cg === 0 ? enemyCg !== 0 : enemyCg > cg) return false;
      }

      if (q.type === 'collect_specialty' || q.type === 'deliver_consumable') {
        const baseItId = q.itemId && typeof ttApi?.itemBase === 'function' ? ttApi.itemBase(q.itemId) : q.itemId;
        const itData = q.itemId ? (ttApi?.content?.items?.get?.(baseItId) ?? ttApi?.content?.items?.get?.(q.itemId)) : null;
        const itemCg = Number(itData?.canh_gioi ?? mr);
        if (cg === 0 ? itemCg > 0 : itemCg > cg) return false;
        if (ttApi?.content && !hasAccessibleItemSource(ttApi, world, q, cg, nv)) return false;
      }

      const destId = q.targetSlotId ?? q.hintSlotId;
      if (destId && world) {
        const { sl, dd } = getSlotAndPlace(world, destId);
        if (isIslandOrLockedSlot(world, sl, dd, cg, nv)) return false;
      }
      if (q.type === 'sea_courier' && cg < 2) return false;
      return true;
    });

    const safePool = realmFiltered.length ? realmFiltered : basePool.filter((q) => (q.minRealm ?? 0) === 0);

    const hopMap = (run && ttApi) ? computeSafeHopMap(ttApi, run) : null;
    const maxHopsTable = [18, 22, 30, 45, 70, 100, Infinity, Infinity, Infinity];
    const fallbackHopsTable = [25, 32, 45, 70, 100, 140, Infinity, Infinity, Infinity];
    const maxHops = maxHopsTable[cg] ?? Infinity;
    const fallbackHops = fallbackHopsTable[cg] ?? Infinity;

    const getHopDist = (q) => {
      const destId = q.targetSlotId ?? q.hintSlotId;
      if (!destId || !hopMap || !hopMap.size) return 0;
      return hopMap.has(destId) ? hopMap.get(destId) : Infinity;
    };

    const minDesired = Math.min(8, safePool.length);
    let hopFiltered = safePool;
    if (hopMap && hopMap.size && Number.isFinite(maxHops)) {
      const near = safePool.filter((q) => getHopDist(q) <= maxHops);
      if (near.length >= minDesired) {
        hopFiltered = near;
      } else {
        const fallbackNear = safePool.filter((q) => getHopDist(q) <= fallbackHops);
        if (fallbackNear.length >= minDesired || fallbackNear.length > near.length) {
          hopFiltered = fallbackNear;
        } else if (near.length) {
          hopFiltered = near;
        }
      }
      if (hopFiltered.length < minDesired && safePool.length >= minDesired) {
        const isPositionalQ = (q) => q.type === 'slay_beast' || q.type === 'escort_caravan' || q.type === 'scout_landmark' || q.type === 'sea_courier';
        const capped = [...safePool]
          .filter((q) => {
            const d = getHopDist(q);
            if (!Number.isFinite(d)) return false;
            return isPositionalQ(q) ? d <= fallbackHops : true;
          })
          .sort((a, b) => getHopDist(a) - getHopDist(b))
          .slice(0, Math.max(12, minDesired));
        if (capped.length) hopFiltered = capped;
      }
    }

    let tiered = hopFiltered.filter((q) => {
      const mr = q.minRealm ?? 0;
      return mr >= (bracket.minRealm ?? 0) && mr <= (bracket.maxRealm ?? 8);
    });
    if (bracket.preferRegions?.length && tiered.length) {
      const regFiltered = tiered.filter((q) => bracket.preferRegions.includes(q.regionKey));
      if (regFiltered.length >= Math.min(4, tiered.length)) tiered = regFiltered;
    }
    if (bracket.preferTypes?.length && tiered.length) {
      const typeFiltered = tiered.filter((q) => bracket.preferTypes.includes(q.type));
      if (typeFiltered.length >= Math.min(4, tiered.length)) tiered = typeFiltered;
    }

    let pool = tiered.length ? tiered : hopFiltered;

    // Ưu tiên nhiệm vụ không đứng yên một ô (hopCount >= 1) khi có lựa chọn ở ô khác
    if (run?.viTri && pool.length > 1) {
      const offTile = pool.filter((q) => {
        const isPositional = q.type === 'slay_beast' || q.type === 'scout_landmark' || q.type === 'escort_caravan';
        if (!isPositional) return true;
        const destId = q.targetSlotId ?? q.hintSlotId;
        return !destId || destId !== run.viTri;
      });
      if (offTile.length) pool = offTile;
    }

    // Tuyệt đối loại trừ lastQuestId và ưu tiên loại trừ toàn bộ recentQuestIds (tối đa 8 gần nhất)
    const lastId = tc?.lastQuestId ?? tc?.activeQuest?.key ?? null;
    const recent = Array.isArray(tc?.recentQuestIds) ? tc.recentQuestIds : [];
    const pickWithoutRecent = (srcPool) => {
      if (!srcPool.length) return [];
      const noLast = lastId ? srcPool.filter((q) => q.key !== lastId) : srcPool;
      const base = noLast.length ? noLast : srcPool;
      if (!recent.length) return base;
      for (let keep = recent.length; keep >= 1; keep--) {
        const tail = recent.slice(-keep);
        const filtered = base.filter((q) => !tail.includes(q.key));
        if (filtered.length) return filtered;
      }
      return base;
    };

    let finalPool = pickWithoutRecent(pool);
    if (lastId && finalPool.length === 1 && finalPool[0].key === lastId && safePool.length >= 2) {
      const wider = pickWithoutRecent(hopFiltered.length >= 2 ? hopFiltered : safePool);
      if (wider.length) finalPool = wider;
    }
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)] || basePool[0];
    const isRareEquipment = (chosen.minRealm ?? 0) >= 6 || /_(mt|tb|cb|no|nho|huyet|phu_dong|van_kiep|thanh_giong)_/.test(chosen.itemId ?? '');
    const qtyMult = (!isRareEquipment && (chosen.type === 'collect_specialty' || chosen.type === 'deliver_consumable')) ? (bracket.qtyScale ?? 1) : 1;
    const finalQty = Math.max(1, (chosen.qty ?? 1) * qtyMult);
    const finalReq = (chosen.type === 'collect_specialty' || chosen.type === 'deliver_consumable')
      ? finalQty
      : (chosen.required ?? 1);

    const streakScale = 1 + Math.min(0.25, streak / 4000);
    const baseLt = THIEN_CO_BASE_LT[cg] ?? THIEN_CO_BASE_LT[0];
    const isItemDelivery = chosen.type === 'collect_specialty' || chosen.type === 'deliver_consumable';
    const questCg = Math.max(0, Math.min(8, Math.floor(chosen.minRealm ?? cg)));
    const tcgNow = Math.max(0, Math.floor(nv?.tieuCanhGioi ?? 0));
    const tuViCanFn = tt?.core?.['core/kernel/realms']?.tuViCan;
    const perSubFallback = tt?.core?.['core/kernel/realms']?.canhGioi?.(cg)?.tuViMoiTieu
      ?? ([20, 40, 130, 800, 2000, 4000, 12000, 32000, 80000][cg] ?? 20);
    const tuViCap = Math.max(10, Number(typeof tuViCanFn === 'function' ? tuViCanFn(cg, tcgNow) : Math.round(perSubFallback * (1 + 0.35 * tcgNow))) || 20);

    let ltReward;
    let expReward;
    if (isItemDelivery) {
      const itemGia = getItemGiaFromContent(chosen.itemId);
      const valueMult = isRareEquipment ? 1.18 : 1.10;
      const rawLabor = (THIEN_CO_BASE_LT[questCg] ?? THIEN_CO_BASE_LT[0]) * 0.35 * finalQty * streakScale;
      const rawProfit = itemGia * finalQty * (valueMult - 1) + rawLabor;
      const maxProfit = (THIEN_CO_BASE_LT[questCg] ?? THIEN_CO_BASE_LT[0]) * 2.5 * Math.max(1, streakScale * 0.8);
      ltReward = Math.round(itemGia * finalQty + Math.min(rawProfit, maxProfit));
      expReward = Math.round(tuViCap * (isRareEquipment ? 0.04 : 0.03) * streakScale * 10) / 10;
    } else if (chosen.type === 'sea_courier' || chosen.type === 'scout_landmark') {
      const destId = chosen.targetSlotId ?? chosen.hintSlotId;
      const hops = (destId && hopMap && hopMap.has(destId)) ? Number(hopMap.get(destId) || 0) : 0;
      const distMult = 1 + Math.min(1.0, hops / 40);
      const seaFeeReimburse = chosen.type === 'sea_courier' ? Math.round(baseLt * 0.15) : 0;
      ltReward = Math.round((baseLt * 0.9 * distMult + seaFeeReimburse * 2) * streakScale);
      const isBcScout = chosen.type === 'scout_landmark' && (Boolean(chosen.biCanhId) || /bí cảnh/i.test(`${chosen.title ?? ''} ${chosen.targetPlaceName ?? ''}`));
      const tvPct = chosen.type === 'sea_courier' ? 0.04 : (isBcScout ? 0.06 : 0.035);
      expReward = Math.round(tuViCap * tvPct * distMult * streakScale * 10) / 10;
    } else if (chosen.type === 'slay_beast' || chosen.type === 'escort_caravan') {
      const typeMult = 1.3;
      const enDef = chosen.enemyId ? (ttApi?.content?.enemies?.get?.(chosen.enemyId) ?? tt?.content?.enemies?.get?.(chosen.enemyId)) : null;
      const enRank = String(enDef?.muc ?? '').toLowerCase();
      const enIdStr = String(chosen.enemyId ?? '').toLowerCase();
      const isEliteTcl = enIdStr.includes('elite_tcl') || enIdStr.includes('tinh_anh') || enRank === 'tinh_anh';
      const rankMult = enIdStr.includes('elite_tcl') ? 1.8 : (isEliteTcl ? 1.5 : 1.0);
      ltReward = Math.round(baseLt * typeMult * rankMult * streakScale);
      const tvPct = isEliteTcl ? 0.10 : (chosen.type === 'escort_caravan' ? 0.08 : 0.05);
      expReward = Math.round(tuViCap * tvPct * streakScale * 10) / 10;
    } else {
      const typeMult = getThienCoTypeMult(chosen.type);
      ltReward = Math.round(baseLt * typeMult * streakScale);
      expReward = Math.round(tuViCap * 0.035 * streakScale * 10) / 10;
    }
    const cleanDesc = String(chosen.desc ?? '').replace(/\s*\(CG\d+\)/g, '');
    const questObj = {
      uid: `tcl_${(tc?.totalCompleted ?? 0) + 1}_${chosen.key}`,
      key: chosen.key,
      type: chosen.type,
      bracket: bracket.key,
      bracketLabel: bracket.label,
      title: chosen.title,
      desc: cleanDesc,
      regionKey: chosen.regionKey,
      targetPlaceName: chosen.targetPlaceName ?? chosen.hintPlaceName ?? '',
      qty: finalQty,
      progress: 0,
      required: finalReq,
      readyToTurnIn: false,
      rerollCount: 0,
      ltReward: Number.isFinite(ltReward) ? ltReward : 15,
      expReward: Number.isFinite(expReward) ? expReward : 1,
    };
    const targetSlotId = chosen.targetSlotId ?? chosen.hintSlotId;
    if (chosen.fromSlotId) questObj.fromSlotId = chosen.fromSlotId;
    if (targetSlotId) questObj.targetSlotId = targetSlotId;
    if (chosen.routeId) questObj.routeId = chosen.routeId;
    if (chosen.itemId) questObj.itemId = chosen.itemId;
    if (chosen.itemName) questObj.itemName = chosen.itemName;
    if (chosen.encounterId) questObj.encounterId = chosen.encounterId;
    if (chosen.enemyId) questObj.enemyId = chosen.enemyId;
    if (chosen.enemyName) questObj.enemyName = chosen.enemyName;
    if (chosen.biCanhId) questObj.biCanhId = chosen.biCanhId;
    ensureQuestEncounter(ttApi?.content ?? tt?.content, questObj);
    if (tc && typeof tc === 'object') tc.rerollsUsed = 0;
    return questObj;
  };

  const isBiCanhScoutQuest = (q, ttApi, run) => {
    if (!q || q.type !== 'scout_landmark') return false;
    if (q.biCanhId) return true;
    if (/bí cảnh/i.test(`${q.title ?? ''} ${q.targetPlaceName ?? ''}`)) return true;
    if (q.targetSlotId && ttApi) {
      try {
        const world = getWorld(ttApi, safeState(ttApi));
        const { sl, dd } = getSlotAndPlace(world, q.targetSlotId);
        if ((dd?.loai ?? sl?.loai) === 'bi_canh') return true;
      } catch {}
    }
    return false;
  };

  const syncCommissionProgress = (run) => {
    const nv = run?.nhanVat;
    const tc = ensureThienCoState(run);
    let changed = false;
    if (tc?.navRoute?.targetSlotId) {
      if (run?.viTri === tc.navRoute.targetSlotId) {
        delete tc.navRoute;
        changed = true;
      } else if (run?.viTri && tc.navRoute.fromSlotId !== run.viTri) {
        const nextRoute = computeSafeNavRoute(tt, run, tc.navRoute.targetSlotId, tc.navRoute.targetPlaceName ?? '');
        if (nextRoute) {
          tc.navRoute = nextRoute;
        } else {
          delete tc.navRoute;
        }
        changed = true;
      }
    }
    const tbNav = run?.modData?.nam_viet?.tangBaoDo;
    if (tbNav?.navRoute?.targetSlotId) {
      if (run?.viTri === tbNav.navRoute.targetSlotId) {
        delete tbNav.navRoute;
        changed = true;
      } else if (run?.viTri && tbNav.navRoute.fromSlotId !== run.viTri) {
        const nextRoute = computeSafeNavRoute(tt, run, tbNav.navRoute.targetSlotId, tbNav.navRoute.targetPlaceName ?? '');
        if (nextRoute) {
          tbNav.navRoute = nextRoute;
        } else {
          delete tbNav.navRoute;
        }
        changed = true;
      }
    }
    if (!nv || !tc?.activeQuest) return changed;
    const q = tc.activeQuest;

    if ((q.type === 'collect_specialty' || q.type === 'deliver_consumable') && q.itemId) {
      const count = nv.tuiDo?.[q.itemId] ?? 0;
      const nextProg = Math.min(q.required, count);
      const nextReady = count >= q.required;
      if (q.progress !== nextProg || q.readyToTurnIn !== nextReady) {
        q.progress = nextProg;
        q.readyToTurnIn = nextReady;
        changed = true;
      }
    } else if ((q.type === 'sea_courier' || q.type === 'scout_landmark') && q.targetSlotId) {
      const needsBiCanh = q.type === 'scout_landmark' && isBiCanhScoutQuest(q, tt, run);
      if (needsBiCanh && run.viTri === q.targetSlotId && !q.exploredDone) {
        const rt = run.realmTrip;
        if (rt && Array.isArray(rt.zones) && rt.zones.some((z) => z?.done)) {
          q.exploredDone = true;
          changed = true;
        }
      }
      if (run.viTri === q.targetSlotId && !q.readyToTurnIn && (!needsBiCanh || q.exploredDone)) {
        q.progress = q.required;
        q.readyToTurnIn = true;
        changed = true;
        const msg = q.type === 'sea_courier'
          ? `[Thiên Cơ Lệnh] Đã đưa mật thư tới ${q.targetPlaceName}! Có thể giao nộp ủy thác cho ${TRACK_C_CONFIG.thienCoLenh.npcName}.`
          : `[Thiên Cơ Lệnh] Đã thăm dò ${q.targetPlaceName}! Có thể quay về báo cáo ${TRACK_C_CONFIG.thienCoLenh.npcName}.`;
        addJournal(run, msg);
      }
    } else if (q.type === 'slay_beast' || q.type === 'escort_caravan') {
      const nextReady = q.progress >= q.required;
      if (q.readyToTurnIn !== nextReady) {
        q.readyToTurnIn = nextReady;
        changed = true;
      }
    }
    return changed;
  };

  const addFixedTuViSafely = (nv, rawAmount) => {
    if (!nv || typeof nv.tuVi !== 'number') return 0;
    const add = Math.max(0, Number(rawAmount) || 0);
    if (add <= 0) return 0;
    const cg = Math.max(0, Math.floor(nv.canhGioi ?? 0));
    const tcg = Math.max(0, Math.floor(nv.tieuCanhGioi ?? 0));
    const tuViCanFn = tt?.core?.['core/kernel/realms']?.tuViCan;
    const perSubFallback = tt?.core?.['core/kernel/realms']?.canhGioi?.(cg)?.tuViMoiTieu
      ?? ([20, 40, 130, 800, 2000, 4000, 12000, 32000, 80000][cg] ?? 20);
    const cap = typeof tuViCanFn === 'function'
      ? tuViCanFn(cg, tcg)
      : Math.round(perSubFallback * (1 + 0.35 * tcg));
    const before = Math.max(0, Number(nv.tuVi) || 0);
    if (before >= cap) return 0;
    const next = Math.min(cap, Math.round((before + add) * 10) / 10);
    nv.tuVi = next;
    return Math.round((next - before) * 10) / 10;
  };

  const resolveTowerFloorInternal = (run, rawFloor, victory) => {
    const nv = run?.nhanVat;
    if (!run || !nv) return false;
    const ht = ensureTowerState(run);
    const floorNum = Number(rawFloor ?? ht.pendingFloor ?? 0);
    const won = Boolean(victory);
    delete ht.pendingFloor;

    if (!won || !floorNum || floorNum !== ht.highestFloor + 1) {
      if (ht.passConsumedFloor && ht.passConsumedFloor === floorNum) {
        addBagItem(nv, TRACK_C_CONFIG.tower.passItemId, 1);
        addJournal(run, `[Cửu Trùng Huyền Tháp] Khiêu chiến Tầng ${floorNum} chưa thành, đã hoàn trả 1 Phá Ải Lệnh.`);
      } else if (floorNum) {
        addJournal(run, `[Cửu Trùng Huyền Tháp] Khiêu chiến Tầng ${floorNum} thất bại.`);
      }
      delete ht.passConsumedFloor;
      return false;
    }

    delete ht.passConsumedFloor;
    const fDef = generateTowerFloor(floorNum);
    if (!ht.clearedFloors.includes(floorNum)) {
      ht.clearedFloors.push(floorNum);
      ht.clearedFloors.sort((a, b) => a - b);
    }
    ht.highestFloor = Math.max(ht.highestFloor, floorNum);
    ht.firstClears[String(floorNum)] = {
      year: Number(run.nam ?? 0),
      realm: Math.floor(nv.canhGioi ?? 0),
      title: fDef.clearTitle ?? fDef.name,
    };
    if (fDef.clearTitle && !ht.titles.includes(fDef.clearTitle)) {
      ht.titles.push(fDef.clearTitle);
    }

    addBagItem(nv, TRACK_C_CONFIG.tower.crystalItemId, fDef.crystal);
    nv.linhThach = (nv.linhThach ?? 0) + fDef.lt;
    addFixedTuViSafely(nv, fDef.tuVi);

    const titleNote = fDef.clearTitle ? ` Đạt danh hiệu "${fDef.clearTitle}"!` : '';
    addJournal(
      run,
      `[Cửu Trùng Huyền Tháp] Vượt ${fDef.name}!${titleNote} Nhận +${fDef.crystal} Huyền Tháp Tinh Thạch, +${fDef.lt.toLocaleString('vi-VN')} Linh Thạch, +${fDef.tuVi} Tu Vi.`
    );
    return true;
  };

  const registerActions = (mod) => {
    if (typeof mod?.addAction !== 'function') return;

    // -----------------------------------------------------------------
    // 1. Cửu Trùng Huyền Tháp
    // -----------------------------------------------------------------
    mod.addAction('huyen_thap_challenge', (ctx, args, helper) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      if (run.active || run.tran) return 'khong_tick';

      const ht = ensureTowerState(run);
      const nextFloor = ht.highestFloor + 1;
      const reqFloor = Math.max(1, Math.floor(Number(args?.floor ?? nextFloor)));
      if (reqFloor !== nextFloor) {
        if (reqFloor <= ht.highestFloor) {
          addJournal(run, `[Cửu Trùng Huyền Tháp] Không thể đánh lại Tầng ${reqFloor}; tầng kế tiếp là Tầng ${nextFloor}.`);
        } else {
          addJournal(run, `[Cửu Trùng Huyền Tháp] Cần vượt Tầng ${nextFloor} trước khi khiêu chiến Tầng ${reqFloor}.`);
        }
        return 'khong_tick';
      }

      const fDef = generateTowerFloor(nextFloor);
      if (fDef.requirePass) {
        const passId = TRACK_C_CONFIG.tower.passItemId;
        if (!consumeBagItem(nv, passId, 1)) {
          addJournal(run, `[Cửu Trùng Huyền Tháp] Khiêu chiến tầng Thủ Lĩnh Tầng ${nextFloor} cần có 1 Phá Ải Lệnh.`);
          return 'khong_tick';
        }
        ht.passConsumedFloor = nextFloor;
      } else {
        delete ht.passConsumedFloor;
      }

      ht.pendingFloor = nextFloor;
      ht.totalRuns += 1;

      const chieuMap = ctx?.content?.chieu;
      const validSkills = fDef.skills.filter((sid) => !chieuMap?.has || chieuMap.has(sid));
      if (!validSkills.length) validSkills.push('chieu.nam_viet_nam_quoc_son_ha_kiem');

      if (ctx?.content?.enemies?.set) {
        ctx.content.enemies.set(fDef.enemyId, {
          id: fDef.enemyId,
          ten: fDef.enemyName,
          loai: 'tu_si',
          muc: 'thuong',
          canh_gioi: fDef.enemyCg,
          tieu_canh_gioi: fDef.tieuCg - 1,
          he_so_suc: {
            khi_huyet: Number((fDef.arch.roleHp * fDef.tierMult.hp * fDef.endlessHpSp * fDef.cgHpMult).toFixed(3)),
            sat_thuong: Number((fDef.arch.roleSp * fDef.tierMult.sp * fDef.endlessHpSp * fDef.cgSpMult).toFixed(3)),
            phong_ngu: Number((fDef.arch.roleThu * fDef.tierMult.thu * fDef.endlessTdThu * fDef.cgGuardMult).toFixed(3)),
          },
          he: [...fDef.arch.he],
          chieu: validSkills,
          than_phap: Math.round(10 + fDef.enemyCg * 3 + (fDef.isBoss ? 4 : (fDef.isElite ? 2 : 0))),
          mo_ta: `Thủ hộ ${fDef.name} tại Cửu Trùng Huyền Tháp Vô Tận.`,
          roi: [],
        });
      }

      if (ctx?.content?.encounters?.set) {
        ctx.content.encounters.set(fDef.encounterId, {
          id: fDef.encounterId,
          kind: 'su_kien',
          weight: 0,
          ten: fDef.name,
          tags: { noi: ['bi_canh'], bi_canh: ['nam_viet_huyen_thap'] },
          text: `Ngươi bước vào ${fDef.name}. ${fDef.enemyName} (${getRealmName(tt, fDef.enemyCg)} · Tầng ${fDef.tieuCg}) hiện thân chắn lối!`,
          choices: [
            {
              text: `Khiêu chiến ${fDef.enemyName}`,
              effects: [
                { combat: fDef.enemyId, muc: 'thuong' },
                { log: `${fDef.enemyName} gục ngã, thông đạo hướng tầng trên đã mở.`, if: 'won' },
              ],
            },
            {
              text: 'Thu liễm khí tức, tạm lui khỏi tầng tháp',
              effects: [
                { log: `Ngươi tạm lui khỏi ${fDef.name} để chỉnh đốn chân nguyên.` },
              ],
            },
          ],
        });
      }

      if (ctx?.content?.encounters?.has?.(fDef.encounterId) && typeof helper?.openEncounter === 'function') {
        helper.openEncounter(fDef.encounterId);
      } else {
        addJournal(run, `[Cửu Trùng Huyền Tháp] Không thể mở trận chiến ${fDef.name}.`);
      }
      return 'khong_tick';
    });

    mod.addAction('huyen_thap_resolve', (ctx, args) => {
      const run = ctx?.run;
      const ht = run?.modData?.nam_viet?.huyenThap;
      resolveTowerFloorInternal(run, args?.floor ?? ht?.pendingFloor ?? 0, Boolean(args?.victory));
      return 'khong_tick';
    });

    mod.addAction('huyen_thap_exchange', (ctx, args) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      if (!nv.tuiDo || typeof nv.tuiDo !== 'object') nv.tuiDo = {};
      const ht = ensureTowerState(run);
      if (!ht) return 'khong_tick';
      const shopId = args?.shopId ?? args?.id;
      const entry = TRACK_C_CONFIG.tower.shop.find((s) => s.id === shopId);
      if (!entry) return 'khong_tick';
      const highestFloor = Math.max(0, Math.floor(Number(ht.highestFloor ?? 0)) || 0);
      const minFloor = Math.max(1, Math.floor(Number(entry.minFloor ?? 1)) || 1);
      if (highestFloor < minFloor) {
        addJournal(run, `[Huyền Tháp Bảo Khố] Cần vượt Tầng ${minFloor} mới mở đổi ${entry.name}.`);
        return 'khong_tick';
      }
      if (!ht.shopBought || typeof ht.shopBought !== 'object') ht.shopBought = {};
      if (entry.limitPerRun && (ht.shopBought[entry.id] ?? 0) >= entry.limitPerRun) {
        addJournal(run, `[Huyền Tháp Bảo Khố] ${entry.name} chỉ được đổi ${entry.limitPerRun} lần mỗi kiếp.`);
        return 'khong_tick';
      }
      const cost = Math.max(1, Math.floor(Number(entry.cost ?? 0)) || 0);
      if (!consumeBagItem(nv, TRACK_C_CONFIG.tower.crystalItemId, cost)) {
        addJournal(run, `[Huyền Tháp Bảo Khố] Không đủ ${cost} Huyền Tháp Tinh Thạch.`);
        return 'khong_tick';
      }
      if (entry.itemId) {
        addBagItem(nv, entry.itemId, entry.qty ?? 1);
      }
      const playerCg = Math.max(0, Math.min(8, Math.floor(Number(nv.canhGioi ?? 0)) || 0));
      const dynLt = entry.dynamicLt
        ? Math.max(400, Math.round(((typeof THIEN_CO_BASE_LT !== 'undefined' ? THIEN_CO_BASE_LT[playerCg] : null) ?? ([10, 32, 100, 300, 750, 2000, 7500, 20000, 48000][playerCg] ?? 10)) * 1.5))
        : 0;
      const grantLt = dynLt || entry.linhThach || 0;
      const displayName = entry.dynamicLt ? `Túi ${grantLt.toLocaleString('vi-VN')} Linh Thạch` : entry.name;
      if (grantLt) {
        nv.linhThach = (nv.linhThach ?? 0) + grantLt;
      }
      ht.shopBought[entry.id] = (ht.shopBought[entry.id] ?? 0) + 1;
      addJournal(run, `[Huyền Tháp Bảo Khố] Đã đổi ${displayName} với giá ${cost} Huyền Tháp Tinh Thạch.`);
      return 'khong_tick';
    });

    // -----------------------------------------------------------------
    // 2. Thiên Cơ Lệnh (Dã Lão — Mục Dã Lão Nhân)
    // -----------------------------------------------------------------
    mod.addAction('thien_co_accept', (ctx) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      const tc = ensureThienCoState(run);
      if (tc.activeQuest) {
        syncCommissionProgress(run);
        addJournal(run, `[Thiên Cơ Lệnh] Đang nhận ủy thác: ${tc.activeQuest.title}.`);
        return 'khong_tick';
      }
      delete tc.navRoute;
      tc.rerollsUsed = 0;
      tc.activeQuest = pickCommission(nv, tc, run, tt);
      tc.rerollsUsed = 0;
      syncCommissionProgress(run);
      addJournal(run, `[${TRACK_C_CONFIG.thienCoLenh.npcName}] Tiếp nhận Thiên Cơ Lệnh: "${tc.activeQuest.title}" — ${tc.activeQuest.desc}`);
      return 'khong_tick';
    });

    mod.addAction('thien_co_navigate', (ctx, args) => {
      const run = ctx?.run;
      if (!run) return 'khong_tick';
      const tc = ensureThienCoState(run);
      const q = tc?.activeQuest;
      const targetSlotId = args?.targetSlotId ?? q?.targetSlotId;
      if (!targetSlotId) return 'khong_tick';
      const destPlaceName = args?.targetPlaceName || (targetSlotId === q?.targetSlotId ? (q?.targetPlaceName ?? '') : '');
      const route = computeSafeNavRoute(tt, run, targetSlotId, destPlaceName);
      if (route) {
        tc.navRoute = route;
        addJournal(run, `[Thiên Cơ Lệnh] Đã chỉ đường an toàn tới ${route.targetPlaceName} (${route.path.length} chặng).`);
      } else {
        addJournal(run, `[Thiên Cơ Lệnh] Chưa thể chỉ đường tới ${destPlaceName || targetSlotId} (bị chặn bởi tuyến biển hoặc cấm địa).`);
      }
      return 'khong_tick';
    });

    mod.addAction('thien_co_clear_nav', (ctx) => {
      const run = ctx?.run;
      if (!run) return 'khong_tick';
      const tc = ensureThienCoState(run);
      if (tc) delete tc.navRoute;
      return 'khong_tick';
    });

    mod.addAction('thien_co_fight', (ctx, _args, helper) => {
      const run = ctx?.run;
      if (!run || run.active || run.tran) return 'khong_tick';
      const tc = ensureThienCoState(run);
      const q = tc?.activeQuest;
      if (!q || (q.type !== 'slay_beast' && q.type !== 'escort_caravan') || q.readyToTurnIn) return 'khong_tick';
      if (q.targetSlotId && run.viTri !== q.targetSlotId) {
        addJournal(run, `[Thiên Cơ Lệnh] Cần tới ${q.targetPlaceName} để trảm yêu.`);
        return 'khong_tick';
      }
      ensureQuestEncounter(ctx?.content ?? tt?.content, q);
      if (q.encounterId && (ctx?.content?.encounters?.has?.(q.encounterId) || tt?.content?.encounters?.has?.(q.encounterId)) && typeof helper?.openEncounter === 'function') {
        helper.openEncounter(q.encounterId);
      } else {
        addJournal(run, `[Thiên Cơ Lệnh] Đã chuẩn bị giao chiến ${q.enemyName} (đang chờ encounter ${q.encounterId}).`);
      }
      return 'khong_tick';
    });

    mod.addAction('thien_co_mark_slay', (ctx, args) => {
      const run = ctx?.run;
      if (!run) return 'khong_tick';
      const tc = ensureThienCoState(run);
      const q = tc?.activeQuest;
      if (!q || (q.type !== 'slay_beast' && q.type !== 'escort_caravan')) return 'khong_tick';
      const inc = Math.max(1, Number(args?.count ?? 1));
      q.progress = Math.min(q.required, (q.progress ?? 0) + inc);
      if (q.progress >= q.required) q.readyToTurnIn = true;
      addJournal(run, `[Thiên Cơ Lệnh] Đã trảm ${q.enemyName || 'yêu thú'} (${q.progress}/${q.required}).`);
      return 'khong_tick';
    });

    mod.addAction('thien_co_sync', (ctx) => {
      if (ctx?.run) syncCommissionProgress(ctx.run);
      return 'khong_tick';
    });

    mod.addAction('thien_co_open_native', (ctx, _args, helper) => {
      const r = ctx?.run;
      if (!r || !r.nhanVat || r.active || r.tran) return 'khong_tick';
      try {
        syncCommissionProgress(r);
        if (typeof helper?.openEncounter === 'function') {
          tt.__nvOpeningMucDa = true;
          try {
            const ok = helper.openEncounter('ev.nam_viet_muc_da_lao_nhan');
            if (ok && r.active) {
              r.active.done = false;
              r.active.stay = true;
            }
          } finally {
            tt.__nvOpeningMucDa = false;
          }
        }
      } catch (err) {
        console.warn('[nam_viet] thien_co_open_native error:', err);
      }
      return 'khong_tick';
    });

    mod.addAction('thien_co_abandon', (ctx) => {
      const run = ctx?.run;
      if (!run) return 'khong_tick';
      const tc = ensureThienCoState(run);
      if (!tc.activeQuest) return 'khong_tick';
      const oldTitle = tc.activeQuest.title;
      recordRecentQuest(tc, tc.activeQuest.key);
      delete tc.activeQuest;
      delete tc.navRoute;
      tc.rerollsUsed = 0;
      tc.streak = 0;
      addJournal(run, `[Thiên Cơ Lệnh] Đã hủy ủy thác "${oldTitle}". Chuỗi liên hoàn về 0 (giữ nguyên mốc đã nhận).`);
      return 'khong_tick';
    });

    mod.addAction('thien_co_reroll', (ctx) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      const tc = ensureThienCoState(run);
      if (!tc.activeQuest) {
        delete tc.navRoute;
        tc.rerollsUsed = 0;
        tc.activeQuest = pickCommission(nv, tc, run, tt);
        tc.rerollsUsed = 0;
        syncCommissionProgress(run);
        addJournal(run, `[${TRACK_C_CONFIG.thienCoLenh.npcName}] Tiếp nhận ủy thác mới: "${tc.activeQuest.title}".`);
        return 'khong_tick';
      }
      const curReroll = Math.max(0, Math.floor(tc.activeQuest.rerollCount ?? tc.rerollsUsed ?? 0));
      if (curReroll >= 3) {
        addJournal(run, `[Thiên Cơ Lệnh] Đã hết lượt đổi cho nhiệm vụ hiện tại (0/3).`);
        return 'khong_tick';
      }
      const ltCost = computeThienCoRerollCost(nv, tc, tc.activeQuest);
      if ((nv.linhThach ?? 0) < ltCost) {
        addJournal(run, `[Thiên Cơ Lệnh] Cần ${ltCost} Linh Thạch để đổi nhiệm vụ.`);
        return 'khong_tick';
      }
      nv.linhThach -= ltCost;
      const oldKey = tc.activeQuest.key;
      recordRecentQuest(tc, oldKey);
      let nextQ = pickCommission(nv, tc, run, tt);
      for (let i = 0; i < 4 && nextQ.key === oldKey; i++) {
        nextQ = pickCommission(nv, tc, run, tt);
      }
      nextQ.rerollCount = curReroll + 1;
      tc.rerollsUsed = nextQ.rerollCount;
      delete tc.navRoute;
      tc.activeQuest = nextQ;
      syncCommissionProgress(run);
      addJournal(run, `[Thiên Cơ Lệnh] Đã tiêu hao ${ltCost} Linh Thạch đổi sang nhiệm vụ "${nextQ.title}" (còn ${3 - nextQ.rerollCount}/3 lượt đổi).`);
      return 'khong_tick';
    });

    mod.addAction('mat_tich_craft', (ctx, args) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      const cfg = TRACK_C_CONFIG.matTichRecipes;
      const rec = cfg.recipes.find((r) => r.tqId === args?.tqId || r.mtId === args?.mtId);
      if (!rec) return 'khong_tick';
      if ((nv.tuiDo?.[rec.tqId] ?? 0) < 1) {
        addJournal(run, `[Lĩnh Ngộ Mật Tịch] Không có Tàn Quyển: ${rec.name} trong túi.`);
        return 'khong_tick';
      }
      if ((nv.tuiDo?.[cfg.teaItemId] ?? 0) < 1) {
        addJournal(run, `[Lĩnh Ngộ Mật Tịch] Cần 1 ${cfg.teaItemName} để lĩnh ngộ ${rec.name}.`);
        return 'khong_tick';
      }
      consumeBagItem(nv, rec.tqId, 1);
      consumeBagItem(nv, cfg.teaItemId, 1);
      addBagItem(nv, rec.mtId, 1);
      addJournal(run, `[Lĩnh Ngộ Mật Tịch] Dùng ${cfg.teaItemName} lĩnh ngộ thành công ${rec.name}!`);
      return 'khong_tick';
    });

    mod.addAction('thien_co_complete', (ctx, args) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      const tc = ensureThienCoState(run);
      const q = tc.activeQuest;
      if (!q) return 'khong_tick';

      syncCommissionProgress(run);
      if (!q.readyToTurnIn) {
        addJournal(run, `[Thiên Cơ Lệnh] Ủy thác "${q.title}" chưa hoàn thành.`);
        return 'khong_tick';
      }
      if ((q.type === 'collect_specialty' || q.type === 'deliver_consumable') && q.itemId) {
        if (!consumeBagItem(nv, q.itemId, q.qty ?? 1)) {
          addJournal(run, `[Thiên Cơ Lệnh] Không đủ ${q.qty} ${q.itemName || q.itemId} trong túi.`);
          return 'khong_tick';
        }
      }

      tc.streak += 1;
      tc.totalCompleted += 1;
      tc.historyCount += 1;
      tc.rerollsUsed = 0;
      delete tc.activeQuest;
      delete tc.navRoute;

      const ltGain = q.ltReward ?? 500;
      const expGain = q.expReward ?? 150;
      nv.linhThach = (nv.linhThach ?? 0) + ltGain;
      const actualExp = addFixedTuViSafely(nv, expGain);
      const cgCur = Math.max(0, Math.floor(nv?.canhGioi ?? 0));
      const tcgCur = Math.max(0, Math.floor(nv?.tieuCanhGioi ?? 0));
      const tvFn = tt?.core?.['core/kernel/realms']?.tuViCan;
      const tvFb = tt?.core?.['core/kernel/realms']?.canhGioi?.(cgCur)?.tuViMoiTieu
        ?? ([20, 40, 130, 800, 2000, 4000, 12000, 32000, 80000][cgCur] ?? 20);
      const tvCapNow = Math.max(1, Number(typeof tvFn === 'function' ? tvFn(cgCur, tcgCur) : Math.round(tvFb * (1 + 0.35 * tcgCur))) || 20);
      const tvPctStr = ((expGain / tvCapNow) * 100).toFixed(1);

      const fmtTok = (itemId) => {
        const it = tt?.content?.items?.get?.(itemId);
        if (!it?.ten) return itemId;
        const gMap = { pham: 1, hoang: 2, huyen: 3, dia: 4, thien: 5, linh: 6, tien: 7, thanh: 8, than: 9 };
        let gIdx = 1;
        const pc = it.pham_cap;
        if (typeof pc === 'number' && Number.isFinite(pc)) gIdx = Math.max(1, Math.min(9, Math.round(pc)));
        else if (typeof pc === 'string' && gMap[pc.toLowerCase()]) gIdx = gMap[pc.toLowerCase()];
        return '\ue000' + String.fromCharCode(57360 + gIdx) + it.ten + '\ue001';
      };

      const rewardTokens = [];
      if (q.type === 'slay_beast' || q.type === 'escort_caravan') {
        const enDef = q.enemyId ? tt?.content?.enemies?.get?.(q.enemyId) : null;
        const enIdStr = String(q.enemyId ?? '').toLowerCase();
        const isElite = enIdStr.includes('elite_tcl') || enIdStr.includes('tinh_anh') || String(enDef?.muc ?? '').toLowerCase() === 'tinh_anh';
        const dropChance = isElite ? 0.40 : 0.20;
        if (Math.random() < dropChance) {
          addBagItem(nv, TRACK_C_CONFIG.thienCoLenh.tokenItemId, 1);
          rewardTokens.push(`Nhặt thêm 1× ${fmtTok(TRACK_C_CONFIG.thienCoLenh.tokenItemId)}`);
        }
      }

      const cycleLen = TRACK_C_CONFIG.thienCoLenh.cycleLength;
      const cyclePos = ((tc.streak - 1) % cycleLen) + 1;
      if (cyclePos === 1 && tc.streak > 1) {
        tc.cycleCount += 1;
        tc.milestonesClaimed = [];
      }

      let milestoneMsg = '';
      const milestoneRichParts = [];
      const isMajorMilestone = TRACK_C_CONFIG.thienCoLenh.milestones.includes(cyclePos);
      const alreadyClaimedMajor = tc.milestonesClaimed.includes(cyclePos);
      if (isMajorMilestone && !alreadyClaimedMajor) {
        tc.milestonesClaimed.push(cyclePos);
        const reward = TRACK_C_CONFIG.thienCoLenh.milestoneRewards?.[cyclePos];
        if (reward) {
          for (const it of (reward.items ?? [])) {
            const qty = it.qty ?? 1;
            addBagItem(nv, it.id, qty);
            milestoneRichParts.push(`${qty > 1 ? `${qty}× ` : ''}${fmtTok(it.id)}`);
          }
          let bonusText = '';
          if (Array.isArray(reward.randomBonusPool) && reward.randomBonusPool.length) {
            const bonus = reward.randomBonusPool[Math.floor(Math.random() * reward.randomBonusPool.length)];
            if (bonus?.id) {
              const bq = bonus.qty ?? 1;
              addBagItem(nv, bonus.id, bq);
              bonusText = ` [Thưởng thêm: ${bq}x ${bonus.name || bonus.id}]`;
              milestoneRichParts.push(`${bq > 1 ? `${bq}× ` : ''}${fmtTok(bonus.id)}`);
            }
          }
          const msLt = computeMajorMilestoneLt(cyclePos, reward, cgCur);
          if (msLt > 0) {
            nv.linhThach = (nv.linhThach ?? 0) + msLt;
            milestoneRichParts.unshift(`+${msLt.toLocaleString('vi-VN')} linh thạch`);
          }
          if (reward.title) {
            if (!Array.isArray(tc.titles)) tc.titles = [];
            if (!tc.titles.includes(reward.title)) tc.titles.push(reward.title);
          }
          milestoneMsg += ` Đạt đại mốc chuỗi ${tc.streak} (${cyclePos}/${cycleLen}) — nhận ${reward.label} (+${msLt} Linh Thạch)!${bonusText}`;
        }
      }
      if (!isMajorMilestone && !alreadyClaimedMajor && cyclePos % 50 === 0) {
        const m50 = TRACK_C_CONFIG.thienCoLenh.minorMilestones?.every50;
        if (m50) {
          const mLt = computeMinorMilestoneLt('every50', cgCur);
          addBagItem(nv, m50.itemId, m50.qty ?? 1);
          nv.linhThach = (nv.linhThach ?? 0) + mLt;
          milestoneRichParts.push(`+${mLt.toLocaleString('vi-VN')} linh thạch`, `${(m50.qty ?? 1) > 1 ? `${m50.qty}× ` : ''}${fmtTok(m50.itemId)}`);
          milestoneMsg += ` Đạt mốc phụ ${tc.streak} (bội 50) — nhận ${m50.label} (+${mLt} Linh Thạch)!`;
        }
      } else if (!isMajorMilestone && !alreadyClaimedMajor && cyclePos % 10 === 0) {
        const m10 = TRACK_C_CONFIG.thienCoLenh.minorMilestones?.every10;
        if (m10) {
          const mLt = computeMinorMilestoneLt('every10', cgCur);
          addBagItem(nv, m10.itemId, m10.qty ?? 1);
          nv.linhThach = (nv.linhThach ?? 0) + mLt;
          milestoneRichParts.push(`+${mLt.toLocaleString('vi-VN')} linh thạch`, `${(m10.qty ?? 1) > 1 ? `${m10.qty}× ` : ''}${fmtTok(m10.itemId)}`);
          milestoneMsg += ` Đạt mốc phụ ${tc.streak} (bội 10) — nhận ${m10.label} (+${mLt} Linh Thạch)!`;
        }
      }

      let nextMsg = '';
      if (args?.autoAcceptNext) {
        tc.activeQuest = pickCommission(nv, tc, run, tt);
        tc.rerollsUsed = 0;
        syncCommissionProgress(run);
        nextMsg = ` Ủy thác mới: "${tc.activeQuest.title}".`;
      }
      {
        const compMsg = `[${TRACK_C_CONFIG.thienCoLenh.npcName}] Hoàn thành "${q.title}"! Nhận ${ltGain} Linh Thạch (Chuỗi: ${tc.streak}).${milestoneMsg}${nextMsg}`;
        const namCur = Number.isFinite(run.nam) ? run.nam : 0;
        if (!Array.isArray(run.log)) run.log = [];
        run.log.push({ nam: namCur, text: compMsg });
        if (run.log.length > 200) run.log.splice(0, run.log.length - 200);
        if (Array.isArray(run.nhatKy)) run.nhatKy.push({ nam: namCur, text: compMsg });
      }
      {
        const lines = [
          `Hoàn thành «${q.title}» (chuỗi ${tc.streak})`,
          `Thưởng: +${ltGain.toLocaleString('vi-VN')} linh thạch · +${(actualExp || expGain).toLocaleString('vi-VN')} tu vi (${tvPctStr}%).`,
        ];
        if (rewardTokens.length) lines.push(rewardTokens.join(' · ') + '.');
        if (milestoneRichParts.length) lines.push(`Quà mốc: ${milestoneRichParts.join(', ')}.`);
        const tbMsg = lines.join('\n');
        tc.pendingCompleteMsg = lines;
        if (!run.tran) {
          run.thongBao = run.thongBao ? `${run.thongBao}\n\n${tbMsg}` : tbMsg;
        }
      }
      return 'khong_tick';
    });

    // -----------------------------------------------------------------
    // 3. Sơn Hà Tàng Bảo Đồ (khai quật qua modAction, KHÔNG dùng nút Dùng trong túi)
    // -----------------------------------------------------------------
    mod.addAction('tang_bao_do_assemble', (ctx, args) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      const frags = TRACK_C_CONFIG.treasureMap.fragmentItemIds;
      const regFrags = TRACK_C_CONFIG.treasureMap.regionalFragmentItemIds ?? [];
      const hasMain = frags.every((id) => (nv.tuiDo?.[id] ?? 0) >= 1);
      const hasReg = regFrags.length > 0 && regFrags.every((id) => (nv.tuiDo?.[id] ?? 0) >= 1);
      const soCount = (nv.tuiDo?.['item.nam_viet_tan_do_pham_pham'] ?? 0) + (nv.tuiDo?.['item.nam_viet_son_ha_bao_do_so'] ?? 0);
      const trungCount = (nv.tuiDo?.['item.nam_viet_son_ha_bao_do_hoan_chinh'] ?? 0) + (nv.tuiDo?.['item.nam_viet_son_ha_bao_do_trung'] ?? 0);

      let outMapId = TRACK_C_CONFIG.treasureMap.fullMapItemId;
      let outLabel = 'Sơn Hà Tàng Bảo Đồ Hoàn Chỉnh (Trung)';
      const mode = args?.mode;

      if (mode === 'upgrade_cao' || (!hasMain && !hasReg && trungCount >= 3)) {
        if (trungCount < 3) {
          addJournal(run, '[Sơn Hà Tàng Bảo Đồ] Cần 3 bản đồ bậc Trung để hợp thành 1 Thượng Cổ Bí Đồ (Cao).');
          return 'khong_tick';
        }
        let need = 3;
        for (const id of ['item.nam_viet_son_ha_bao_do_hoan_chinh', 'item.nam_viet_son_ha_bao_do_trung']) {
          const have = nv.tuiDo?.[id] ?? 0;
          const take = Math.min(need, have);
          if (take > 0) { consumeBagItem(nv, id, take); need -= take; }
        }
        outMapId = 'item.nam_viet_thuong_co_bi_do';
        outLabel = 'Thượng Cổ Bí Đồ (Cao)';
      } else if (mode === 'so_to_trung' || (!hasMain && !hasReg && soCount >= 3)) {
        if (soCount < 3) {
          addJournal(run, '[Sơn Hà Tàng Bảo Đồ] Cần 3 bản đồ bậc Sơ để hợp thành 1 Sơn Hà Tàng Bảo Đồ (Trung).');
          return 'khong_tick';
        }
        let need = 3;
        for (const id of ['item.nam_viet_tan_do_pham_pham', 'item.nam_viet_son_ha_bao_do_so']) {
          const have = nv.tuiDo?.[id] ?? 0;
          const take = Math.min(need, have);
          if (take > 0) { consumeBagItem(nv, id, take); need -= take; }
        }
        outMapId = 'item.nam_viet_son_ha_bao_do_hoan_chinh';
        outLabel = 'Sơn Hà Tàng Bảo Đồ Hoàn Chỉnh (Trung)';
      } else if (hasMain || hasReg) {
        for (const id of (hasMain ? frags : regFrags)) consumeBagItem(nv, id, 1);
        outMapId = hasMain ? 'item.nam_viet_son_ha_bao_do_so' : TRACK_C_CONFIG.treasureMap.fullMapItemId;
        outLabel = hasMain ? 'Sơn Hà Tàng Bảo Đồ (Sơ)' : 'Sơn Hà Tàng Bảo Đồ Hoàn Chỉnh (Trung)';
      } else {
        addJournal(run, '[Sơn Hà Tàng Bảo Đồ] Cần đủ 4 mảnh Bích Họa (bậc Sơ), 3 Cổ Đồ vùng (bậc Trung), hoặc 3 bản đồ Trung để nâng lên Thượng Cổ Bí Đồ (Cao).');
        return 'khong_tick';
      }

      addBagItem(nv, outMapId, 1);
      const tb = ensureTreasureState(run);
      if (!tb.activeTarget) {
        const tier = resolveMapTier(outMapId, nv);
        tb.activeTarget = pickDigSite(nv, tier);
        tb.activeTarget.mapItemId = outMapId;
        tb.activeTarget.tier = tier;
      }
      addJournal(run, `[Sơn Hà Tàng Bảo Đồ] Đã ghép thành công ${outLabel}! Điểm chỉ dẫn: ${tb.activeTarget.placeName}.`);
      return 'khong_tick';
    });

    mod.addAction('tang_bao_do_locate', (ctx, args) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      const tb = ensureTreasureState(run);
      const mapIds = TRACK_C_CONFIG.treasureMap.validMapItemIds ?? [TRACK_C_CONFIG.treasureMap.fullMapItemId];
      const reqId = args?.mapItemId && mapIds.includes(args.mapItemId) && (nv.tuiDo?.[args.mapItemId] ?? 0) > 0
        ? args.mapItemId
        : null;
      const ownedMapId = reqId || mapIds.find((id) => (nv.tuiDo?.[id] ?? 0) > 0) || null;
      if (!ownedMapId) {
        addJournal(run, '[Sơn Hà Tàng Bảo Đồ] Chưa có Sơn Hà Tàng Bảo Đồ hoàn chỉnh trong túi.');
        return 'khong_tick';
      }
      if (!tb.activeTarget) {
        const tier = resolveMapTier(ownedMapId, nv);
        tb.activeTarget = pickDigSite(nv, tier);
        tb.activeTarget.mapItemId = ownedMapId;
        tb.activeTarget.tier = tier;
      }
      addJournal(run, `[Sơn Hà Tàng Bảo Đồ] Tọa độ kho báu hiển lộ tại ${tb.activeTarget.placeName}. Hãy di chuyển tới đó để khai quật.`);
      return 'khong_tick';
    });

    const runTangBaoDoDig = (ctx, args, helper) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      if (run.active || run.tran) return 'khong_tick';

      const alreadyConsumed = Boolean(args?.alreadyConsumed);
      const tb = ensureTreasureState(run);
      const mapIds = TRACK_C_CONFIG.treasureMap.validMapItemIds ?? [TRACK_C_CONFIG.treasureMap.fullMapItemId];
      const argMapId = args?.mapItemId && mapIds.includes(args.mapItemId) ? args.mapItemId : null;
      const targetMapId = tb.activeTarget?.mapItemId && (alreadyConsumed || (nv.tuiDo?.[tb.activeTarget.mapItemId] ?? 0) > 0)
        ? tb.activeTarget.mapItemId
        : null;
      const ownedMapId = (alreadyConsumed && argMapId) || targetMapId || mapIds.find((id) => (nv.tuiDo?.[id] ?? 0) > 0) || null;
      if (!ownedMapId) {
        addJournal(run, '[Sơn Hà Tàng Bảo Đồ] Cần có Sơn Hà Tàng Bảo Đồ hoàn chỉnh để khai quật.');
        return 'khong_tick';
      }
      if (!tb.activeTarget) {
        const tier = resolveMapTier(ownedMapId, nv);
        tb.activeTarget = pickDigSite(nv, tier);
        tb.activeTarget.mapItemId = ownedMapId;
        tb.activeTarget.tier = tier;
        addJournal(run, `[Sơn Hà Tàng Bảo Đồ] Bản đồ chỉ về ${tb.activeTarget.placeName}.`);
        return 'khong_tick';
      }
      if (run.viTri !== tb.activeTarget.slotId) {
        addJournal(run, `[Sơn Hà Tàng Bảo Đồ] Chưa tới đúng vị trí! Cần tới ${tb.activeTarget.placeName}.`);
        return 'khong_tick';
      }

      if (!alreadyConsumed && !consumeBagItem(nv, ownedMapId, 1)) return 'khong_tick';

      const site = tb.activeTarget;
      const branch = rollTreasureOutcome();
      delete tb.activeTarget;
      tb.dugCount += 1;
      tb.lastOutcome = branch;

      const cap = Number(site.cap ?? 4);
      const outcomes = TRACK_C_CONFIG.treasureMap.outcomes;

      const mapTier = resolveMapTier(ownedMapId, nv);
      const siteTier = mapTier || site.tier || (cap >= 6 ? 'cao' : (cap >= 3 ? 'trung' : 'so'));
      if (branch === 'co_mo_tien_nhan') {
        const cfg = outcomes.co_mo_tien_nhan;
        const encId = siteTier === 'cao' ? cfg.encounterCao : (siteTier === 'trung' ? cfg.encounterTrung : cfg.encounterSo);
        if (encId && ctx?.content?.encounters?.has?.(encId) && typeof helper?.openEncounter === 'function') {
          calibrateTreasureEncounter(ctx.content, encId, nv);
          helper.openEncounter(encId);
        } else {
          const lt = Math.round(cfg.baseLt + cap * cfg.ltPerCap);
          nv.linhThach = (nv.linhThach ?? 0) + lt;
          addBagItem(nv, cfg.rewardItemId, 1);
          addJournal(run, `[Tàng Bảo Đồ · Cổ Mộ Tiền Nhân] Khai quật tại ${site.placeName} phát hiện Cổ Mộ! Nhận ${cfg.rewardItemName} và ${lt} Linh Thạch.`);
        }
      } else if (branch === 'linh_mach_an_tang') {
        const cfg = outcomes.linh_mach_an_tang;
        const encId = siteTier === 'cao' ? cfg.encounterCao : (siteTier === 'trung' ? cfg.encounterTrung : cfg.encounterSo);
        if (encId && ctx?.content?.encounters?.has?.(encId) && typeof helper?.openEncounter === 'function') {
          calibrateTreasureEncounter(ctx.content, encId, nv);
          helper.openEncounter(encId);
        } else {
          const tierBaseExp = siteTier === 'cao' ? 60 : (siteTier === 'trung' ? 12 : (cfg.baseExp ?? 2));
          const exp = Math.round(tierBaseExp + cap * cfg.expPerCap);
          addFixedTuViSafely(nv, exp);
          if (typeof nv.sinhLuc === 'number' && typeof nv.sinhLucToiDa === 'number') nv.sinhLuc = nv.sinhLucToiDa;
          if (typeof nv.linhLuc === 'number' && typeof nv.linhLucToiDa === 'number') nv.linhLuc = nv.linhLucToiDa;
          addBagItem(nv, cfg.rewardItemId, 1);
          addJournal(run, `[Tàng Bảo Đồ · Linh Mạch Ẩn Tàng] Khai mở Địa Mạch tại ${site.placeName}! Hồi phục sinh linh, tăng ${exp} tu vi và nhận ${cfg.rewardItemName}.`);
        }
      } else if (branch === 'ho_bao_yeu_tuong') {
        const cfg = outcomes.ho_bao_yeu_tuong;
        const encId = siteTier === 'cao' ? cfg.encounterCao : (siteTier === 'trung' ? cfg.encounterTrung : cfg.encounterSo);
        tb.pendingGuardian = { slotId: site.slotId, placeName: site.placeName, cap, encounterId: encId };
        if (encId && ctx?.content?.encounters?.has?.(encId) && typeof helper?.openEncounter === 'function') {
          calibrateTreasureEncounter(ctx.content, encId, nv);
          helper.openEncounter(encId);
        } else {
          addJournal(run, `[Tàng Bảo Đồ · Hộ Bảo Yêu Tướng] Kinh động Hộ Bảo Yêu Tướng tại ${site.placeName}!`);
        }
      } else if (branch === 'thuong_co_truyen_thua_bia') {
        const cfg = outcomes.thuong_co_truyen_thua_bia;
        const encId = siteTier === 'cao' ? cfg.encounterCao : (siteTier === 'trung' ? cfg.encounterTrung : cfg.encounterSo);
        if (encId && ctx?.content?.encounters?.has?.(encId) && typeof helper?.openEncounter === 'function') {
          calibrateTreasureEncounter(ctx.content, encId, nv);
          helper.openEncounter(encId);
        } else {
          const tierBaseExp = siteTier === 'cao' ? 60 : (siteTier === 'trung' ? 12 : (cfg.baseExp ?? 2));
          const exp = Math.round(tierBaseExp + cap * cfg.expPerCap);
          addFixedTuViSafely(nv, exp);
          addBagItem(nv, cfg.rewardByTier?.[siteTier] ?? cfg.rewardByTier.so, 1);
          addJournal(run, `[Tàng Bảo Đồ · Thượng Cổ Truyền Thừa Bia] Lĩnh ngộ bia đá tại ${site.placeName}! Tăng ${exp} tu vi và nhận ${cfg.rewardItemName}.`);
        }
      } else if (branch === 'linh_thao_di_duoc_vien') {
        const cfg = outcomes.linh_thao_di_duoc_vien;
        const encId = siteTier === 'cao' ? cfg.encounterCao : (siteTier === 'trung' ? cfg.encounterTrung : cfg.encounterSo);
        if (encId && ctx?.content?.encounters?.has?.(encId) && typeof helper?.openEncounter === 'function') {
          calibrateTreasureEncounter(ctx.content, encId, nv);
          helper.openEncounter(encId);
        } else {
          const itemId = cfg.rewardByTier?.[siteTier] ?? cfg.rewardByTier.so;
          nv.linhThach = (nv.linhThach ?? 0) + (cfg.baseLt ?? 1200);
          addBagItem(nv, itemId, 2);
          addJournal(run, `[Tàng Bảo Đồ · Linh Thảo Dị Dược Viên] Phát hiện dược viên cổ tại ${site.placeName}, hái được kỳ trân linh dược (+${cfg.baseLt ?? 1200} LT)!`);
        }
      } else if (branch === 'hac_thi_thuong_nhan') {
        const cfg = outcomes.hac_thi_thuong_nhan;
        const encId = siteTier === 'cao' ? cfg.encounterCao : (siteTier === 'trung' ? cfg.encounterTrung : cfg.encounterSo);
        if (encId && ctx?.content?.encounters?.has?.(encId) && typeof helper?.openEncounter === 'function') {
          calibrateTreasureEncounter(ctx.content, encId, nv);
          helper.openEncounter(encId);
        } else {
          const itemId = cfg.rewardByTier?.[siteTier] ?? cfg.rewardByTier.so;
          const lt = Math.round(cfg.baseLt + cap * cfg.ltPerCap);
          nv.linhThach = (nv.linhThach ?? 0) + lt;
          addBagItem(nv, itemId, 1);
          addJournal(run, `[Tàng Bảo Đồ · Hắc Thị Thương Nhân] Gặp thương nhân thần bí dưới địa cung ${site.placeName}, giao dịch thuận lợi (+${lt} LT)!`);
        }
      } else if (branch === 'co_tran_phong_an') {
        const cfg = outcomes.co_tran_phong_an;
        const encId = siteTier === 'cao' ? cfg.encounterCao : (siteTier === 'trung' ? cfg.encounterTrung : cfg.encounterSo);
        if (encId && ctx?.content?.encounters?.has?.(encId) && typeof helper?.openEncounter === 'function') {
          calibrateTreasureEncounter(ctx.content, encId, nv);
          helper.openEncounter(encId);
        } else {
          const lt = Math.round(cfg.baseLt + cap * cfg.ltPerCap);
          nv.linhThach = (nv.linhThach ?? 0) + lt;
          addBagItem(nv, cfg.rewardByTier?.[siteTier] ?? cfg.rewardByTier.so, 1);
          addBagItem(nv, TRACK_C_CONFIG.tower.crystalItemId, cfg.crystalQty ?? 3);
          addJournal(run, `[Tàng Bảo Đồ · Cổ Trận Phong Ấn] Phá giải cổ trận tại ${site.placeName}, thu được ${cfg.rewardItemName}, ${cfg.crystalQty ?? 3} Huyền Tháp Tinh Thạch và ${lt} LT!`);
        }
      } else {
        const cfg = outcomes.tan_hon_tien_boi;
        const encId = siteTier === 'cao' ? cfg.encounterCao : (siteTier === 'trung' ? cfg.encounterTrung : cfg.encounterSo);
        if (encId && ctx?.content?.encounters?.has?.(encId) && typeof helper?.openEncounter === 'function') {
          calibrateTreasureEncounter(ctx.content, encId, nv);
          helper.openEncounter(encId);
        } else {
          const tierBaseExp = siteTier === 'cao' ? 60 : (siteTier === 'trung' ? 12 : (cfg.baseExp ?? 2));
          const exp = Math.round(tierBaseExp + cap * cfg.expPerCap);
          addFixedTuViSafely(nv, exp);
          addBagItem(nv, cfg.rewardByTier?.[siteTier] ?? cfg.rewardByTier.so, 1);
          addJournal(run, `[Tàng Bảo Đồ · Tàn Hồn Tiền Bối] Được tàn hồn cổ tu chỉ điểm tại ${site.placeName}! Tăng ${exp} tu vi và nhận ${cfg.rewardItemName}.`);
        }
      }
      return 'khong_tick';
    };

    mod.addAction('tang_bao_do_dig', (ctx, args, helper) => runTangBaoDoDig(ctx, args, helper));

    mod.addAction('tang_bao_do_on_item_used', (ctx, args, helper) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      const id = args?.id;
      if (!run || !nv || !id) return 'khong_tick';

      const tm = TRACK_C_CONFIG.treasureMap;
      const mainFrags = tm.fragmentItemIds || [];
      const regFrags = tm.regionalFragmentItemIds || [];
      const mapIds = tm.validMapItemIds || [tm.fullMapItemId];

      const fmtTbTok = (itemId) => {
        const it = tt?.content?.items?.get?.(itemId);
        if (!it?.ten) return itemId;
        const gMap = { pham: 1, hoang: 2, huyen: 3, dia: 4, thien: 5, linh: 6, tien: 7, thanh: 8, than: 9 };
        let gIdx = 1;
        const pc = it.pham_cap;
        if (typeof pc === 'number' && Number.isFinite(pc)) gIdx = Math.max(1, Math.min(9, Math.round(pc)));
        else if (typeof pc === 'string' && gMap[pc.toLowerCase()]) gIdx = gMap[pc.toLowerCase()];
        return '\ue000' + String.fromCharCode(57360 + gIdx) + it.ten + '\ue001';
      };
      if (mainFrags.includes(id) || regFrags.includes(id)) {
        addBagItem(nv, id, 1);
        const isMain = mainFrags.includes(id);
        const set = isMain ? mainFrags : regFrags;
        const missing = set.filter((fid) => (nv.tuiDo?.[fid] ?? 0) < 1);
        if (missing.length > 0) {
          const missTok = missing.map(fmtTbTok).join(', ');
          addJournal(run, `[Sơn Hà Tàng Bảo Đồ] Chưa đủ bộ để ghép (còn thiếu: ${missTok}). Đã hoàn lại ${fmtTbTok(id)}.`);
          return 'khong_tick';
        }
        for (const fid of set) consumeBagItem(nv, fid, 1);
        const outMapId = isMain ? 'item.nam_viet_son_ha_bao_do_so' : tm.fullMapItemId;
        addBagItem(nv, outMapId, 1);
        const tb = ensureTreasureState(run);
        if (!tb.activeTarget) {
          const tier = resolveMapTier(outMapId, nv);
          tb.activeTarget = pickDigSite(nv, tier);
          tb.activeTarget.mapItemId = outMapId;
          tb.activeTarget.tier = tier;
        }
        addJournal(run, `[Sơn Hà Tàng Bảo Đồ] Ghép thành công ${fmtTbTok(outMapId)}! Điểm chỉ dẫn: ${tb.activeTarget.placeName}.`);
        return 'khong_tick';
      }

      if (mapIds.includes(id)) {
        const tb = ensureTreasureState(run);
        if (tb?.activeTarget && run.viTri === tb.activeTarget.slotId) {
          return runTangBaoDoDig(ctx, { mapItemId: id, alreadyConsumed: true }, helper);
        }
        addBagItem(nv, id, 1);
        if (!tb.activeTarget) {
          const tier = resolveMapTier(id, nv);
          tb.activeTarget = pickDigSite(nv, tier);
          tb.activeTarget.mapItemId = id;
          tb.activeTarget.tier = tier;
        }
        const route = computeSafeNavRoute(tt, run, tb.activeTarget.slotId, tb.activeTarget.placeName ?? '');
        if (route) {
          tb.navRoute = route;
          addJournal(run, `[Sơn Hà Tàng Bảo Đồ] ${fmtTbTok(id)}: đã dẫn đường tới ${route.targetPlaceName} (${route.path.length} chặng). Tới nơi dùng lại để khai quật.`);
        } else {
          addJournal(run, `[Sơn Hà Tàng Bảo Đồ] ${fmtTbTok(id)}: tọa độ kho báu tại ${tb.activeTarget.placeName}. Di chuyển tới đó rồi dùng lại để khai quật.`);
        }
        try { tt.__nvMucDaNative?.syncMapTracker?.(run); } catch {}
        return 'khong_tick';
      }
      return 'khong_tick';
    });

    mod.addAction('tang_bao_do_navigate', (ctx) => {
      const run = ctx?.run;
      if (!run) return 'khong_tick';
      const tb = ensureTreasureState(run);
      if (!tb?.activeTarget?.slotId) return 'khong_tick';
      const route = computeSafeNavRoute(tt, run, tb.activeTarget.slotId, tb.activeTarget.placeName ?? '');
      if (route) {
        tb.navRoute = route;
        addJournal(run, `[Sơn Hà Tàng Bảo Đồ] Đã chỉ đường tới ${route.targetPlaceName} (${route.path.length} chặng).`);
      } else {
        addJournal(run, `[Sơn Hà Tàng Bảo Đồ] Chưa thể chỉ đường tới ${tb.activeTarget.placeName || tb.activeTarget.slotId}.`);
      }
      return 'khong_tick';
    });

    mod.addAction('tang_bao_do_clear_nav', (ctx) => {
      const run = ctx?.run;
      if (!run) return 'khong_tick';
      const tb = ensureTreasureState(run);
      if (tb) delete tb.navRoute;
      return 'khong_tick';
    });

    mod.addAction('tang_bao_do_guardian_resolve', (ctx, args) => {
      const run = ctx?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return 'khong_tick';
      const tb = ensureTreasureState(run);
      const pending = tb.pendingGuardian;
      delete tb.pendingGuardian;
      if (!pending) return 'khong_tick';

      if (args?.victory) {
        if (!pending.encounterId) {
          const cfg = TRACK_C_CONFIG.treasureMap.outcomes.ho_bao_yeu_tuong;
          const lt = Math.round(cfg.baseLt + Number(pending.cap ?? 4) * cfg.ltPerCap);
          nv.linhThach = (nv.linhThach ?? 0) + lt;
          addBagItem(nv, cfg.rewardItemId, 1);
          addJournal(run, `[Sơn Hà Tàng Bảo Đồ · Hộ Bảo Yêu Tướng] Đã hàng phục Yêu Tướng tại ${pending.placeName}! Nhận ${cfg.rewardItemName} và ${lt} Linh Thạch.`);
        } else {
          addJournal(run, `[Sơn Hà Tàng Bảo Đồ · Hộ Bảo Yêu Tướng] Đã hàng phục Yêu Tướng tại ${pending.placeName}!`);
        }
      } else {
        addJournal(run, `[Sơn Hà Tàng Bảo Đồ · Hộ Bảo Yêu Tướng] Không địch nổi Yêu Tướng tại ${pending.placeName}, tay trắng rút lui.`);
      }
      return 'khong_tick';
    });
  };

  const registerRuntimeAndUI = (mod) => {
    try {
      calibrateAllTreasureEncounters(tt?.content, safeState(tt)?.run?.nhanVat, true);
    } catch {}

    if (tt.__nvTrackCRuntimeBound) return;
    tt.__nvTrackCRuntimeBound = true;

    if (typeof tt.on === 'function') {
      try {
        tt.on('runStart', () => {
          calibrateAllTreasureEncounters(tt?.content, safeState(tt)?.run?.nhanVat, true);
          setTimeout(() => { try { tt.__nvMucDaNative?.syncMapTracker?.(safeState(tt)?.run); } catch {} }, 120);
        });
        tt.on('breakthrough', () => {
          calibrateAllTreasureEncounters(tt?.content, safeState(tt)?.run?.nhanVat, true);
        });
        tt.on('encounterStart', ({ id }) => {
          if (id) calibrateTreasureEncounter(tt?.content, id, safeState(tt)?.run?.nhanVat);
          if (id === 'ev.nam_viet_muc_da_lao_nhan') {
            const curActive = safeState(tt)?.run?.active;
            if (curActive && curActive.id === 'ev.nam_viet_muc_da_lao_nhan' && !curActive.__nvClosed) {
              curActive.done = false;
            }
            if (!tt.__nvOpeningMucDa) {
              tt.game?.modAction?.('nam_viet', 'thien_co_sync');
            }
          } else if (id === 'ev.nam_viet_cuu_trung_huyen_thap_vao') {
            const curActive = safeState(tt)?.run?.active;
            if (curActive && curActive.id === 'ev.nam_viet_cuu_trung_huyen_thap_vao' && !curActive.__nvClosed) {
              curActive.done = false;
            }
          }
        });
        tt.on('travel', () => {
          try { tt.__nvMucDaNative?.syncMapTracker?.(safeState(tt)?.run); } catch {}
        });
        tt.on('encounterEnd', () => {
          try { tt.__nvMucDaNative?.syncMapTracker?.(safeState(tt)?.run); } catch {}
        });
        tt.on('itemUsed', ({ id }) => {
          if (!id) return;
          const tm = TRACK_C_CONFIG.treasureMap;
          const handled = (tm.fragmentItemIds || []).includes(id)
            || (tm.regionalFragmentItemIds || []).includes(id)
            || (tm.validMapItemIds || []).includes(id);
          if (handled) {
            tt.game?.modAction?.('nam_viet', 'tang_bao_do_on_item_used', { id });
          }
        });
      } catch {}
      let trackCLastCombat = null;
      try {
        tt.on('combatEnd', ({ result }) => {
          trackCLastCombat = result ?? null;
        });
        tt.on('encounterEnd', (payload) => {
          const id = payload?.id;
          const combatWon = trackCLastCombat === 'win';
          const hadCombat = trackCLastCombat !== null;
          trackCLastCombat = null;
          const st = safeState(tt);
          const run = st?.run;
          if (!run) return;

          const ht = run?.modData?.nam_viet?.huyenThap;
          if (ht?.pendingFloor && id === 'ev.nam_viet_huyen_thap_endless') {
            resolveTowerFloorInternal(run, ht.pendingFloor, Boolean(combatWon));
          }

          const tc = run?.modData?.nam_viet?.thienCoLenh;
          if (
            tc?.activeQuest?.type === 'scout_landmark'
            && isBiCanhScoutQuest(tc.activeQuest, tt, run)
            && run?.realmTrip
            && run?.viTri === tc.activeQuest.targetSlotId
            && !tc.activeQuest.exploredDone
            && (combatWon || (Array.isArray(run.realmTrip.zones) && run.realmTrip.zones.some((z) => z?.done)))
          ) {
            tc.activeQuest.exploredDone = true;
            tt.game?.modAction?.('nam_viet', 'thien_co_sync');
          }
          if (combatWon && tc?.activeQuest && (tc.activeQuest.type === 'slay_beast' || tc.activeQuest.type === 'escort_caravan')) {
            if (tc.activeQuest.encounterId === id && (!tc.activeQuest.targetSlotId || run.viTri === tc.activeQuest.targetSlotId)) {
              tt.game?.modAction?.('nam_viet', 'thien_co_mark_slay', { count: 1 });
              const updatedQ = safeState(tt)?.run?.modData?.nam_viet?.thienCoLenh?.activeQuest;
              if (updatedQ?.readyToTurnIn) {
                tt.game?.modAction?.('nam_viet', 'thien_co_complete', { autoAcceptNext: true });
              }
            }
          }

          const tb = run?.modData?.nam_viet?.tangBaoDo;
          if (tb?.pendingGuardian && tb.pendingGuardian.encounterId === id) {
            tt.game?.modAction?.('nam_viet', 'tang_bao_do_guardian_resolve', { victory: combatWon });
          }
        });
        tt.on('timePass', () => {
          const st = safeState(tt);
          const tc = st?.run?.modData?.nam_viet?.thienCoLenh;
          const tb = st?.run?.modData?.nam_viet?.tangBaoDo;
          const q = tc?.activeQuest;
          const nav = tc?.navRoute;
          const tbNav = tb?.navRoute;
          const needNavSync = Boolean(nav?.targetSlotId && st?.run?.viTri && (st.run.viTri === nav.targetSlotId || nav.fromSlotId !== st.run.viTri))
            || Boolean(tbNav?.targetSlotId && st?.run?.viTri && (st.run.viTri === tbNav.targetSlotId || tbNav.fromSlotId !== st.run.viTri));
          const needQuestSync = Boolean(q && (q.type === 'sea_courier' || q.type === 'scout_landmark') && !q.readyToTurnIn && st?.run?.viTri === q.targetSlotId);
          if (needNavSync || needQuestSync) {
            tt.game?.modAction?.('nam_viet', 'thien_co_sync');
          }
        });
        tt.on('travel', () => {
          const st = safeState(tt);
          calibrateAllTreasureEncounters(tt?.content, st?.run?.nhanVat);
          const tc = st?.run?.modData?.nam_viet?.thienCoLenh;
          const tb = st?.run?.modData?.nam_viet?.tangBaoDo;
          const nav = tc?.navRoute;
          const tbNav = tb?.navRoute;
          const q = tc?.activeQuest;
          if (nav?.targetSlotId || tbNav?.targetSlotId || (q && (q.type === 'sea_courier' || q.type === 'scout_landmark') && st?.run?.viTri === q.targetSlotId)) {
            tt.game?.modAction?.('nam_viet', 'thien_co_sync');
          }
        });
      } catch {}
    }



    if (typeof mod?.ui?.addSlot === 'function') {
      // Panel Thiên Cơ Lệnh trực tiếp tại placeInfo khi ở đúng địa điểm hoặc đủ điều kiện trả
      mod.ui.addSlot('placeInfo', {
        id: 'nam_viet_thien_co_panel',
        title: 'Thiên Cơ Lệnh',
        mount(el, ttApi) {
          if (el && !el.id) el.id = 'nam_viet_thien_co_panel';
          let lastKey = '';
          const render = () => {
            const st = safeState(ttApi ?? tt);
            const run = st?.run;
            const nv = run?.nhanVat;
            const tc = run?.modData?.nam_viet?.thienCoLenh;
            const q = tc?.activeQuest;
            if (!nv || !q) {
              if (lastKey !== 'hidden') {
                lastKey = 'hidden';
                el.innerHTML = '';
              }
              syncPlaceDetailsVisibility(el, false);
              return;
            }
            let liveReady = Boolean(q.readyToTurnIn);
            let liveProg = q.progress ?? 0;
            const reqQty = q.required ?? 1;
            if ((q.type === 'collect_specialty' || q.type === 'deliver_consumable') && q.itemId) {
              const bagCount = nv.tuiDo?.[q.itemId] ?? 0;
              liveProg = Math.min(reqQty, bagCount);
              liveReady = bagCount >= reqQty;
            } else if (q.type === 'sea_courier' && q.targetSlotId && run.viTri === q.targetSlotId) {
              liveProg = reqQty;
              liveReady = true;
            } else if (q.type === 'scout_landmark' && q.targetSlotId && run.viTri === q.targetSlotId) {
              if (!isBiCanhScoutQuest(q, ttApi ?? tt, run) || q.exploredDone) {
                liveProg = reqQty;
                liveReady = true;
              }
            }
            const atTarget = Boolean(q.targetSlotId && run.viTri === q.targetSlotId);
            const isCombatQuest = q.type === 'slay_beast' || q.type === 'escort_caravan';
            const isItemQuest = q.type === 'collect_specialty' || q.type === 'deliver_consumable';
            const isWaitingBiCanh = q.type === 'scout_landmark' && isBiCanhScoutQuest(q, ttApi ?? tt, run) && atTarget && !liveReady;
            const isVisible = isItemQuest ? Boolean(liveReady) : Boolean(atTarget || liveReady);
            if (!isVisible) {
              if (lastKey !== 'hidden') {
                lastKey = 'hidden';
                el.innerHTML = '';
              }
              syncPlaceDetailsVisibility(el, false);
              return;
            }
            const nextKey = `${q.uid}|${run.viTri}|${liveProg}|${liveReady}`;
            syncPlaceDetailsVisibility(el, true, true);
            if (nextKey === lastKey && el.childElementCount > 0) return;
            lastKey = nextKey;

            el.innerHTML = '';
            const card = document.createElement('div');
            card.style.cssText = 'padding:8px 10px;border:1px solid #9a7322;border-radius:6px;background:rgba(154,115,34,0.08);';

            const title = document.createElement('div');
            title.style.cssText = 'font-weight:700;color:#7a1f1a;margin-bottom:4px;';
            title.textContent = q.title;
            card.appendChild(title);

            const meta = document.createElement('div');
            meta.style.cssText = 'font-size:12px;opacity:0.88;margin-bottom:8px;';
            meta.textContent = liveReady
              ? `Tiến độ: ${liveProg}/${reqQty} · Đã đủ điều kiện hoàn thành!`
              : (isWaitingBiCanh
                  ? `Tiến độ: ${liveProg}/${reqQty} · Đã tới cửa Bí Cảnh ${q.targetPlaceName}. Hãy tiến vào khám phá Bí Cảnh!`
                  : `Tiến độ: ${liveProg}/${reqQty} · ${q.enemyName ? `Mục tiêu: ${q.enemyName}` : q.desc}`);
            card.appendChild(meta);

            if ((isCombatQuest && !liveReady) || liveReady) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'btn-act nut-chinh';
              if (isCombatQuest && !liveReady) {
                btn.textContent = q.enemyName ? `Giao chiến: ${q.enemyName}` : 'Giao chiến Thiên Cơ Lệnh';
                btn.onclick = () => (ttApi?.game ?? tt.game)?.modAction?.('nam_viet', 'thien_co_fight');
              } else {
                btn.textContent = 'Trả Nhiệm Vụ (Nhận thưởng)';
                btn.onclick = () => {
                  (ttApi?.game ?? tt.game)?.modAction?.('nam_viet', 'thien_co_complete', { autoAcceptNext: false });
                  setTimeout(() => {
                    const curRun = safeState(tt)?.run;
                    if (curRun && !curRun.active && !curRun.tran && typeof mod.openEncounter === 'function') {
                      try { mod.openEncounter('ev.nam_viet_muc_da_lao_nhan'); } catch {}
                    }
                  }, 60);
                };
              }
              card.appendChild(btn);
            }
            el.appendChild(card);
          };
          render();
          return (ttApi?.subscribe ?? tt.subscribe)?.(render);
        },
      });

      // Panel Sơn Hà Tàng Bảo Đồ tại placeInfo (chỉ hiện khi tại vị trí đào có hoạt động hoặc đang giữ bản đồ chưa định vị)
      mod.ui.addSlot('placeInfo', {
        id: 'nam_viet_tang_bao_do_panel',
        title: 'Sơn Hà Tàng Bảo Đồ',
        mount(el, ttApi) {
          if (el && !el.id) el.id = 'nam_viet_tang_bao_do_panel';
          let lastPlaceKey = '';
          const render = () => {
            const st = safeState(ttApi ?? tt);
            const run = st?.run;
            const nv = run?.nhanVat;
            if (!nv) {
              if (lastPlaceKey !== 'hidden') {
                lastPlaceKey = 'hidden';
                el.innerHTML = '';
              }
              syncPlaceDetailsVisibility(el, false);
              return;
            }
            const tb = run?.modData?.nam_viet?.tangBaoDo;
            const mapIds = TRACK_C_CONFIG.treasureMap.validMapItemIds ?? [TRACK_C_CONFIG.treasureMap.fullMapItemId];
            const hasFull = mapIds.some((id) => (nv.tuiDo?.[id] ?? 0) > 0);
            const atTarget = Boolean(tb?.activeTarget && run.viTri === tb.activeTarget.slotId);
            const isVisible = Boolean(hasFull && (atTarget || tb?.navRoute?.targetSlotId));
            if (!isVisible) {
              if (lastPlaceKey !== 'hidden') {
                lastPlaceKey = 'hidden';
                el.innerHTML = '';
              }
              syncPlaceDetailsVisibility(el, false);
              return;
            }
            syncPlaceDetailsVisibility(el, true, atTarget);
            const isNavigating = Boolean(tb?.navRoute?.targetSlotId && tb.navRoute.targetSlotId === tb?.activeTarget?.slotId);
            const nextKey = `${hasFull}:${atTarget}:${tb?.activeTarget?.slotId ?? ''}:${run.viTri ?? ''}:${isNavigating}`;
            if (nextKey === lastPlaceKey && el.childElementCount > 0) return;
            lastPlaceKey = nextKey;

            el.style.display = '';
            el.innerHTML = '';
            const card = document.createElement('div');
            card.style.cssText = 'padding:8px 10px;border:1px solid #4d7c6f;border-radius:6px;background:rgba(42,128,119,0.08);';

            const info = document.createElement('div');
            info.style.cssText = 'font-size:12px;margin-bottom:6px;';
            if (tb?.activeTarget) {
              const hops = atTarget ? 0 : computeHopCount(ttApi ?? tt, run, tb.activeTarget.slotId);
              const hopTxt = hops === 0 ? ' · Ngay tại đây' : (hops !== null ? ` · Cách ${hops} chặng` : '');
              info.textContent = `Kho báu chỉ dẫn: ${tb.activeTarget.placeName}${hopTxt}`;
            } else {
              info.textContent = 'Đang giữ Sơn Hà Tàng Bảo Đồ chưa định vị.';
            }
            card.appendChild(info);

            if (atTarget && hasFull) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'btn-act nut-chinh';
              btn.textContent = 'Khai quật Tàng Bảo Đồ';
              btn.onclick = () => (ttApi?.game ?? tt.game)?.modAction?.('nam_viet', 'tang_bao_do_dig');
              card.appendChild(btn);
            } else if (tb?.activeTarget && hasFull && !atTarget) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'btn-act nut-chinh';
              btn.textContent = isNavigating ? 'Tắt Chỉ Đường' : 'Chỉ Đường';
              btn.onclick = () => (ttApi?.game ?? tt.game)?.modAction?.('nam_viet', isNavigating ? 'tang_bao_do_clear_nav' : 'tang_bao_do_navigate');
              card.appendChild(btn);
            } else if (!tb?.activeTarget && hasFull) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'btn-act nut-chinh';
              btn.textContent = 'Định vị Tàng Bảo Đồ';
              btn.onclick = () => (ttApi?.game ?? tt.game)?.modAction?.('nam_viet', 'tang_bao_do_locate');
              card.appendChild(btn);
            }

            el.appendChild(card);
          };
          render();
          return (ttApi?.subscribe ?? tt.subscribe)?.(render);
        },
      });
    }
    if (typeof mod?.ui?.addSlot === 'function') {
      mod.ui.addSlot('mapLayer', {
        id: 'nam_viet_nav_route_layer',
        mount(layer, ttApi) {
          const pixi = ttApi?.pixi ?? tt?.pixi;
          if (!pixi?.Graphics) return;
          const g = new pixi.Graphics();
          layer.addChild(g);
          let lastDrawKey = '';

          const drawRoute = () => {
            if (g.destroyed || layer.destroyed) return;
            const st = safeState(ttApi ?? tt);
            const run = st?.run;
            const tc = run?.modData?.nam_viet?.thienCoLenh;
            const tb = run?.modData?.nam_viet?.tangBaoDo;
            const resolveActiveNav = (rawNav) => {
              if (!run || !rawNav?.targetSlotId || run.viTri === rawNav.targetSlotId) return null;
              let nav = rawNav;
              if (nav.fromSlotId !== run.viTri) {
                nav = computeSafeNavRoute(ttApi ?? tt, run, nav.targetSlotId, nav.targetPlaceName ?? '') || nav;
              }
              return Array.isArray(nav?.path) && nav.path.length >= 2 ? nav : null;
            };
            const tcNav = resolveActiveNav(tc?.navRoute);
            const tbNav = resolveActiveNav(tb?.navRoute);
            if (!tcNav && !tbNav) {
              if (lastDrawKey !== 'empty') {
                lastDrawKey = 'empty';
                g.clear();
                (ttApi?.map ?? tt?.map)?.requestRender?.();
              }
              return;
            }
            const mapApi = ttApi?.map ?? tt?.map;
            const scale = Math.max(0.25, Number(mapApi?.cam?.scale ?? 1) || 1);
            const nextKey = `${run.viTri ?? ''}|${tcNav ? `${tcNav.fromSlotId}:${tcNav.targetSlotId}:${tcNav.path.length}` : ''}|${tbNav ? `${tbNav.fromSlotId}:${tbNav.targetSlotId}:${tbNav.path.length}` : ''}|${scale.toFixed(2)}`;
            if (nextKey === lastDrawKey) return;
            lastDrawKey = nextKey;

            g.clear();
            const trim = 14 / scale;
            const step = 10 / scale;
            const dash = 6 / scale;
            const lineWidth = 1.6 / scale;

            const strokeDashed = (path, colorHex, targetSlotId) => {
              if (!Array.isArray(path) || path.length === 0) return;
              for (let i = 0; i < path.length - 1; i++) {
                const x1 = path[i].x;
                const y1 = path[i].y;
                const x2 = path[i + 1].x;
                const y2 = path[i + 1].y;
                const dx = x2 - x1;
                const dy = y2 - y1;
                const len = Math.hypot(dx, dy);
                if (len <= 8 / scale) continue;
                const effTrim = len > trim * 2 ? trim : Math.min(trim, len * 0.25);
                const ux = dx / len;
                const uy = dy / len;
                const startD = effTrim;
                const endD = len - effTrim;
                for (let d = startD; d < endD; d += step) {
                  const segEnd = Math.min(d + dash, endD);
                  g.moveTo(x1 + ux * d, y1 + uy * d);
                  g.lineTo(x1 + ux * segEnd, y1 + uy * segEnd);
                }
              }
              g.stroke({ color: colorHex, width: lineWidth, alpha: 0.8 });
              for (let i = 1; i < path.length - 1; i++) {
                g.circle(path[i].x, path[i].y, 3 / scale);
                g.fill({ color: colorHex, alpha: 0.72 });
              }
              const end = path[path.length - 1];
              const ringColor = colorHex ?? 0xa31d1d;
              g.circle(end.x, end.y, 11 / scale);
              g.fill({ color: ringColor, alpha: 0.22 });
              g.stroke({ color: ringColor, width: 1.8 / scale, alpha: 0.9 });
            };
            if (tcNav) strokeDashed(tcNav.path, 0xa31d1d, tcNav.targetSlotId);
            if (tbNav) strokeDashed(tbNav.path, 0x1f6e57, tbNav.targetSlotId);

            mapApi?.requestRender?.();
          };

          drawRoute();
          const unsub = (ttApi?.subscribe ?? tt.subscribe)?.(drawRoute);
          const camApi = (ttApi?.map ?? tt?.map)?.cam;
          const unsubCam = typeof camApi?.subscribe === 'function'
            ? camApi.subscribe(drawRoute)
            : (typeof camApi?.onChange === 'function' ? camApi.onChange(drawRoute) : null);
          return () => {
            try { unsub?.(); } catch {}
            try { unsubCam?.(); } catch {}
            try { g.destroy?.(); } catch {}
          };
        },
      });
    }

    // HUD Button "Thiên Cơ Lệnh" trong panel Tình trạng + Bảng Nhiệm Vụ Thiên Cơ Lệnh
    if (typeof document !== 'undefined') {
      const REGION_LABELS = {
        dai_viet: 'Đại Việt',
        hoan_thuan: 'Hoan Thuận',
        tay_nguyen: 'Tây Nguyên',
        gia_dinh: 'Gia Định',
        nam_hai: 'Nam Hải',
      };
      const QUEST_TYPE_LABELS = {
        collect_specialty: 'Tầm Đặc Sản',
        slay_beast: 'Trảm Yêu',
        sea_courier: 'Hải Trình Mật Thư',
        deliver_consumable: 'Cung Ứng Đan Phù',
        scout_landmark: 'Thăm Dò Địa Danh',
        escort_caravan: 'Hộ Tống Tiêu Xa',
      };
      const ITEM_NAME_MAP = {
        'item.nam_viet_thien_co_lenh': 'Thiên Cơ Lệnh',
        'item.nam_viet_chi_ton_thien_co_lenh': 'Chí Tôn Thiên Cơ Lệnh',
        'item.nam_viet_thien_co_bao_hap': 'Thiên Cơ Bảo Hạp',
        'item.nam_viet_thien_co_bi_hap': 'Thiên Cơ Bí Hạp',
        'item.nam_viet_bao_do_manh_1': 'Bích Họa Lạc Hồng I',
        'item.nam_viet_bao_do_manh_2': 'Bích Họa Lạc Hồng II',
        'item.nam_viet_bao_do_manh_3': 'Bích Họa Lạc Hồng III',
        'item.nam_viet_bao_do_manh_4': 'Bích Họa Lạc Hồng IV',
        'item.nam_viet_tan_phien_tay_nguyen': 'Tàn Phiến Tây Nguyên',
        'item.nam_viet_hai_do_nam_hai': 'Hải Đồ Nam Hải',
        'item.nam_viet_hong_linh_co_do': 'Hồng Lĩnh Cổ Đồ',
        'item.nam_viet_tan_do_pham_pham': 'Tàn Đồ Phàm Phẩm (Sơ)',
        'item.nam_viet_son_ha_bao_do_so': 'Sơn Hà Tàng Bảo Đồ (Sơ)',
        'item.nam_viet_lac_hong_tang_bao_do': 'Lạc Hồng Tàng Bảo Đồ (Sơ)',
        'item.nam_viet_son_ha_bao_do_trung': 'Sơn Hà Tàng Bảo Đồ (Trung)',
        'item.nam_viet_son_ha_bao_do_hoan_chinh': 'Sơn Hà Tàng Bảo Đồ Hoàn Chỉnh',
        'item.nam_viet_thuong_co_bi_do': 'Thượng Cổ Bí Đồ (Cao)',
        'item.nam_viet_son_ha_bao_do_cao': 'Sơn Hà Tàng Bảo Đồ (Thượng)',
        'item.nam_viet_tq_nam_hai_long_ngam': 'Nam Hải Long Ngâm (Tàn Quyển)',
        'item.nam_viet_dm_tq_hoa_lu_long_quyen': 'Hoa Lư Long Quyển (Tàn Quyển)',
        'item.nam_viet_cb_thien_co_ngoc_boi': 'Thiên Cơ Ngọc Bội',
        'item.nam_viet_cb_thien_co_vo_cuc_an': 'Thiên Cơ Vô Cực Ấn',
        'item.nam_viet_cb_lac_hong_tran_the_kiem': 'Lạc Hồng Trấn Thế Kiếm',
        'item.nam_viet_cb_cuu_chau_van_ly_do': 'Cửu Châu Vạn Lý Đồ',
        'item.nam_viet_cb_thai_co_hong_hoang_chi_bao': 'Thái Cổ Hồng Hoang Chí Bảo',
        'item.nam_viet_dm_mt_hoa_lu_long_quyen': 'Hoa Lư Long Quyển',
        'item.nam_viet_dm_mt_u_minh_doc_kinh': 'U Minh Độc Kinh',
        'item.nam_viet_dm_mt_lang_biang_tuyet_kiem': 'Lang Biang Tuyết Kiếm',
        'item.nam_viet_dm_mt_truong_son_loi_dao': 'Trường Sơn Lôi Đao',
        'item.nam_viet_dm_mt_hoang_sa_thach_tran': 'Hoàng Sa Thạch Trận',
        'item.nam_viet_dm_mt_thien_co_van_tuong': 'Thiên Cơ Vạn Tượng',
        'item.nam_viet_mt_khon_tien_toa_than': 'Khốn Tiên Tỏa Thần',
      };

      let modalOpen = false;
      let activeTab = 'thien_co';
      let confirmAbandon = false;
      let isRenderingHud = false;
      let lastHudKey = '';
      let lastModalKey = '';
      let activeKitNodes = [];
      let activeItemModal = null;

      const resolveItemData = (itemId) => {
        if (!itemId) return null;
        try {
          const baseId = typeof tt?.itemBase === 'function' ? tt.itemBase(itemId) : itemId;
          return tt?.content?.items?.get?.(baseId) ?? tt?.content?.items?.get?.(itemId) ?? null;
        } catch {
          return null;
        }
      };

      const resolveItemName = (itemId) => {
        const it = resolveItemData(itemId);
        return it?.ten ?? ITEM_NAME_MAP[itemId] ?? itemId;
      };

      const resolvePlaceLabel = (slotId, fallbackName = '') => {
        if (!slotId) return fallbackName || 'Chưa rõ';
        try {
          const st = safeState(tt);
          const world = getWorld(tt, st);
          if (world) {
            const { sl, dd } = getSlotAndPlace(world, slotId);
            const name = dd?.ten ?? sl?.ten ?? fallbackName;
            const reg = REGION_LABELS[dd?.the_luc ?? sl?.the_luc ?? ''] ?? '';
            if (name) return reg ? `${name} · ${reg}` : name;
          }
        } catch {}
        return fallbackName || 'Chưa rõ';
      };

      const describeDirection = (fromSlotId, toSlotId) => {
        if (!fromSlotId || !toSlotId || fromSlotId === toSlotId) return '';
        try {
          const st = safeState(tt);
          const world = getWorld(tt, st);
          if (!world) return '';
          const { sl: s1 } = getSlotAndPlace(world, fromSlotId);
          const { sl: s2 } = getSlotAndPlace(world, toSlotId);
          if (!s1 || !s2 || typeof s1.x !== 'number' || typeof s2.x !== 'number') return '';
          const dx = s2.x - s1.x;
          const dy = s2.y - s1.y;
          const dist = Math.round(Math.hypot(dx, dy));
          const ns = dy < -40 ? 'Bắc' : (dy > 40 ? 'Nam' : '');
          const ew = dx > 40 ? 'Đông' : (dx < -40 ? 'Tây' : '');
          const dir = (ns && ew) ? `${ew} ${ns}` : (ns || ew || 'lân cận');
          return `hướng ${dir}, cách khoảng ${dist} dặm`;
        } catch {
          return '';
        }
      };

      const getNextMilestoneSummary = (tc, nv) => {
        const streak = Math.max(0, Math.floor(tc?.streak ?? 0));
        const cfg = TRACK_C_CONFIG.thienCoLenh;
        const cycleLen = cfg.cycleLength ?? 8000;
        const claimed = Array.isArray(tc?.milestonesClaimed) ? tc.milestonesClaimed : [];
        const nextStreak = streak + 1;
        const nextCyclePos = ((nextStreak - 1) % cycleLen) + 1;
        const nextMajor = (cfg.milestones ?? []).find((m) => m >= nextCyclePos && !claimed.includes(m)) ?? cycleLen;
        const nextMinor10 = Math.ceil(nextCyclePos / 10) * 10;
        const nextMinor50 = Math.ceil(nextCyclePos / 50) * 50;
        const targetCyclePos = Math.min(nextMajor, nextMinor10, nextMinor50);
        const questNum = streak + (targetCyclePos - nextCyclePos) + 1;

        const items = [];
        let lt = 0;
        const inMajorList = (cfg.milestones ?? []).includes(targetCyclePos);
        const isMajor = inMajorList && !claimed.includes(targetCyclePos);
        if (isMajor) {
          const mr = cfg.milestoneRewards?.[targetCyclePos];
          if (mr) {
            for (const it of (mr.items ?? [])) {
              items.push({ id: it.id, qty: it.qty ?? 1 });
            }
            lt += computeMajorMilestoneLt(targetCyclePos, mr);
          }
        }
        if (!inMajorList && !claimed.includes(targetCyclePos)) {
          if (targetCyclePos % 50 === 0 && cfg.minorMilestones?.every50) {
            const m50 = cfg.minorMilestones.every50;
            items.push({ id: m50.itemId, qty: m50.qty ?? 1 });
            lt += computeMinorMilestoneLt('every50');
          } else if (targetCyclePos % 10 === 0 && cfg.minorMilestones?.every10) {
            const m10 = cfg.minorMilestones.every10;
            items.push({ id: m10.itemId, qty: m10.qty ?? 1 });
            lt += computeMinorMilestoneLt('every10');
          }
        }
        return { questNum, items, lt };
      };

      const resolveItemIconUrl = (itemId) => {
        if (!itemId) return '';
        try {
          const baseId = typeof tt?.itemBase === 'function' ? tt.itemBase(itemId) : itemId;
          const cache = tt?.__nvItemIconUrls;
          if (cache?.[itemId]) return cache[itemId];
          if (cache?.[baseId]) return cache[baseId];
          const modArt = tt?.core?.['hud/art/modArt']?.modArt;
          if (typeof modArt === 'function') {
            const u1 = modArt('item', itemId) || modArt('item', baseId);
            if (u1) return u1;
          }
          const tbl = tt?.core?.['hud/art/modArt']?.tables?.item;
          if (tbl?.get) {
            const u2 = tbl.get(itemId) || tbl.get(baseId);
            if (u2) return u2;
          }
          const it = resolveItemData(itemId);
          if (it?.anh) return it.anh;
          if (itemId === 'linh_thach' || itemId === 'item.linh_thach') return '/img/vat/khac/linh_thach.webp';
        } catch {}
        return '';
      };

      const buildDynamicItemSearchHints = (q, regName, placeLabel, run) => {
        const itemId = q?.itemId;
        const baseId = (typeof tt?.itemBase === 'function' ? tt.itemBase(itemId) : itemId) || itemId;
        const rawId = String(baseId ?? '').replace(/^item\./, '');
        const itData = resolveItemData(itemId);
        const loai = itData?.loai ?? '';
        const hints = [];

        const st = safeState(tt);
        const world = getWorld(tt, st);
        const hopMap = (run && tt) ? computeSafeHopMap(tt, run) : null;
        const getHop = (slotId) => {
          if (!slotId || !run?.viTri) return null;
          if (run.viTri === slotId) return 0;
          if (hopMap && hopMap.has(slotId)) return hopMap.get(slotId);
          return null;
        };
        const allSlots = world
          ? (typeof world.allSlots === 'function' ? world.allSlots() : (Array.isArray(world.slots) ? world.slots : []))
          : [];
        const nv = st?.run?.nhanVat ?? run?.nhanVat;
        const cg = Math.max(0, Math.min(8, Math.floor(nv?.canhGioi ?? run?.canhGioi ?? 0)));
        const sortByHop = (arr) => arr.sort((a, b) => (a.hopDist ?? 9999) - (b.hopDist ?? 9999));

        try {
          const content = tt?.content;
          if (content?.donPhuong?.values) {
            for (const dp of content.donPhuong.values()) {
              if (dp && (dp.ra === baseId || dp.ra === rawId || dp.ra_cuc === baseId || dp.ra_cuc === rawId)) {
                hints.push({ kind: 'recipe', text: `Luyện chế theo đan phương ${dp.ten || resolveItemName(baseId)}` });
                break;
              }
            }
          }

          const PHAM_CAP_GRADE = {
            pham_pham: 1, hoang_pham: 2, huyen_pham: 3, dia_pham: 4,
            thien_pham: 5, hu_pham: 6, dao_pham: 7, tien_pham: 8,
          };
          const rawPc = itData?.pham_cap;
          const itemGrade = typeof rawPc === 'number'
            ? rawPc
            : (PHAM_CAP_GRADE[String(rawPc ?? '').trim()] ?? (Number(itData?.canh_gioi ?? 0) || 2));
          const itemCg = Math.max(0, Math.floor(Number(itData?.canh_gioi ?? 0)));

          const regionShops = [];
          const globalShops = [];
          const allBiCanh = [];
          const regionWild = [];
          const allQuestSlots = [
            ...(TRACK_C_CONFIG.thienCoLenh.questPool ?? []),
            ...(TRACK_C_CONFIG.thienCoLenh.highTierQuestPool ?? []),
          ];
          const BIOME_TO_LOAI_HINT = {
            rung_ram: ['rung', 'sao_huyet', 'dong'],
            son_mach: ['nui', 'dong', 'sao_huyet'],
            bo_bien: ['bien', 'dao'],
            dam_lay: ['dam', 'song'],
            vung_song: ['song', 'dam'],
            ho_nuoc: ['song', 'dam'],
            dong_bang: ['thon', 'tran', 'phuong_thi', 'quan_ai'],
            thanh_thi: ['thanh', 'kinh_do', 'phuong_thi', 'tran'],
            hoang_da: ['rung', 'nui', 'dam', 'dong', 'sao_huyet'],
            bi_canh: ['bi_canh', 'di_tich'],
          };

          for (const sl of allSlots) {
            if (!sl || !sl.co_dinh) continue;
            const dd = typeof world?.info === 'function' ? world.info(sl.id)?.diaDanh : null;
            if (isIslandOrLockedSlot(world, sl, dd, cg, nv)) continue;
            const isTuDia = sl.tu_dia === true || dd?.tu_dia === true || dd?.loai === 'tu_dia';
            if (isTuDia) continue;
            const reg = dd?.the_luc ?? sl.the_luc;
            const l = dd?.loai ?? sl.loai;
            const ten = dd?.ten ?? sl.ten;
            if (!ten) continue;
            const capNen = Number(sl.cap_nen ?? dd?.cap_nen ?? 0);
            const entry = { slotId: sl.id, placeName: ten, hopDist: getHop(sl.id), reg, loai: l, capNen };
            if (l === 'phuong_thi' || l === 'thanh' || l === 'tran' || l === 'kinh_do') {
              if (reg === q?.regionKey) regionShops.push(entry);
              globalShops.push(entry);
            } else if (l === 'bi_canh') {
              allBiCanh.push(entry);
            } else if (l === 'rung' || l === 'nui' || l === 'hoang_da' || l === 'dong' || l === 'dam' || l === 'song' || l === 'sao_huyet') {
              if (reg === q?.regionKey) regionWild.push(entry);
            }
          }
          sortByHop(regionShops);
          sortByHop(globalShops);
          sortByHop(allBiCanh);
          sortByHop(regionWild);

          if (content?.enemies?.values) {
            let dropperCount = 0;
            for (const en of content.enemies.values()) {
              if (!en || !Array.isArray(en.roi)) continue;
              const dropsIt = en.roi.some((r) => {
                if (!r || typeof r !== 'object') return false;
                return Object.keys(r).some((k) => k !== 'if' && k !== 'ngau_nhien' && (k === baseId || k === rawId || r[k] === baseId || r[k] === rawId));
              });
              if (!dropsIt || !en.ten) continue;

              let bestSlot = null;
              const matchedQuest = allQuestSlots.find((qq) => qq?.enemyId === en.id && qq?.targetSlotId);
              if (matchedQuest) {
                const { sl, dd } = getSlotAndPlace(world, matchedQuest.targetSlotId);
                if (sl?.co_dinh && !isIslandOrLockedSlot(world, sl, dd, cg, nv)) {
                  bestSlot = {
                    slotId: sl.id,
                    placeName: dd?.ten ?? sl.ten ?? matchedQuest.targetPlaceName ?? '',
                    hopDist: getHop(sl.id),
                  };
                }
              }
              if (!bestSlot && Array.isArray(en.dia_hinh) && en.dia_hinh.length) {
                const allowedLoai = new Set(en.dia_hinh);
                for (const b of en.dia_hinh) {
                  for (const x of (BIOME_TO_LOAI_HINT[b] || [])) allowedLoai.add(x);
                }
                const candidates = [];
                for (const sl of allSlots) {
                  if (!sl || !sl.co_dinh) continue;
                  const dd = typeof world?.info === 'function' ? world.info(sl.id)?.diaDanh : null;
                  if (isIslandOrLockedSlot(world, sl, dd, cg, nv)) continue;
                  const l = dd?.loai ?? sl.loai;
                  const dh = dd?.dia_hinh ?? sl.dia_hinh;
                  if (allowedLoai.has(l) || (Array.isArray(dh) && dh.some((d) => en.dia_hinh.includes(d)))) {
                    const ten = dd?.ten ?? sl.ten;
                    if (ten) candidates.push({ slotId: sl.id, placeName: ten, hopDist: getHop(sl.id) });
                  }
                }
                sortByHop(candidates);
                if (candidates.length) bestSlot = candidates[0];
              }
              if (!bestSlot && regionWild.length) {
                bestSlot = regionWild[0];
              }

              hints.push({
                kind: 'enemy',
                text: bestSlot?.placeName ? `Săn ${en.ten} tại ${bestSlot.placeName}` : `Săn ${en.ten}`,
                slotId: bestSlot?.slotId,
                placeName: bestSlot?.placeName,
                hopDist: bestSlot?.hopDist ?? null,
              });
              dropperCount++;
              if (dropperCount >= 2) break;
            }
          }

          const matchedBiCanh = [];
          if (content?.realmTemplates?.values) {
            for (const bc of content.realmTemplates.values()) {
              const vat = bc?.co_duyen?.vat;
              if (!vat || typeof vat !== 'object') continue;
              const vatList = Object.values(vat).flat();
              if (!vatList.includes(baseId) && !vatList.includes(rawId)) continue;
              const bcTen = String(bc.ten ?? '').toLowerCase();
              const slotMatch = bcTen
                ? allBiCanh.find((s) => {
                    const p = s.placeName.toLowerCase();
                    return p.includes(bcTen) || bcTen.includes(p);
                  })
                : null;
              if (slotMatch) {
                matchedBiCanh.push(slotMatch);
              }
            }
          }
          if (matchedBiCanh.length) {
            const seenBc = new Set();
            for (const bc of matchedBiCanh) {
              if (seenBc.has(bc.slotId)) continue;
              seenBc.add(bc.slotId);
              hints.push({
                kind: 'bi_canh',
                text: `Khám phá Bí Cảnh: ${bc.placeName}`,
                slotId: bc.slotId,
                placeName: bc.placeName,
                hopDist: bc.hopDist,
              });
              if (seenBc.size >= 2) break;
            }
          }

          if ((loai === 'linh_duoc' || rawId.includes('_ld_')) && regionWild.length) {
            const w = regionWild[0];
            hints.push({
              kind: 'herb',
              text: `Hái dược liệu tại ${w.placeName}`,
              slotId: w.slotId,
              placeName: w.placeName,
              hopDist: w.hopDist,
            });
          }

          const isHighGradeUncapped = itemGrade >= 7 || itemCg >= 7;
          if (loai !== 'dac_san') {
            if (isHighGradeUncapped) {
              hints.push({
                kind: 'auction',
                text: 'Tìm qua Đấu giá / Kỳ ngộ hoặc Bí Cảnh thượng cổ',
                hopDist: null,
              });
            } else {
              const minShopCap = Math.max(
                itemCg >= 2 ? Math.max(1, itemCg - 1) : 0,
                itemGrade >= 4 ? Math.max(1, itemGrade - 1) : 0,
              );
              const filterShop = (arr) => {
                const capOk = arr.filter((s) => s.capNen >= minShopCap);
                if (itemGrade === 6) {
                  const kd = capOk.filter((s) => s.loai === 'kinh_do');
                  return kd.length ? kd : capOk;
                }
                return capOk;
              };
              const regPreferred = filterShop(regionShops);
              const globalPreferred = filterShop(globalShops);
              if (regPreferred.length || globalPreferred.length) {
                const isMed = (loai === 'dan_duoc' || loai === 'hoi_phuc' || loai === 'dot_pha' || /(_dan|_hoan|_tan|_tra)$/.test(rawId));
                const isHerb = (loai === 'linh_duoc' || rawId.includes('_ld_'));
                const storeTypes = isMed
                  ? 'Phường Thị Tu Sĩ, Y Quán'
                  : (isHerb ? 'Phường Thị Tu Sĩ, Y Quán, Phân Hội Vạn Bảo' : 'Phường Thị Tu Sĩ, Phân Hội Vạn Bảo');
                hints.push({
                  kind: 'shop',
                  text: `Tìm mua tại: ${storeTypes} (kệ hàng đổi mới mỗi năm)`,
                  hopDist: null,
                });
              }
            }
          }
        } catch {}

        if (!hints.length) {
          const fallbackSlotId = q?.targetSlotId ?? q?.hintSlotId;
          const fbInfo = fallbackSlotId ? getSlotAndPlace(world, fallbackSlotId) : null;
          const fbName = fbInfo?.dd?.ten ?? fbInfo?.sl?.ten ?? placeLabel;
          hints.push({
            kind: 'fallback',
            text: `Thăm dò địa danh vùng ${regName}${fbName ? `: ${fbName}` : ''}`,
            slotId: fallbackSlotId,
            placeName: fbName,
            hopDist: fallbackSlotId ? getHop(fallbackSlotId) : null,
          });
        }
        return hints;
      };

      // Đã gỡ bỏ hoàn toàn modal cũ — toàn bộ Thiên Cơ Lệnh, Huyền Tháp, Tàng Bảo Đồ dùng giao diện native v0.3.3
    }
  };

  tt.__nvMucDaNative = (() => {
    const CG_NAMES = ['Phàm Nhân', 'Luyện Khí', 'Trúc Cơ', 'Kim Đan', 'Nguyên Anh', 'Hóa Thần', 'Luyện Hư', 'Hợp Thể', 'Đại Thừa'];
    const SHOP_ITEMS = [
      { id: 'item.nam_viet_thien_co_bao_hap', cost: 1, minCg: 0, label: 'Thiên Cơ Bảo Hạp' },
      { id: 'item.nam_viet_son_ha_bao_do_so', cost: 1, minCg: 0, label: 'Sơn Hà Tàng Bảo Đồ (Sơ)' },
      { id: 'item.nam_viet_pha_ai_lenh', cost: 1, minCg: 0, label: 'Phá Ải Lệnh' },
      { id: 'item.nam_viet_son_ha_bao_do_trung', cost: 3, minCg: 3, label: 'Sơn Hà Tàng Bảo Đồ (Trung)' },
      { id: 'item.nam_viet_son_ha_bao_do_cao', cost: 6, minCg: 5, label: 'Sơn Hà Tàng Bảo Đồ (Thượng)' },
      { id: 'item.nam_viet_thien_co_bi_hap', cost: 12, minCg: 6, label: 'Thiên Cơ Bí Hạp' },
      { id: 'item.nam_viet_thuong_co_bi_do', cost: 20, minCg: 7, label: 'Thượng Cổ Bí Đồ' },
    ];
    const GRADE_IDX = { pham: 1, hoang: 2, huyen: 3, dia: 4, thien: 5, linh: 6, tien: 7, thanh: 8, than: 9 };
    const formatNativeItemToken = (env, itemId) => {
      const item = env?.content?.items?.get?.(itemId);
      if (!item || !item.ten) return itemId;
      let idx = 1;
      const pc = item.pham_cap;
      if (typeof pc === 'number' && Number.isFinite(pc)) {
        idx = Math.max(1, Math.min(9, Math.round(pc)));
      } else if (typeof pc === 'string' && GRADE_IDX[pc.toLowerCase()]) {
        idx = GRADE_IDX[pc.toLowerCase()];
      }
      return '\ue000' + String.fromCharCode(57360 + idx) + item.ten + '\ue001';
    };
    const isQuestLiveReady = (run, nv, q) => {
      if (!q) return false;
      if (q.readyToTurnIn) return true;
      if ((q.type === 'collect_specialty' || q.type === 'deliver_consumable') && q.itemId) {
        return (nv.tuiDo?.[q.itemId] ?? 0) >= (q.required ?? q.qty ?? 1);
      }
      if ((q.type === 'sea_courier' || q.type === 'scout_landmark') && q.targetSlotId) {
        return run.viTri === q.targetSlotId;
      }
      return false;
    };
    const pushTranscript = (active, kind, line) => {
      if (!Array.isArray(active.transcript)) active.transcript = [];
      active.transcript.push({ kind, text: line });
    };
    const getStatus = (env) => {
      const run = env?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return null;
      const tc = ensureThienCoState(run);
      if (tc.activeQuest) syncCommissionProgress(run);
      const q = tc.activeQuest || null;
      const tokenId = TRACK_C_CONFIG.thienCoLenh.tokenItemId;
      const tokens = nv.tuiDo?.[tokenId] ?? 0;
      const ready = isQuestLiveReady(run, nv, q);
      const isNav = Boolean(tc?.navRoute?.targetSlotId && q?.targetSlotId && tc.navRoute.targetSlotId === q.targetSlotId);
      return { tc, q, tokens, tokenId, ready, isNav };
    };
    const doChoice = (env, active, idx) => {
      const run = env?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return;
      const st = getStatus(env);
      if (!st) return;
      const { tc, q, tokens, tokenId, ready, isNav } = st;
      active.vars = active.vars || {};
      const menu = active.vars.__nvMdMenu || 'main';

      if (menu === 'shop') {
        if (idx === 205) {
          active.vars.__nvMdMenu = 'main';
          return;
        }
        const offer = SHOP_ITEMS[idx - 201];
        if (!offer) return;
        const playerCg = Math.max(0, Math.min(8, Math.floor(Number(nv.canhGioi ?? 0)) || 0));
        const reqCg = offer.minCg ?? 0;
        if (playerCg < reqCg) {
          pushTranscript(active, 'result', `Cần đạt cảnh giới ${CG_NAMES[reqCg] || `CG${reqCg}`} mới đổi được ${offer.label}.`);
          return;
        }
        pushTranscript(active, 'choice', `Đổi ${offer.label} (${offer.cost} Thiên Cơ Lệnh)`);
        if (tokens < offer.cost) {
          pushTranscript(active, 'result', `Không đủ Thiên Cơ Lệnh (cần ${offer.cost}, hiện có ${tokens}).`);
          return;
        }
        if (!consumeBagItem(nv, tokenId, offer.cost)) return;
        addBagItem(nv, offer.id, 1);
        pushTranscript(active, 'result', `Nhận được ${formatNativeItemToken(env, offer.id)}.`);
        addJournal(run, `[Mục Dã Lão Nhân] Đổi ${offer.cost} Thiên Cơ Lệnh lấy ${offer.label}.`);
        return;
      }

      // Main menu
      if (idx === 100 && !q) {
        pushTranscript(active, 'choice', 'Tiếp nhận Thiên Cơ Lệnh');
        delete tc.navRoute;
        tc.rerollsUsed = 0;
        tc.activeQuest = pickCommission(nv, tc, run, tt);
        tc.rerollsUsed = 0;
        syncCommissionProgress(run);
        const nq = tc.activeQuest;
        pushTranscript(active, 'result', `Nhận lệnh: "${nq.title}" — ${nq.desc}`);
        addJournal(run, `[${TRACK_C_CONFIG.thienCoLenh.npcName}] Tiếp nhận Thiên Cơ Lệnh: "${nq.title}" — ${nq.desc}`);
        syncMapTracker(run);
        return;
      }
      if (idx === 101 && q && ready) {
        pushTranscript(active, 'choice', 'Nộp lệnh & nhận thưởng');
        if ((q.type === 'collect_specialty' || q.type === 'deliver_consumable') && q.itemId) {
          const needQty = q.qty ?? q.required ?? 1;
          if (!consumeBagItem(nv, q.itemId, needQty)) {
            pushTranscript(active, 'result', `Không đủ ${needQty} ${formatNativeItemToken(env, q.itemId)} trong túi.`);
            return;
          }
        }
        tc.streak += 1;
        tc.totalCompleted += 1;
        tc.historyCount += 1;
        tc.rerollsUsed = 0;
        delete tc.activeQuest;
        delete tc.navRoute;

        const ltGain = q.ltReward ?? 500;
        const expGain = q.expReward ?? 150;
        nv.linhThach = (nv.linhThach ?? 0) + ltGain;
        const actualExp = addFixedTuViSafely(nv, expGain);
        const cgCur = Math.max(0, Math.floor(nv?.canhGioi ?? 0));
        const tcgCur = Math.max(0, Math.floor(nv?.tieuCanhGioi ?? 0));
        const tvFn = tt?.core?.['core/kernel/realms']?.tuViCan;
        const tvFb = tt?.core?.['core/kernel/realms']?.canhGioi?.(cgCur)?.tuViMoiTieu
          ?? ([20, 40, 130, 800, 2000, 4000, 12000, 32000, 80000][cgCur] ?? 20);
        const tvCapNow = Math.max(1, Number(typeof tvFn === 'function' ? tvFn(cgCur, tcgCur) : Math.round(tvFb * (1 + 0.35 * tcgCur))) || 20);
        const tvShow = actualExp || expGain;
        const tvPctStr = ((expGain / tvCapNow) * 100).toFixed(1).replace(/\.0$/, '');
        const tvPart = expGain > 0 ? `, +${tvShow.toLocaleString('vi-VN')} tu vi (${tvPctStr}%)` : '';
        pushTranscript(active, 'result', `Hoàn thành "${q.title}" (chuỗi ${tc.streak})! Nhận +${ltGain.toLocaleString('vi-VN')} linh thạch${tvPart}.`);

        const cycleLen = TRACK_C_CONFIG.thienCoLenh.cycleLength;
        const cyclePos = ((tc.streak - 1) % cycleLen) + 1;
        if (cyclePos === 1 && tc.streak > 1) {
          tc.cycleCount += 1;
          tc.milestonesClaimed = [];
        }
        const isMajor = TRACK_C_CONFIG.thienCoLenh.milestones.includes(cyclePos);
        const claimed = tc.milestonesClaimed.includes(cyclePos);
        if (isMajor && !claimed) {
          tc.milestonesClaimed.push(cyclePos);
          const reward = TRACK_C_CONFIG.thienCoLenh.milestoneRewards?.[cyclePos];
          if (reward) {
            for (const it of (reward.items ?? [])) {
              const qty = it.qty ?? 1;
              addBagItem(nv, it.id, qty);
              const qStr = qty > 1 ? ` ×${qty}` : '';
              pushTranscript(active, 'result', `Nhận được ${formatNativeItemToken(env, it.id)}${qStr}.`);
            }
            if (Array.isArray(reward.randomBonusPool) && reward.randomBonusPool.length) {
              const bonus = reward.randomBonusPool[Math.floor(Math.random() * reward.randomBonusPool.length)];
              if (bonus?.id) {
                const bq = bonus.qty ?? 1;
                addBagItem(nv, bonus.id, bq);
                const qStr = bq > 1 ? ` ×${bq}` : '';
                pushTranscript(active, 'result', `Nhận được ${formatNativeItemToken(env, bonus.id)}${qStr}.`);
              }
            }
            const msLt = computeMajorMilestoneLt(cyclePos, reward, nv?.canhGioi ?? 0);
            if (msLt > 0) {
              nv.linhThach = (nv.linhThach ?? 0) + msLt;
              pushTranscript(active, 'result', `Thưởng đại mốc chuỗi ${tc.streak}: +${msLt} linh thạch.`);
            }
            if (reward.title) {
              if (!Array.isArray(tc.titles)) tc.titles = [];
              if (!tc.titles.includes(reward.title)) tc.titles.push(reward.title);
            }
          }
        } else if (!isMajor && !claimed && cyclePos % 50 === 0) {
          const m50 = TRACK_C_CONFIG.thienCoLenh.minorMilestones?.every50;
          if (m50) {
            const mLt = computeMinorMilestoneLt('every50', nv?.canhGioi ?? 0);
            addBagItem(nv, m50.itemId, m50.qty ?? 1);
            nv.linhThach = (nv.linhThach ?? 0) + mLt;
            pushTranscript(active, 'result', `Nhận được ${formatNativeItemToken(env, m50.itemId)}.`);
            pushTranscript(active, 'result', `Thưởng mốc phụ ${tc.streak}: +${mLt} linh thạch.`);
          }
        } else if (!isMajor && !claimed && cyclePos % 10 === 0) {
          const m10 = TRACK_C_CONFIG.thienCoLenh.minorMilestones?.every10;
          if (m10) {
            const mLt = computeMinorMilestoneLt('every10', nv?.canhGioi ?? 0);
            addBagItem(nv, m10.itemId, m10.qty ?? 1);
            nv.linhThach = (nv.linhThach ?? 0) + mLt;
            pushTranscript(active, 'result', `Nhận được ${formatNativeItemToken(env, m10.itemId)}.`);
            pushTranscript(active, 'result', `Thưởng mốc phụ ${tc.streak}: +${mLt} linh thạch.`);
          }
        }
        addJournal(run, `[${TRACK_C_CONFIG.thienCoLenh.npcName}] Hoàn thành "${q.title}" (chuỗi ${tc.streak}): +${ltGain.toLocaleString('vi-VN')} linh thạch${tvPart}.`);
        syncMapTracker(run);
        return;
      }
      if (idx === 102 && q) {
        pushTranscript(active, 'choice', 'Hỏi rõ manh mối mục tiêu');
        const placeStr = q.targetPlaceName ? ` tại ${q.targetPlaceName}` : '';
        const itemStr = q.itemId ? ` (${formatNativeItemToken(env, q.itemId)}: ${nv.tuiDo?.[q.itemId] ?? 0}/${q.required ?? q.qty ?? 1})` : '';
        pushTranscript(active, 'result', `Lão nhấp trà nói nhỏ: "${q.title}" — ${q.desc}${placeStr}${itemStr}`);
        return;
      }
      if (idx === 103 && q && q.targetSlotId) {
        if (isNav) {
          delete tc.navRoute;
          syncMapTracker(run);
          return;
        }
        const route = computeSafeNavRoute(tt, run, q.targetSlotId, q.targetPlaceName ?? '');
        if (route) {
          tc.navRoute = route;
          active.__nvClosed = true;
          active.done = true;
          delete run.active;
          if (env.enc === active) delete env.enc;
          delete run.oNoi;
          delete run.subPlace;
          syncPortraitDom(false);
          syncMapTracker(run);
          try { tt.map?.requestRender?.(); } catch {}
        } else {
          pushTranscript(active, 'result', `Chưa thể vẽ đường tới ${q.targetPlaceName || q.targetSlotId} (vướng biển hoặc cấm địa).`);
        }
        return;
      }
      if (idx === 104 && q) {
        pushTranscript(active, 'choice', 'Hủy lệnh này');
        const oldTitle = q.title;
        delete tc.activeQuest;
        delete tc.navRoute;
        tc.streak = 0;
        tc.rerollsUsed = 0;
        pushTranscript(active, 'result', `Đã hủy lệnh "${oldTitle}". Chuỗi nhiệm vụ đặt lại về 0.`);
        addJournal(run, `[${TRACK_C_CONFIG.thienCoLenh.npcName}] Hủy Thiên Cơ Lệnh "${oldTitle}".`);
        syncMapTracker(run);
        return;
      }
      if (idx === 110) {
        active.vars.__nvMdMenu = 'shop';
        return;
      }
      if (idx === 199) {
        active.__nvClosed = true;
        active.done = true;
        delete run.active;
        if (env.enc === active) delete env.enc;
        syncPortraitDom(false);
        syncMapTracker(run);
        return;
      }
    };
    const filterTranscript = (list) => {
      if (!Array.isArray(list)) return [];
      return list.filter((entry) => {
        const t = String(entry?.text ?? '');
        if (!t) return false;
        if (t.includes('Hỏi việc Thiên Cơ Lệnh')) return false;
        if (t.includes('mở xem thẻ ngọc Thiên Cơ Lệnh của Mục Dã Lão Nhân')) return false;
        return true;
      });
    };

    const formatQuestTitleWithToken = (env, q) => {
      if (!q) return '';
      const rawTitle = String(q.title || '').trim();
      if (!q.itemId) return rawTitle;
      const token = formatNativeItemToken(env, q.itemId);
      const itemObj = env?.content?.items?.get?.(q.itemId);
      const itemName = String(q.itemName || itemObj?.ten || '').trim();
      if (itemName && rawTitle.includes(itemName)) {
        return rawTitle.replace(itemName, token);
      }
      return rawTitle ? `${rawTitle} · ${token}` : token;
    };

    const buildQuestGuide = (q, needQty) => {
      const place = q.targetPlaceName || q.hintPlaceName || '';
      const placeStr = place ? ` tại ${place}` : '';
      if (q.type === 'collect_specialty') {
        return `Cần ${needQty} món: tìm mua ở phường thị, hắc thị hoặc thu thập/đánh quái${placeStr || ' tại vùng phù hợp'}.`;
      }
      if (q.type === 'deliver_consumable') {
        return `Cần ${needQty} món: mua ở tiệm đan/phường thị, hắc thị hoặc tự luyện chế nếu đã có đan phương.`;
      }
      if (q.type === 'slay_beast') {
        return `Tới${placeStr || ' vùng đánh dấu'} rồi trảm ${q.enemyName || 'yêu thú'}.`;
      }
      if (q.type === 'escort_caravan') {
        return `Hộ tống thương đội tới${placeStr || ' điểm hẹn'}.`;
      }
      if (q.type === 'sea_courier') {
        return `Vượt biển tới${placeStr || ' hải đảo'} để giao mật thư.`;
      }
      if (q.type === 'scout_landmark') {
        return `Di chuyển tới${placeStr || ' địa danh chỉ định'} để thám sát.`;
      }
      return q.desc || 'Xem tuyến đường bằng nút Định vị trên bản đồ rồi quay lại nộp.';
    };

    const getNextMilestoneInfo = (env, tc) => {
      const cfg = TRACK_C_CONFIG.thienCoLenh;
      const streak = Math.max(0, Math.floor(tc?.streak ?? 0));
      const cycleLen = cfg.cycleLength || 8000;
      const cyclePos = streak % cycleLen;
      const majorList = (cfg.milestones || []).filter((m) => m > cyclePos);
      const nextMajor = majorList.length ? majorList[0] : (cfg.milestones?.[0] || 5);
      const next10 = Math.floor(cyclePos / 10) * 10 + 10;
      const next50 = Math.floor(cyclePos / 50) * 50 + 50;
      const candidates = [
        { pos: nextMajor, kind: 'major' },
        { pos: next50, kind: 'every50' },
        { pos: next10, kind: 'every10' },
      ].filter((c) => c.pos > cyclePos).sort((a, b) => a.pos - b.pos);
      const pick = candidates[0] || { pos: 5, kind: 'major' };
      const nvCg = env?.run?.nhanVat?.canhGioi ?? 0;

      if (pick.kind === 'major') {
        const rw = cfg.milestoneRewards?.[pick.pos];
        const msLt = rw ? computeMajorMilestoneLt(pick.pos, rw, nvCg) : 0;
        const itemParts = (rw?.items || []).map((it) => {
          const qty = it.qty ?? 1;
          return `${formatNativeItemToken(env, it.id)}${qty > 1 ? ` ×${qty}` : ''}`;
        });
        if (msLt > 0) itemParts.unshift(`${msLt.toLocaleString('vi-VN')} linh thạch`);
        return { pos: pick.pos, cur: cyclePos, text: itemParts.join(', ') || (rw?.label || '') };
      }
      if (pick.kind === 'every50') {
        const m50 = cfg.minorMilestones?.every50;
        const mLt = computeMinorMilestoneLt('every50');
        const parts = [];
        if (mLt > 0) parts.push(`${mLt.toLocaleString('vi-VN')} linh thạch`);
        if (m50?.itemId) parts.push(`${formatNativeItemToken(env, m50.itemId)}${(m50.qty ?? 1) > 1 ? ` ×${m50.qty}` : ''}`);
        return { pos: pick.pos, cur: cyclePos, text: parts.join(', ') };
      }
      const m10 = cfg.minorMilestones?.every10;
      const mLt = computeMinorMilestoneLt('every10', nvCg);
      const parts = [];
      if (mLt > 0) parts.push(`${mLt.toLocaleString('vi-VN')} linh thạch`);
      if (m10?.itemId) parts.push(`${formatNativeItemToken(env, m10.itemId)}${(m10.qty ?? 1) > 1 ? ` ×${m10.qty}` : ''}`);
      return { pos: pick.pos, cur: cyclePos, text: parts.join(', ') };
    };

    const ensurePortraitStyle = () => {
      if (typeof document === 'undefined' || document.getElementById('nv-md-portrait-style')) return;
      const style = document.createElement('style');
      style.id = 'nv-md-portrait-style';
      style.textContent = `
        .nv-md-portrait-head {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 2px 0 8px 0;
          padding: 6px 8px;
          border-radius: 6px;
          background: rgba(140, 93, 50, 0.08);
          border: 1px solid rgba(140, 93, 50, 0.28);
        }
        .nv-md-portrait-img {
          width: 68px;
          height: 68px;
          border-radius: 50%;
          object-fit: cover;
          flex-shrink: 0;
          border: 2px solid #9e3a2d;
          box-shadow: 0 2px 6px rgba(42, 24, 12, 0.22);
          background: rgba(242, 232, 210, 0.7);
        }
        .nv-md-portrait-meta {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .nv-md-portrait-name {
          font-weight: 700;
          font-size: 15px;
          color: #5c1f1a;
          line-height: 1.2;
        }
        .nv-md-portrait-stats {
          font-size: 12.5px;
          color: #52402d;
          line-height: 1.35;
        }
        @media (max-width: 420px) {
          .nv-md-portrait-img { width: 60px; height: 60px; }
          .nv-md-portrait-name { font-size: 14px; }
          .nv-md-portrait-stats { font-size: 12px; }
        }
        .nv-md-map-tracker {
          position: fixed;
          left: 52px;
          right: auto;
          top: 196px;
          z-index: 5;
          width: fit-content;
          max-width: calc(100vw - 64px);
          min-height: 32px;
          padding: 4px 8px;
          background: rgba(245, 239, 226, 0.94);
          border: 1px solid #b8a484;
          border-radius: 6px;
          box-shadow: 0 2px 6px rgba(42, 24, 12, 0.14);
          color: #4a3520;
          font-size: 11.5px;
          line-height: 1.25;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          pointer-events: auto !important;
          cursor: pointer;
        }
        .nv-md-map-tracker:active { background: rgba(235, 224, 202, 0.98); }
        .nv-md-map-tracker:focus-visible { outline: 2px solid #7d241c; outline-offset: 1px; }
        .nv-md-map-tracker[hidden] { display: none !important; }
        .nv-md-mt-row {
          min-width: 0;
          flex: 0 1 auto;
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .nv-md-mt-title {
          font-weight: 700;
          color: #5c1f1a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          min-width: 0;
        }
        .nv-md-mt-prog {
          font-size: 11.5px;
          color: #52402d;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .nv-md-mt-btn {
          flex-shrink: 0;
          padding: 2px 7px;
          font-size: 11px;
          line-height: 1.35;
          color: #7d241c;
          background: #efe5d1;
          border: 1px solid #b89a78;
          border-radius: 4px;
          cursor: pointer;
          white-space: nowrap;
        }
        .nv-md-mt-btn:active { background: #e3d3b5; }
      `;
      document.head.appendChild(style);
    };

    const syncPortraitDom = (isMucDaActive, tc, tokens) => {
      if (typeof document === 'undefined') return;
      const runSync = () => {
        const panel = document.querySelector('.hud-encounter');
        const old = document.getElementById('nv-md-portrait-head');
        if (!isMucDaActive || !panel) {
          if (old) old.remove();
          return;
        }
        ensurePortraitStyle();
        let box = old;
        if (!box) {
          box = document.createElement('div');
          box.id = 'nv-md-portrait-head';
          box.className = 'nv-md-portrait-head';
          const img = document.createElement('img');
          img.className = 'nv-md-portrait-img';
          img.alt = 'Mục Dã Lão Nhân';
          img.decoding = 'async';
          const url = tt.__nvMucDaPortraitUrl || '';
          if (url) {
            img.src = url;
            img.onerror = () => { img.style.display = 'none'; };
          } else {
            img.style.display = 'none';
          }
          const meta = document.createElement('div');
          meta.className = 'nv-md-portrait-meta';
          const nameEl = document.createElement('div');
          nameEl.className = 'nv-md-portrait-name';
          nameEl.textContent = 'Mục Dã Lão Nhân';
          const statsEl = document.createElement('div');
          statsEl.className = 'nv-md-portrait-stats';
          meta.appendChild(nameEl);
          meta.appendChild(statsEl);
          box.appendChild(img);
          box.appendChild(meta);
        }
        const statsEl = box.querySelector('.nv-md-portrait-stats');
        if (statsEl) {
          statsEl.textContent = `Chuỗi: ${tc?.streak ?? 0} · Hoàn thành: ${tc?.totalCompleted ?? 0} · Thiên Cơ Lệnh: ${tokens ?? 0}`;
        }
        const head = panel.querySelector('.hud-noi-dau');
        if (head && head.nextSibling !== box) {
          head.after(box);
        } else if (!head && panel.firstChild !== box) {
          panel.prepend(box);
        }
      };
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(runSync);
      } else {
        setTimeout(runSync, 0);
      }
    };

    const hasValidNavTarget = (env, q) => {
      if (!q?.targetSlotId) return false;
      // Không chỉ đường cho nhiệm vụ tìm/thu thập/cung ứng vật phẩm (tránh chỉ bừa nơi không có bán)
      if (q.type === 'collect_specialty' || q.type === 'deliver_consumable') return false;
      const world = getWorld(tt, safeState(tt));
      if (!world?.slots) return false;
      const { sl } = getSlotAndPlace(world, q.targetSlotId);
      return Boolean(sl);
    };

    let __nvTrackerRO = null;
    let __nvTrackerObservedEl = null;
    const findLeftInfoButtonRect = (hudRect) => {
      const hudBottom = hudRect && hudRect.height > 0 ? hudRect.bottom : 0;
      const btns = document.querySelectorAll('.hud-chu-giai button, .hud-nut-chu-giai, #hud button[aria-label*="Chú giải"], #hud button[title*="Chú giải"]');
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        if (r.width > 0 && r.width <= 64 && r.height > 0 && r.left < 100 && r.top >= hudBottom - 6) {
          return r;
        }
      }
      return null;
    };
    const positionMapTracker = () => {
      if (typeof document === 'undefined') return;
      const el = document.getElementById('nv-md-map-tracker');
      if (!el || el.hidden) return;
      const statusCard = document.querySelector('.hud-trang-thai');
      const leftCol = document.querySelector('.hud-trai');
      const hudRect = statusCard ? statusCard.getBoundingClientRect() : null;
      const hudBottom = hudRect && hudRect.height > 0 ? hudRect.bottom : 0;
      const maxWin = (typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 844) * 0.65;

      // 1) Kiểm tra xem dải Tình trạng có đang MỞ RỘNG (rộng > 100px) không
      let expandedStripRect = null;
      const statusExtras = document.querySelectorAll('.hud-status-empty, .hud-status-chips, .hud-status-cfg, .hud-status');
      for (const node of statusExtras) {
        const r = node.getBoundingClientRect();
        if (r.width > 100 && r.height > 0 && r.bottom < maxWin) {
          if (!expandedStripRect || r.bottom > expandedStripRect.bottom) {
            expandedStripRect = r;
          }
        }
      }

      const trackerH = el.getBoundingClientRect().height || 30;
      let targetTop;
      let leftPos;
      if (expandedStripRect) {
        // Mở rộng dải Tình trạng: đẩy xuống ngay bên dưới dải đó
        leftPos = Math.round(Math.max(8, expandedStripRect.left));
        targetTop = Math.round(expandedStripRect.bottom + 8);
      } else {
        // Đang thu gọn: tìm nút (i) nhỏ bên trái ngay dưới .hud-trang-thai và căn ngang cùng hàng
        let toggleRect = null;
        if (leftCol) {
          const btns = leftCol.querySelectorAll('button');
          for (const b of btns) {
            const r = b.getBoundingClientRect();
            if (r.width > 0 && r.width <= 64 && r.height > 0 && r.left < 100 && r.top >= hudBottom - 4) {
              toggleRect = r;
              break;
            }
          }
        }
        if (!toggleRect) toggleRect = findLeftInfoButtonRect(hudRect);
        if (toggleRect) {
          leftPos = Math.round(toggleRect.right + 8);
          targetTop = Math.round(toggleRect.top + (toggleRect.height - trackerH) / 2);
        } else {
          leftPos = 12;
          targetTop = Math.round(hudBottom > 0 ? hudBottom + 8 : 12);
        }
      }

      el.style.top = `${Math.max(8, targetTop)}px`;
      el.style.left = `${leftPos}px`;
      el.style.right = 'auto';
      el.style.zIndex = '5';
      el.style.pointerEvents = 'auto';
      el.style.maxWidth = `calc(100vw - ${leftPos + 12}px)`;

      const observeTarget = leftCol || statusCard;
      if (observeTarget && typeof ResizeObserver === 'function' && __nvTrackerObservedEl !== observeTarget) {
        if (!__nvTrackerRO) {
          __nvTrackerRO = new ResizeObserver(() => positionMapTracker());
        } else if (__nvTrackerObservedEl) {
          try { __nvTrackerRO.unobserve(__nvTrackerObservedEl); } catch {}
        }
        try { __nvTrackerRO.observe(observeTarget); __nvTrackerObservedEl = observeTarget; } catch {}
      }
    };

    const hasVisibleBlockingOverlay = () => {
      const nodes = document.querySelectorAll('.hud-man, .ui-modal-backdrop');
      for (const n of nodes) {
        if (!n.hidden && n.getAttribute('aria-hidden') !== 'true') return true;
      }
      return false;
    };

    const syncMapTrackerNow = (runArg = null) => {
      if (typeof document === 'undefined') return;
      const run = runArg || safeState(tt)?.run;
      const nv = run?.nhanVat;
      let el = document.getElementById('nv-md-map-tracker');
      const hasBlockingPanel = Boolean(
        run?.active
        || run?.tran
        || run?.oNoi
        || run?.subPlace
        || document.querySelector('.hud-noi, .hud-encounter')
        || hasVisibleBlockingOverlay()
      );
      if (!run || !nv || hasBlockingPanel) {
        if (el) el.hidden = true;
        return;
      }
      const tc = run?.modData?.nam_viet?.thienCoLenh;
      const tb = run?.modData?.nam_viet?.tangBaoDo;
      const q = tc?.activeQuest || null;
      const hasNav = Boolean(tc?.navRoute?.targetSlotId || tb?.navRoute?.targetSlotId);
      if (!q && !hasNav) {
        if (el) el.hidden = true;
        return;
      }
      ensurePortraitStyle();
      const host = document.getElementById('hud') || document.body;
      if (!el) {
        el = document.createElement('div');
        el.id = 'nv-md-map-tracker';
        el.className = 'nv-md-map-tracker';
        el.style.zIndex = '5';
        el.style.pointerEvents = 'auto';
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('title', 'Xem chi tiết nhiệm vụ Mục Dã Lão Nhân');
        const openMucDaDetail = () => {
          const curRun = safeState(tt)?.run;
          if (!curRun || curRun.active || curRun.tran) return;
          try {
            const gameObj = tt?.game ?? globalThis.__tuTienGame;
            if (typeof gameObj?.modAction === 'function') {
              gameObj.modAction('nam_viet', 'thien_co_open_native');
            } else {
              console.warn('[nam_viet] missing game.modAction for thien_co_open_native');
            }
          } catch (err) {
            console.warn('[nam_viet] openMucDaDetail error:', err);
          }
        };
        el.addEventListener('click', (e) => {
          if (e.target?.closest?.('.nv-md-mt-btn')) return;
          openMucDaDetail();
        });
        el.addEventListener('keydown', (e) => {
          if (e.target?.closest?.('.nv-md-mt-btn')) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openMucDaDetail();
          }
        });
        const row = document.createElement('div');
        row.className = 'nv-md-mt-row';
        const tEl = document.createElement('span');
        tEl.className = 'nv-md-mt-title';
        const pEl = document.createElement('span');
        pEl.className = 'nv-md-mt-prog';
        row.appendChild(tEl);
        row.appendChild(pEl);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nv-md-mt-btn';
        btn.textContent = 'Tắt chỉ đường';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const curRun = safeState(tt)?.run;
          const curTc = curRun?.modData?.nam_viet?.thienCoLenh;
          const curTb = curRun?.modData?.nam_viet?.tangBaoDo;
          if (curTc) delete curTc.navRoute;
          if (curTb) delete curTb.navRoute;
          syncMapTrackerNow(curRun);
          try { tt.map?.requestRender?.(); } catch {}
        });
        el.appendChild(row);
        el.appendChild(btn);
        host.appendChild(el);
        if (typeof window !== 'undefined' && !window.__nvTrackerResizeBound) {
          window.__nvTrackerResizeBound = true;
          window.addEventListener('resize', positionMapTracker, { passive: true });
          document.addEventListener('click', (e) => {
            if (e.target?.closest?.('.hud-thu-gon-nut, .hud-trai button, .hud-noi button')) {
              if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => syncMapTrackerNow());
              else setTimeout(() => syncMapTrackerNow(), 30);
            }
          }, { passive: true });
        }
      } else if (el.parentNode !== host) {
        host.appendChild(el);
      }
      const tEl = el.querySelector('.nv-md-mt-title');
      const pEl = el.querySelector('.nv-md-mt-prog');
      const btn = el.querySelector('.nv-md-mt-btn');
      if (q) {
        const ready = isQuestLiveReady(run, nv, q);
        const needQty = q.required ?? q.qty ?? 1;
        const prog = (q.type === 'collect_specialty' || q.type === 'deliver_consumable')
          ? `${nv.tuiDo?.[q.itemId] ?? 0}/${needQty}`
          : `${q.progress ?? 0}/${needQty}`;
        if (tEl) tEl.textContent = String(q.title || 'Thiên Cơ Lệnh');
        if (pEl) pEl.textContent = ready ? '✓ Sẵn sàng nộp' : prog;
      } else {
        const navName = tc?.navRoute?.targetPlaceName || tb?.navRoute?.targetPlaceName || 'Chỉ đường';
        if (tEl) tEl.textContent = `Chỉ đường: ${navName}`;
        if (pEl) pEl.textContent = '';
      }
      if (btn) btn.style.display = hasNav ? '' : 'none';
      el.hidden = false;
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(positionMapTracker);
      } else {
        positionMapTracker();
      }
    };

    const syncMapTracker = (runArg = null) => {
      syncMapTrackerNow(runArg);
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => syncMapTrackerNow());
      } else {
        setTimeout(() => syncMapTrackerNow(), 0);
      }
    };

    const buildView = (env, active, origView) => {
      const st = getStatus(env);
      if (!st) return origView;
      const { tc, q, tokens, ready, isNav } = st;
      active.vars = active.vars || {};
      const menu = active.vars.__nvMdMenu || 'main';
      if (Array.isArray(tc.pendingCompleteMsg) && tc.pendingCompleteMsg.length) {
        for (const msgLine of tc.pendingCompleteMsg) {
          pushTranscript(active, 'result', msgLine);
        }
        delete tc.pendingCompleteMsg;
      }
      const cleanTranscript = filterTranscript(active.transcript ?? origView.transcript);
      if (active.__nvClosed) {
        active.done = true;
        syncPortraitDom(false, tc, tokens);
        syncMapTracker(env?.run);
        return null;
      }
      syncMapTracker(env?.run);
      active.done = false;
      syncPortraitDom(true, tc, tokens);

      if (menu === 'shop') {
        const playerCg = Math.max(0, Math.min(8, Math.floor(Number(env?.run?.nhanVat?.canhGioi ?? 0)) || 0));
        const shopChoices = SHOP_ITEMS.map((it, i) => {
          const reqCg = it.minCg ?? 0;
          const lockedCg = playerCg < reqCg;
          return {
            index: 201 + i,
            text: `Đổi ${it.label} (${it.cost} thẻ)`,
            available: !lockedCg && tokens >= it.cost,
            lockedReason: lockedCg
              ? `Cần đạt ${CG_NAMES[reqCg] || `CG${reqCg}`}`
              : (tokens >= it.cost ? undefined : `Cần ${it.cost} Thiên Cơ Lệnh (hiện có ${tokens})`),
            thoat: false,
          };
        });
        shopChoices.push({ index: 205, text: 'Quay lại', available: true, thoat: true });
        return {
          ...origView,
          ten: 'Mục Dã Lão Nhân · Bảo Vật',
          text: `Dùng thẻ Thiên Cơ Lệnh để đổi kỳ bảo. Đang có: ${tokens} ${formatNativeItemToken(env, TRACK_C_CONFIG.thienCoLenh.tokenItemId)}.`,
          transcript: cleanTranscript,
          done: false,
          choices: shopChoices,
        };
      }

      const lines = [];
      const choices = [];
      const ms = getNextMilestoneInfo(env, tc);
      if (!q) {
        lines.push('Hiện chưa nhận nhiệm vụ nào.');
        lines.push(`Phần thưởng mốc (${ms.cur}/${ms.pos}): ${ms.text}.`);
        choices.push({ index: 100, text: 'Tiếp nhận nhiệm vụ', available: true, thoat: false });
      } else {
        const needQty = q.required ?? q.qty ?? 1;
        const progStr = q.type === 'collect_specialty' || q.type === 'deliver_consumable'
          ? `${env.run.nhanVat.tuiDo?.[q.itemId] ?? 0}/${needQty}`
          : `${q.progress ?? 0}/${needQty}`;
        const titleWithToken = formatQuestTitleWithToken(env, q);
        lines.push(`Nhiệm vụ đang nhận: ${titleWithToken} (${progStr})${ready ? ' · Có thể nộp' : ''}`);
        lines.push(`Hướng dẫn: ${buildQuestGuide(q, needQty)}`);

        const ltRw = q.ltReward ?? 500;
        const expRw = q.expReward ?? 150;
        const nextStreak = (tc.streak ?? 0) + 1;
        const nextRewardParts = [`${ltRw.toLocaleString('vi-VN')} linh thạch`, `+${expRw.toLocaleString('vi-VN')} tu vi`];
        if (nextStreak % 10 === 0) {
          nextRewardParts.push(formatNativeItemToken(env, TRACK_C_CONFIG.thienCoLenh.tokenItemId));
        }
        lines.push(`Phần thưởng: ${nextRewardParts.join(' · ')}.`);
        lines.push(`Phần thưởng mốc (${ms.cur}/${ms.pos}): ${ms.text}.`);

        if (ready) {
          choices.push({ index: 101, text: 'Nộp nhiệm vụ & nhận thưởng', available: true, thoat: false });
        } else {
          if (hasValidNavTarget(env, q)) {
            choices.push({ index: 103, text: isNav ? 'Tắt chỉ đường' : 'Định vị trên bản đồ', available: true, thoat: false });
          }
          const curStreak = Math.max(0, Math.floor(tc?.streak ?? 0));
          choices.push({
            index: 104,
            text: 'Hủy nhiệm vụ',
            available: true,
            xacNhan: {
              tieu_de: 'Hủy nhiệm vụ',
              noi_dung: curStreak > 0
                ? `Hủy nhiệm vụ này? Chuỗi hiện tại (${curStreak}) sẽ được đặt lại về 0.`
                : 'Hủy nhiệm vụ này? Chuỗi hiện tại sẽ được đặt lại về 0.',
              dong_y: 'Hủy nhiệm vụ',
            },
            thoat: false,
          });
        }
      }
      choices.push({ index: 110, text: `Đổi bảo vật (${tokens} thẻ)`, available: true, thoat: false });
      choices.push({ index: 199, text: 'Cáo từ', available: true, thoat: true });
      return {
        ...origView,
        ten: 'Mục Dã Lão Nhân',
        text: lines.join('\n'),
        transcript: cleanTranscript,
        done: false,
        choices,
      };
    };
    return { buildView, doChoice, syncPortraitDom, syncMapTracker };
  })();

  tt.__nvHuyenThapNative = (() => {
    const GRADE_IDX = { pham: 1, hoang: 2, huyen: 3, dia: 4, thien: 5, linh: 6, tien: 7, thanh: 8, than: 9 };
    const formatTok = (env, itemId) => {
      const item = env?.content?.items?.get?.(itemId);
      if (!item || !item.ten) return itemId;
      let idx = 1;
      const pc = item.pham_cap;
      if (typeof pc === 'number' && Number.isFinite(pc)) idx = Math.max(1, Math.min(9, Math.round(pc)));
      else if (typeof pc === 'string' && GRADE_IDX[pc.toLowerCase()]) idx = GRADE_IDX[pc.toLowerCase()];
      return '\ue000' + String.fromCharCode(57360 + idx) + item.ten + '\ue001';
    };
    const pushTx = (active, kind, text) => {
      if (!Array.isArray(active.transcript)) active.transcript = [];
      active.transcript.push({ kind, text });
    };
    const doChoice = (env, active, idx) => {
      const run = env?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return;
      const ht = ensureTowerState(run);
      const shop = TRACK_C_CONFIG.tower.shop || [];
      active.vars = active.vars || {};
      const menu = active.vars.__nvHtMenu || 'main';

      if (menu === 'shop') {
        if (idx === 499) {
          active.vars.__nvHtMenu = 'main';
          return;
        }
        const entry = shop[idx - 401];
        if (!entry) return;
        const crystals = nv.tuiDo?.[TRACK_C_CONFIG.tower.crystalItemId] ?? 0;
        const highestFloor = Math.max(0, Math.floor(Number(ht.highestFloor ?? 0)) || 0);
        const minFloor = Math.max(1, Math.floor(Number(entry.minFloor ?? 1)) || 1);
        if (highestFloor < minFloor) {
          pushTx(active, 'result', `Cần vượt Tầng ${minFloor} mới mở đổi ${entry.name}.`);
          return;
        }
        if (entry.limitPerRun && (ht.shopBought?.[entry.id] ?? 0) >= entry.limitPerRun) {
          pushTx(active, 'result', `${entry.name} đã đạt giới hạn ${entry.limitPerRun} lần mỗi kiếp.`);
          return;
        }
        const cost = Math.max(1, Math.floor(Number(entry.cost ?? 0)) || 0);
        if (crystals < cost) {
          pushTx(active, 'result', `Không đủ ${cost} ${formatTok(env, TRACK_C_CONFIG.tower.crystalItemId)} (hiện có ${crystals}).`);
          return;
        }
        if (!consumeBagItem(nv, TRACK_C_CONFIG.tower.crystalItemId, cost)) return;
        if (entry.itemId) addBagItem(nv, entry.itemId, entry.qty ?? 1);
        if (entry.linhThach) nv.linhThach = (nv.linhThach ?? 0) + entry.linhThach;
        if (!ht.shopBought || typeof ht.shopBought !== 'object') ht.shopBought = {};
        ht.shopBought[entry.id] = (ht.shopBought[entry.id] ?? 0) + 1;
        const rwTok = entry.itemId ? `${(entry.qty ?? 1) > 1 ? `${entry.qty}× ` : ''}${formatTok(env, entry.itemId)}` : `+${entry.linhThach} linh thạch`;
        pushTx(active, 'result', `Đổi thành công ${rwTok} (tốn ${cost} Tinh Thạch).`);
        addJournal(run, `[Huyền Tháp Bảo Khố] Đổi ${cost} Huyền Tháp Tinh Thạch lấy ${entry.name}.`);
        return;
      }

      if (idx === 301 || idx === 302) {
        const usePass = idx === 302;
        active.__nvClosed = true;
        active.done = true;
        delete run.active;
        if (env.enc === active) delete env.enc;
        setTimeout(() => {
          try { tt.game?.modAction?.('nam_viet', 'huyen_thap_challenge', { usePass }); } catch {}
        }, 20);
        return;
      }
      if (idx === 310) {
        active.vars.__nvHtMenu = 'shop';
        return;
      }
      if (idx === 399) {
        active.__nvClosed = true;
        active.done = true;
        delete run.active;
        if (env.enc === active) delete env.enc;
      }
    };
    const buildView = (env, active, origView) => {
      const run = env?.run;
      const nv = run?.nhanVat;
      if (!run || !nv) return origView;
      if (active.__nvClosed) {
        active.done = true;
        return null;
      }
      active.done = false;
      active.vars = active.vars || {};
      const menu = active.vars.__nvHtMenu || 'main';
      const ht = ensureTowerState(run);
      const highestFloor = Math.max(0, Math.floor(Number(ht.highestFloor ?? 0)) || 0);
      const nextFloor = highestFloor + 1;
      const crystals = nv.tuiDo?.[TRACK_C_CONFIG.tower.crystalItemId] ?? 0;
      const passes = nv.tuiDo?.[TRACK_C_CONFIG.tower.passItemId] ?? 0;
      const crystalTok = formatTok(env, TRACK_C_CONFIG.tower.crystalItemId);
      const passTok = formatTok(env, TRACK_C_CONFIG.tower.passItemId);
      const cleanTx = Array.isArray(active.transcript)
        ? active.transcript.filter((e) => !String(e?.text || '').includes('Bước vào Cửu Trùng Huyền Tháp'))
        : [];

      if (menu === 'shop') {
        const shop = TRACK_C_CONFIG.tower.shop || [];
        const choices = shop.map((entry, i) => {
          const minFloor = Math.max(1, Math.floor(Number(entry.minFloor ?? 1)) || 1);
          const bought = ht.shopBought?.[entry.id] ?? 0;
          const soldOut = Boolean(entry.limitPerRun && bought >= entry.limitPerRun);
          const lockedFloor = highestFloor < minFloor;
          const cost = Math.max(1, Math.floor(Number(entry.cost ?? 0)) || 0);
          const playerCg = Math.max(0, Math.min(8, Math.floor(Number(nv.canhGioi ?? 0)) || 0));
          const dynLt = entry.dynamicLt
            ? Math.max(400, Math.round(((typeof THIEN_CO_BASE_LT !== 'undefined' ? THIEN_CO_BASE_LT[playerCg] : null) ?? ([10, 32, 100, 300, 750, 2000, 7500, 20000, 48000][playerCg] ?? 10)) * 1.5))
            : 0;
          const labelTok = entry.itemId
            ? `${(entry.qty ?? 1) > 1 ? `${entry.qty}× ` : ''}${formatTok(env, entry.itemId)}`
            : (entry.dynamicLt ? `Túi ${dynLt.toLocaleString('vi-VN')} Linh Thạch` : entry.name);
          const lockedReason = soldOut
            ? `Đã hết lượt (${entry.limitPerRun}/${entry.limitPerRun})`
            : (lockedFloor ? `Cần vượt Tầng ${minFloor}` : (crystals < cost ? `Cần ${cost} Tinh Thạch` : undefined));
          return {
            index: 401 + i,
            text: `${labelTok} — ${cost} Tinh Thạch`,
            available: !soldOut && !lockedFloor && crystals >= cost,
            lockedReason,
            thoat: false,
          };
        });
        choices.push({ index: 499, text: 'Quay lại', available: true, thoat: true });
        return {
          ...origView,
          ten: 'Huyền Tháp · Bảo Khố',
          text: `Đang có: ${crystals} ${crystalTok} · Kỷ lục: Tầng ${highestFloor}.`,
          transcript: cleanTx,
          done: false,
          choices,
        };
      }

      const fDef = generateTowerFloor(nextFloor);
      const lines = [
        `Tầng hiện tại: Tầng ${nextFloor} · Kỷ lục: ${highestFloor > 0 ? `Tầng ${highestFloor}` : 'Chưa vượt'}.`,
        `Thủ tháp: ${fDef.enemyName || `Hộ Vệ Tầng ${nextFloor}`} · Thưởng vượt: +${fDef.crystal} ${crystalTok}, +${(fDef.lt ?? 0).toLocaleString('vi-VN')} linh thạch.`,
        `Đang có: ${crystals} ${crystalTok} · ${passes} ${passTok}.`,
      ];
      const choices = [
        { index: 301, text: `Khiêu chiến Tầng ${nextFloor}`, available: true, thoat: false },
      ];
      if (passes > 0) {
        choices.push({ index: 302, text: `Dùng Phá Ải Lệnh (Tầng ${nextFloor})`, available: true, thoat: false });
      }
      choices.push({ index: 310, text: `Bảo Khố Tinh Thạch (${crystals})`, available: true, thoat: false });
      choices.push({ index: 399, text: 'Rời đi', available: true, thoat: true });
      return {
        ...origView,
        ten: 'Cửu Trùng Huyền Tháp',
        text: lines.join('\n'),
        transcript: cleanTx,
        done: false,
        choices,
      };
    };
    return { buildView, doChoice };
  })();

  return { registerActions, registerRuntimeAndUI };
};

(window.tuTienMods ??= []).push({
  id: 'nam_viet',
  boot(tt, mod) {
    const trackC = (tt.__nvTrackC ??= createTrackCSystems(tt));
    tt.__nvMucDaPortraitUrl = mod.assetUrl('img/npc/muc_da_lao_nhan.webp');
    tt.__nvDonateQrUrl = typeof mod.assetUrl === 'function' ? mod.assetUrl('img/donate_qr.webp') : '';
    setTimeout(() => { try { tt.__nvMucDaNative?.syncMapTracker?.(safeState(tt)?.run); } catch {} }, 400);
    installQuocGiaValidatePatch();

    // 1. Cấu hình Ấn triện cổ phong & phân cấp nhãn bản đồ 4.4x
    const SEALS = {
      '京': { seal: mod.assetUrl('img/an/kinh_do.webp'), color: '#a31d1d', scale: 1.25 },
      '城': { seal: mod.assetUrl('img/an/thanh.webp'), color: '#b5352a', scale: 1.08 },
      '宗': { seal: mod.assetUrl('img/an/tong_mon.webp'), color: '#1f5a6e', scale: 1.12 },
      '泉': { seal: mod.assetUrl('img/an/linh_mach.webp'), color: '#2a8077', scale: 1.0 },
      '門': { seal: mod.assetUrl('img/an/bi_canh.webp'), color: '#5b3d7a', scale: 1.05 },
      '島': { seal: mod.assetUrl('img/an/hai_dao.webp'), color: '#2f5e6e', scale: 1.0 },
    };

    if (tt.ui?.mapStyle) {
      tt.ui.mapStyle({
        icons: SEALS,
        labels: {
          kinh_do:    { minZoom: 0,   size: 14,   color: '#7a1f1a', bold: true,   mark: 'big_dot',       priority: -1, padding: 6 },
          bien:       { minZoom: 0.8, size: 12,   color: '#2b5468', italic: true, mark: null,            priority: 2,  padding: 10 },
          tong_mon:   { minZoom: 1.6, size: 11.5, color: '#1f4e5f', bold: true,   mark: 'square',        priority: 4,  padding: 8 },
          thanh:      { minZoom: 1.8, size: 11.5, color: '#8c281f', bold: true,   mark: 'big_square',    priority: 5,  padding: 7 },
          dao:        { minZoom: 2.0, size: 10.5, color: '#2f4a5e', italic: true, mark: 'ring',          priority: 6,  padding: 9 },
          quan_ai:    { minZoom: 2.2, size: 10.5, color: '#4a4038',               mark: 'square',        priority: 7,  padding: 8 },
          nui:        { minZoom: 2.4, size: 10,   color: '#5a4a3a', italic: true, mark: 'small_diamond', priority: 8,  padding: 9 },
          song:       { minZoom: 2.6, size: 10,   color: '#2b5b6c', italic: true, mark: null,            priority: 9,  padding: 9 },
          phuong_thi: { minZoom: 2.8, size: 10,   color: '#8a6420',               mark: 'dot',           priority: 9,  padding: 8 },
          bi_canh:    { minZoom: 2.8, size: 10,   color: '#5b3d6b',               mark: 'diamond',       priority: 8,  padding: 8 },
          linh_mach:  { minZoom: 3.0, size: 10,   color: '#2a8077',               mark: 'ring',          priority: 9,  padding: 8 },
          rung:       { minZoom: 3.2, size: 9.5,  color: '#3b5e3c', italic: true, mark: 'dot',           priority: 11, padding: 9 },
          dong:       { minZoom: 3.4, size: 9.5,  color: '#5a4e46',               mark: 'small_diamond', priority: 11, padding: 9 },
          dam:        { minZoom: 3.5, size: 9.5,  color: '#466154', italic: true, mark: 'dot',           priority: 12, padding: 9 },
          tran:       { minZoom: 3.5, size: 9.5,  color: '#2b2b2b',               mark: 'dot',           priority: 13, padding: 10 },
          thon:       { minZoom: 5.2, size: 9,    color: '#3f3830',               mark: 'dot',           priority: 14, padding: 10 },
        },
      });
    }

    if (tt.assets?.set) {
      for (const [iconKey, cfg] of Object.entries(SEALS)) {
        if (cfg?.seal) tt.assets.set('seal', iconKey, cfg.seal);
      }
    }

    // 1b. Đăng ký ảnh 2.597 vật phẩm công bút qua tt.assets.set('item', ...)
    if (tt.assets?.set) {
      const ITEM_ICON_GROUPS = {"nv_icon_000.webp": ["item.nam_viet_dd_pk_am_cot_huyet_tram", "item.nam_viet_hk_pk_dan_cg5_b", "item.nam_viet_km2_phu_dong_du_long_tu_dien_thoa", "item.nam_viet_km6_loi_bang_phong_u_5_121", "item.nam_viet_km_r2e_47", "item.nam_viet_pm_quy_mon_chiet_hon_linh"], "nv_icon_001.webp": ["item.nam_viet_dd_cp_dao_thai_co_vo_sac_quyet", "item.nam_viet_dm_mt_lang_biang_tuyet_kiem", "item.nam_viet_hk_cp_am_cg5_a", "item.nam_viet_hk_cp_kiem_cg7_a", "item.nam_viet_km1_co_kiem_tu_tuong_phuong_kiem_quyet", "item.nam_viet_km2_huyen_thiet_tam_hoa_tu_dinh_kiem_dien", "item.nam_viet_km3_fill_j_4_loi", "item.nam_viet_km3_song_kim_tho_16", "item.nam_viet_km4_fill_l_5_vo_sac", "item.nam_viet_km4_mau_i_5_cp", "item.nam_viet_km5_fill_q_5_kim", "item.nam_viet_km6_cuu_tieu_than_loi_p1", "item.nam_viet_km8_dan_mach_kim_2x2_156", "item.nam_viet_km_f2_34", "item.nam_viet_km_f2_43", "item.nam_viet_km_f4_39", "item.nam_viet_km_r2c_49", "item.nam_viet_km_r3_097", "item.nam_viet_km_van_phap_quy_nhat_kiem_kinh", "item.nam_viet_mt_hanh_khat_tieu_dao", "item.nam_viet_mt_nhat_kiem_khai_thien"], "nv_icon_002.webp": ["item.nam_viet_bm_cuu_long_dinh_thuy_chau", "item.nam_viet_dd_pk_tram_huong_dan_dinh", "item.nam_viet_hk_pk_phong_phap_cg8_a", "item.nam_viet_km0_so_nhap_dia_hoa_chu_tuoc_linh", "item.nam_viet_km1_fill_s_4_bang", "item.nam_viet_km2_duoc_vuong_ngu_mach_lien_chau_huong_lu", "item.nam_viet_km2_truc_co_linh_dang_linh_ho_lo", "item.nam_viet_km4_mau_1x3_pk", "item.nam_viet_km5_fill_plus_5_loi", "item.nam_viet_km6_hoa_tho_bang_plus_5_123", "item.nam_viet_km8_hon_nguyen_vo_sac_p4", "item.nam_viet_km_r2b_16", "item.nam_viet_km_r2d_47", "item.nam_viet_km_r3_030", "item.nam_viet_pm_bach_cot_ma_dinh"], "nv_icon_003.webp": ["item.nam_viet_bm_hoa_lu_chinh_khi_kiem", "item.nam_viet_hk_pk_kiem_cg5_b", "item.nam_viet_km0_thai_am_khuc_xich_bang_phach_tram", "item.nam_viet_km2_fill_f_5_thuy", "item.nam_viet_km3_kim_kiem_p4", "item.nam_viet_km4_fill_l_5_bang", "item.nam_viet_km5_kim_kiem_p2", "item.nam_viet_km7_dan_mach_moc_1x2_139", "item.nam_viet_km8_dan_mach_loi_3x1_143", "item.nam_viet_km_r2d_70"], "nv_icon_004.webp": ["item.nam_viet_hk_pk_khoi_loi_cg5_b", "item.nam_viet_km4_tam_tho_am_moc_7", "item.nam_viet_km6_nam_viet_tran_quoc_p2", "item.nam_viet_km_r3_239"], "nv_icon_005.webp": ["item.nam_viet_cb_thai_co_hong_hoang_chi_bao", "item.nam_viet_hk_pk_khi_cg5_b", "item.nam_viet_km0_huyen_am_bach_ho_trao_quy_dien_giap", "item.nam_viet_km1_pha_ac_song_mach_ngang_chan_thien_kinh", "item.nam_viet_km3_fill_y_5_loi", "item.nam_viet_km3_mau_y_5_pk", "item.nam_viet_km4_mau_s_4_pk", "item.nam_viet_km5_mau_1x1_pk", "item.nam_viet_km6_phu_dong_loi_giap_p4", "item.nam_viet_km7_loi_phong_y_5_137", "item.nam_viet_km7_vosac_p_5", "item.nam_viet_km_hoan_kiem_tien_bao_tram", "item.nam_viet_than_kim_quy_giap"], "nv_icon_006.webp": ["item.nam_viet_hk_pk_the_cg7_b", "item.nam_viet_km5_dn_kim_1x2_1", "item.nam_viet_km7_bach_long_hai_trieu_p4", "item.nam_viet_km_r3_241"], "nv_icon_007.webp": ["item.nam_viet_dd_pk_ho_tay_lien_hoa_tram", "item.nam_viet_hk_pk_dan_cg8_a", "item.nam_viet_km2_tat_phong_khuc_xich_bach_hac_vu", "item.nam_viet_km6_tu_tuong_bien_di_p2", "item.nam_viet_km_r2e_59", "item.nam_viet_tb_huyen_thiet_long_trao"], "nv_icon_008.webp": ["item.nam_viet_bm_hong_bang_than_dinh", "item.nam_viet_hk_pk_dan_cg5_a", "item.nam_viet_hk_pk_the_cg6_b", "item.nam_viet_km0_so_nhap_linh_dang_linh_ho_lo", "item.nam_viet_km1_fill_t_4_bang", "item.nam_viet_km2_fill_t_5_tho", "item.nam_viet_km3_fill_i_5_vo_sac", "item.nam_viet_km4_mau_t_5_pk", "item.nam_viet_km5_fill_t_5_loi", "item.nam_viet_km6_tu_tuong_bien_di_p5", "item.nam_viet_km_f2_06", "item.nam_viet_km_r2b_33", "item.nam_viet_km_r2d_53", "item.nam_viet_km_r3_040", "item.nam_viet_pm_co_trung_bat_quai_dinh"], "nv_icon_009.webp": ["item.nam_viet_bm_phoi_son_cuoc_doc_cham", "item.nam_viet_dd_pk_hu_thien_loi_chi_cham", "item.nam_viet_dd_pk_tien_dong_hai_dinh_hai_cham", "item.nam_viet_hk_pk_am_cg7_a", "item.nam_viet_hk_pk_khi_cg7_b", "item.nam_viet_hk_pk_kim_phap_cg7_b", "item.nam_viet_hk_pk_loi_phap_cg5_a", "item.nam_viet_hk_pk_tran_cg6_a", "item.nam_viet_km0_so_nhap_an_anh_vo_thanh_tieu", "item.nam_viet_km0_vo_anh_song_mach_ngang_lac_nhan_tieu", "item.nam_viet_km1_cuu_tieu_tu_tuong_phuong_tu_dien_thoa", "item.nam_viet_km1_fill_i_5_phong", "item.nam_viet_km1_fill_plus_5_phong", "item.nam_viet_km1_luyen_khi_am_ty_am_anh_sa", "item.nam_viet_km1_luyen_khi_lac_nhan_lac_nhan_tieu", "item.nam_viet_km1_luyen_khi_thao_duoc_thanh_tieu", "item.nam_viet_km1_thanh_moc_huyen_vu_giac_thanh_tieu", "item.nam_viet_km2_ban_nguyen_ngu_phuong_trung_cung_vo_tuong_boi", "item.nam_viet_km2_than_tieu_linh_dinh_thien_loi_phu", "item.nam_viet_km2_truc_co_thao_duoc_thanh_tieu", "item.nam_viet_km2_vo_khuyet_thanh_long_trao_kim_chung", "item.nam_viet_km3_fill_plus_5_loi", "item.nam_viet_km3_loi_tieu_p4", "item.nam_viet_km4_fill_3x1_am", "item.nam_viet_km4_mau_t_4_pk", "item.nam_viet_km4_song_kim_loi_17", "item.nam_viet_km5_fill_f_5_loi", "item.nam_viet_km5_fill_p_5_loi", "item.nam_viet_km5_mau_2x1_pk", "item.nam_viet_km6_dan_mach_loi_p_5_161", "item.nam_viet_km7_bang_1x1_83", "item.nam_viet_km7_kim_hoa_loi_2x2_101", "item.nam_viet_km8_bach_long_hai_trieu_p2", "item.nam_viet_km8_loi_bang_phong_u_5_121", "item.nam_viet_km_fan_si_pan_bang_cham", "item.nam_viet_km_r2b_55", "item.nam_viet_km_r2c_48", "item.nam_viet_km_r2e_27", "item.nam_viet_km_r2e_51", "item.nam_viet_km_r3_234", "item.nam_viet_nh_thanh_phong_truc_tieu", "item.nam_viet_tb_huyet_truc_doc_tieu"], "nv_icon_010.webp": ["item.nam_viet_chi_ton_thien_co_lenh", "item.nam_viet_da_tau_tin_vat"], "nv_icon_011.webp": ["item.nam_viet_bm_thang_long_ngu_nhac_dinh", "item.nam_viet_hk_pk_dan_cg7_a", "item.nam_viet_hk_pk_thi_cg7_a", "item.nam_viet_km0_so_nhap_thach_bich_ngoc_khue", "item.nam_viet_km1_luc_truc_thong_thien_truc_duoc_dinh", "item.nam_viet_km2_fill_u_5_tho", "item.nam_viet_km3_fill_l_5_vo_sac", "item.nam_viet_km4_tam_moc_tho_thuy_5", "item.nam_viet_km5_mau_plus_5_pk", "item.nam_viet_km7_bang_am_1x2_87", "item.nam_viet_km_nam_hai_hoa_chau_dinh", "item.nam_viet_km_r2b_45", "item.nam_viet_km_r2d_85", "item.nam_viet_km_r3_048", "item.nam_viet_pm_dong_dinh_bat_nha_chung"], "nv_icon_012.webp": ["item.nam_viet_db_tan_vien_son_thanh_quyet", "item.nam_viet_hk_cp_am_phap_cg5_a", "item.nam_viet_hk_cp_doc_cg6_a", "item.nam_viet_hk_cp_moc_phap_cg7_a", "item.nam_viet_km0_so_nhap_truong_xuan_truong_sinh_quyet", "item.nam_viet_km2_fill_l_5_moc", "item.nam_viet_km2_truc_co_bach_thao_thao_kinh", "item.nam_viet_km3_fill_t_4_moc", "item.nam_viet_km4_dn_moc_1x2_1", "item.nam_viet_km4_fill_y_5_vo_sac", "item.nam_viet_km5_fill_i_4_moc", "item.nam_viet_km5_tam_tai_bo_p3", "item.nam_viet_km6_moc_thuy_hoa_y_5_136", "item.nam_viet_km7_thanh_de_truong_sinh_p1", "item.nam_viet_km_cuu_chuyen_tien_dan_kinh", "item.nam_viet_km_f1_09", "item.nam_viet_km_f1_33", "item.nam_viet_km_f1_51", "item.nam_viet_km_f2_44", "item.nam_viet_km_f4_15", "item.nam_viet_km_f5_56", "item.nam_viet_km_r2a_16", "item.nam_viet_km_r2a_49", "item.nam_viet_km_r2d_84", "item.nam_viet_km_r2e_37", "item.nam_viet_km_r3_010", "item.nam_viet_km_r3_023", "item.nam_viet_km_r3_041", "item.nam_viet_km_r3_057", "item.nam_viet_km_r3_069", "item.nam_viet_km_r3_099", "item.nam_viet_km_r3_267", "item.nam_viet_pm_cuong_thi_luyen_cot_quyet"], "nv_icon_013.webp": ["item.nam_viet_dd_xe_chim_lac_thien_dieu", "item.nam_viet_tp_xe_thuyen_rong_nhi_ha"], "nv_icon_014.webp": ["item.nam_viet_dm_mt_hoang_sa_thach_tran", "item.nam_viet_hk_cp_am_cg8_a", "item.nam_viet_hk_cp_am_phap_cg7_a", "item.nam_viet_hk_cp_khoi_loi_cg6_a", "item.nam_viet_hk_cp_ngu_thu_cg7_a", "item.nam_viet_hk_cp_thi_cg8_a", "item.nam_viet_km0_mac_uyen_linh_dinh_mat_dien", "item.nam_viet_km0_van_lang_cuu_le_tam_phap", "item.nam_viet_km1_fill_y_5_tho", "item.nam_viet_km1_luyen_khi_tich_tinh_vo_tuong_kinh", "item.nam_viet_km1_vo_khuyet_ngu_phuong_trung_cung_tam_phap", "item.nam_viet_km2_fill_u_5_moc", "item.nam_viet_km2_thuy_trieu_ngu_hanh_nghich_ky_trieu_tich_quyet", "item.nam_viet_km3_fill_s_4_vo_sac", "item.nam_viet_km3_mau_j_4_cp", "item.nam_viet_km4_am_uyen_p3", "item.nam_viet_km4_fill_y_5_moc", "item.nam_viet_km4_fill_z_4_kim", "item.nam_viet_km4_tam_kim_thuy_bang_6", "item.nam_viet_km5_dn_thuy_1x1_0", "item.nam_viet_km5_mau_j_4_cp", "item.nam_viet_km5_tho_nhac_p3", "item.nam_viet_km6_ngu_hanh_dao_tong_p5", "item.nam_viet_km7_dan_mach_kim_1x1_138", "item.nam_viet_km7_lac_viet_hoang_co_p4", "item.nam_viet_km7_vosac_l_4", "item.nam_viet_km8_hon_nguyen_vo_sac_p1", "item.nam_viet_km8_tho_loi_bang_f_5_134", "item.nam_viet_km8_vosac_t_4", "item.nam_viet_km_f1_28", "item.nam_viet_km_f2_23", "item.nam_viet_km_f3_01", "item.nam_viet_km_f3_16", "item.nam_viet_km_f4_09", "item.nam_viet_km_f5_14", "item.nam_viet_km_f5_47", "item.nam_viet_km_lam_son_hoa_van_quyet", "item.nam_viet_km_r2a_03", "item.nam_viet_km_r2b_13", "item.nam_viet_km_r2c_30", "item.nam_viet_km_r2e_18", "item.nam_viet_km_r3_080", "item.nam_viet_km_r3_107", "item.nam_viet_km_r3_152", "item.nam_viet_km_r3_257", "item.nam_viet_km_thien_nam_tien_kiem_kinh", "item.nam_viet_mr_am_u_minh_huyen_vu_quyet", "item.nam_viet_mr_phong_kiem_cuu_long_quyet", "item.nam_viet_pm_lam_son_co_trung_quyet", "item.nam_viet_thang_long_kiem_kinh"], "nv_icon_015.webp": ["item.nam_viet_banh_chung_ngu_hanh"], "nv_icon_016.webp": ["item.nam_viet_dp_phu_am_binh_truyen_lenh", "item.nam_viet_km0_bach_kim_don_huyet_kim_kinh", "item.nam_viet_km1_fill_j_4_loi", "item.nam_viet_km1_kinh_phong_tam_tai_ngang_kiem_y", "item.nam_viet_km2_thai_bach_ngu_hanh_ky_bi_luc", "item.nam_viet_km3_fill_y_5_kim", "item.nam_viet_km3_tam_kim_tho_hoa_0", "item.nam_viet_km4_song_kim_phong_0", "item.nam_viet_km5_kiem_cot_bo_p3", "item.nam_viet_km6_dan_mach_kim_1x1_138", "item.nam_viet_km6_dan_mach_kim_2x2_156", "item.nam_viet_km8_kim_moc_2x1_88", "item.nam_viet_km_f2_36", "item.nam_viet_km_f5_16", "item.nam_viet_km_f5_74", "item.nam_viet_km_r3_167", "item.nam_viet_km_r3_322"], "nv_icon_017.webp": ["item.nam_viet_dp_phu_do_duong_nam_quan", "item.nam_viet_dp_phu_ho_than_den_hung", "item.nam_viet_km0_huyen_thiet_song_mach_ngang_kiem_quyet", "item.nam_viet_km1_fill_l_4_moc", "item.nam_viet_km1_luyen_khi_thanh_kiem_kim_kinh", "item.nam_viet_km2_tich_lich_kim_tu_tuong_phuong_kiem_quyet", "item.nam_viet_km3_kiem_cot_bo_p1", "item.nam_viet_km3_tam_kim_tho_hoa_8", "item.nam_viet_km4_song_kim_tho_16", "item.nam_viet_km5_kiem_cot_bo_p5", "item.nam_viet_km6_ho_phach_am_hon_p1", "item.nam_viet_km7_ngu_hanh_dao_tong_p3", "item.nam_viet_km8_kim_moc_thuy_u_5_120", "item.nam_viet_km_f3_18", "item.nam_viet_km_f5_17", "item.nam_viet_km_f5_76", "item.nam_viet_km_r3_175", "item.nam_viet_km_r3_324"], "nv_icon_018.webp": ["item.nam_viet_bach_viet_van_co_chan_kinh", "item.nam_viet_dd_cp_am_ty_trieu_hon_quyet", "item.nam_viet_dd_cp_hu_u_minh_moc_linh_quyet", "item.nam_viet_dd_cp_linh_phu_chi_huyen", "item.nam_viet_dd_cp_truong_son_thiet_cot_cong", "item.nam_viet_hk_cp_am_phap_cg8_a", "item.nam_viet_hk_cp_am_sat_cg7_a", "item.nam_viet_hk_cp_khoi_loi_cg8_a", "item.nam_viet_hk_cp_nho_cg6_a", "item.nam_viet_hk_cp_tho_phap_cg5_a", "item.nam_viet_km0_so_nhap_bach_hac_phong_quyet", "item.nam_viet_km1_an_anh_ngu_phuong_trung_cung_u_minh_kinh", "item.nam_viet_km1_hau_tho_phuong_duc_ban_thach_cong", "item.nam_viet_km1_mac_uyen_bach_ho_trao_an_tuc_quyet", "item.nam_viet_km2_an_anh_song_mach_doc_am_anh_dien", "item.nam_viet_km2_fill_u_5_vo_sac", "item.nam_viet_km2_truc_co_hoang_tho_tran_nhac_quyet", "item.nam_viet_km3_fill_t_4_phong", "item.nam_viet_km3_mau_q_5_cp", "item.nam_viet_km4_dn_kim_1x1_0", "item.nam_viet_km4_fill_z_4_tho", "item.nam_viet_km4_mau_j_4_cp", "item.nam_viet_km4_thiet_hoang_bo_p1", "item.nam_viet_km5_fill_3x1_kim", "item.nam_viet_km5_mau_l_5_cp", "item.nam_viet_km5_vo_cuc_p3", "item.nam_viet_km6_thai_bach_kiem_p1", "item.nam_viet_km7_dan_mach_loi_2x1_152", "item.nam_viet_km7_loi_bang_am_i_4_104", "item.nam_viet_km7_vosac_l_5", "item.nam_viet_km8_hon_nguyen_vo_sac_p5", "item.nam_viet_km8_tho_loi_s_4_112", "item.nam_viet_km8_vosac_y_5", "item.nam_viet_km_f1_32", "item.nam_viet_km_f2_24", "item.nam_viet_km_f3_04", "item.nam_viet_km_f3_25", "item.nam_viet_km_f4_12", "item.nam_viet_km_f5_15", "item.nam_viet_km_f5_49", "item.nam_viet_km_hoan_kiem_tinh_y_quyet", "item.nam_viet_km_r2a_10", "item.nam_viet_km_r2b_20", "item.nam_viet_km_r2c_38", "item.nam_viet_km_r2e_29", "item.nam_viet_km_r3_082", "item.nam_viet_km_r3_111", "item.nam_viet_km_r3_160", "item.nam_viet_km_r3_269", "item.nam_viet_km_u_minh_van_co_quyet", "item.nam_viet_pm_han_thi_bat_hu_dao_kinh"], "nv_icon_019.webp": ["item.nam_viet_dd_tru_vat_dong_thien_lac_viet", "item.nam_viet_mr_tru_vat_tui_tho_cam_tay_bac"], "nv_icon_020.webp": ["item.nam_viet_hk_pk_am_phap_cg6_b", "item.nam_viet_hk_pk_hop_hoan_cg5_a", "item.nam_viet_km3_dn_phong_1x1_0", "item.nam_viet_km7_am_2x1_91", "item.nam_viet_km_r3_004", "item.nam_viet_thien_ly_bat_quai_ban"], "nv_icon_021.webp": ["item.nam_viet_bm_phoi_hong_mong_dao_thai", "item.nam_viet_hk_pk_kim_phap_cg6_a", "item.nam_viet_km2_fill_i_5_tho", "item.nam_viet_km4_fill_t_5_am", "item.nam_viet_km8_ngu_hanh_dao_tong_p4"], "nv_icon_022.webp": ["item.nam_viet_bm_lac_viet_cuu_chau_kiem", "item.nam_viet_hk_pk_kiem_cg6_a", "item.nam_viet_km0_thai_bach_bach_ho_trao_ho_tam_kinh", "item.nam_viet_km2_fill_l_3_thuy", "item.nam_viet_km3_mau_l_3_pk", "item.nam_viet_km4_kiem_cot_bo_p4", "item.nam_viet_km5_mau_1x3_pk", "item.nam_viet_km7_dan_mach_phong_1x2_163", "item.nam_viet_km8_kim_hoa_loi_2x2_101", "item.nam_viet_km_thang_long_tu_kiem"], "nv_icon_023.webp": ["item.nam_viet_dp_phu_ngu_loi_dinh_lang", "item.nam_viet_dp_tran_tam_tai_dong_son", "item.nam_viet_km0_so_nhap_thanh_kiem_kim_kinh", "item.nam_viet_km1_fill_l_4_phong", "item.nam_viet_km1_thanh_kiem_don_huyet_kim_kinh", "item.nam_viet_km2_truc_co_thanh_kiem_kim_kinh", "item.nam_viet_km3_mau_i_5_cp", "item.nam_viet_km4_kiem_cot_bo_p3", "item.nam_viet_km4_tam_kim_phong_loi_10", "item.nam_viet_km5_kim_kiem_p1", "item.nam_viet_km6_lac_viet_hoang_co_p4", "item.nam_viet_km7_thai_bach_kiem_p1", "item.nam_viet_km8_phu_dong_loi_giap_p1", "item.nam_viet_km_f3_22", "item.nam_viet_km_f5_18", "item.nam_viet_km_f5_77", "item.nam_viet_km_r3_183", "item.nam_viet_km_r3_326"], "nv_icon_024.webp": ["item.nam_viet_dm_tq_hoa_lu_long_quyen", "item.nam_viet_nl_hoang_lien_tinh_ngoc", "item.nam_viet_tq_hong_linh_kiem_y", "item.nam_viet_tq_trieu_tich_nhiep_hon"], "nv_icon_025.webp": ["item.nam_viet_hk_pk_am_sat_cg7_b", "item.nam_viet_hk_pk_hop_hoan_cg6_a", "item.nam_viet_km3_fill_1x3_vo_sac", "item.nam_viet_km7_am_3x1_97", "item.nam_viet_km_r3_006"], "nv_icon_026.webp": ["item.nam_viet_dd_phu_cuu_thien_loi_van"], "nv_icon_027.webp": ["item.nam_viet_bm_hung_vuong_bat_quai_an", "item.nam_viet_cb_thien_co_vo_cuc_an", "item.nam_viet_hk_pk_ma_huyet_cg7_b", "item.nam_viet_km1_dia_hoa_ngu_hanh_nghich_ky_chu_tuoc_linh", "item.nam_viet_km4_fill_2x2_vo_sac", "item.nam_viet_km5_song_thuy_phong_7", "item.nam_viet_km_ha_long_thuy_ngoc_an", "item.nam_viet_km_r2d_73", "item.nam_viet_km_r3_164", "item.nam_viet_km_r3_249", "item.nam_viet_km_r3_315"], "nv_icon_028.webp": ["item.nam_viet_bm_au_co_ngu_sac_linh_cam", "item.nam_viet_hk_pk_hop_hoan_cg8_a", "item.nam_viet_km1_fill_plus_5_moc", "item.nam_viet_km2_truc_co_bich_ba_bich_thuy_phien", "item.nam_viet_km3_moc_linh_p4", "item.nam_viet_km5_fill_v_5_moc", "item.nam_viet_km6_moc_1x1_79", "item.nam_viet_km6_vosac_1x3", "item.nam_viet_km6_vosac_v_5", "item.nam_viet_km_son_tinh_ngu_linh_co"], "nv_icon_029.webp": ["item.nam_viet_bm_phoi_huyet_ngoc_kiem_thai", "item.nam_viet_hk_pk_kiem_cg6_b", "item.nam_viet_km0_than_tieu_khuc_xich_chan_thien_kinh", "item.nam_viet_km2_fill_l_5_kim", "item.nam_viet_km3_mau_v_5_pk", "item.nam_viet_km4_kim_kiem_p2", "item.nam_viet_km5_mau_p_5_pk", "item.nam_viet_km7_kim_hoa_tho_j_4_107", "item.nam_viet_km8_kim_hoa_tho_j_4_107", "item.nam_viet_nh_kim_quang_van_nhan_kiem"], "nv_icon_030.webp": ["item.nam_viet_bm_thanh_long_truc_kiem", "item.nam_viet_hk_pk_kiem_cg7_a", "item.nam_viet_km0_thanh_kiem_tam_tai_ngang_kim_tram", "item.nam_viet_km2_fill_q_5_kim", "item.nam_viet_km3_song_kim_loi_17", "item.nam_viet_km4_kim_kiem_p4", "item.nam_viet_km5_mau_s_4_pk", "item.nam_viet_km7_kim_moc_hoa_z_4_113", "item.nam_viet_km8_kim_moc_1x2_85", "item.nam_viet_nt_thuan_thien_than_kiem"], "nv_icon_031.webp": ["item.nam_viet_hk_lenh_cg5", "item.nam_viet_thien_co_lenh"], "nv_icon_032.webp": [], "nv_icon_033.webp": ["item.nam_viet_hk_lenh_cg6"], "nv_icon_034.webp": ["item.nam_viet_km0_van_vu_khuc_xich_long_lan_thuan", "item.nam_viet_km5_song_kim_loi_17", "item.nam_viet_km7_ho_phach_am_hon_p3", "item.nam_viet_km_r3_245"], "nv_icon_035.webp": ["item.nam_viet_dd_duoc_huyet_linh_chi_truong_son", "item.nam_viet_ld_loi_kich_tu_truc"], "nv_icon_036.webp": ["item.nam_viet_km1_luyen_khi_cuu_dinh_dia_hoang_dinh", "item.nam_viet_km5_song_kim_tho_1", "item.nam_viet_km7_hon_nguyen_vo_sac_p2", "item.nam_viet_km_r3_247"], "nv_icon_037.webp": ["item.nam_viet_bm_phu_dong_thiet_tien", "item.nam_viet_dd_pk_tien_thuy_nguyet_tien_kinh", "item.nam_viet_hk_pk_am_sat_cg5_a", "item.nam_viet_hk_pk_ma_huyet_cg5_a", "item.nam_viet_hk_pk_phu_cg7_a", "item.nam_viet_km0_van_lang_cuu_le_dang_tien", "item.nam_viet_km3_fill_v_5_hoa", "item.nam_viet_km4_fill_2x2_hoa", "item.nam_viet_km5_dn_hoa_1x1_0", "item.nam_viet_km_r2a_02", "item.nam_viet_km_r2a_33", "item.nam_viet_km_r2b_67", "item.nam_viet_km_tan_vien_ngu_thu_tien_an"], "nv_icon_038.webp": ["item.nam_viet_ds_che_tan_cuong_thai_nguyen", "item.nam_viet_ds_tien_tra_yen_tu_8"], "nv_icon_039.webp": ["item.nam_viet_dd_pk_tien_phong_bo_van_ly_oa", "item.nam_viet_km7_tu_tuong_bien_di_p4"], "nv_icon_040.webp": ["item.nam_viet_km1_luyen_khi_thach_bich_ngoc_khue", "item.nam_viet_km5_tho_nhac_p2", "item.nam_viet_km7_hon_nguyen_vo_sac_p4", "item.nam_viet_km_r3_252"], "nv_icon_041.webp": ["item.nam_viet_dp_phu_tang_hinh_ho_tay", "item.nam_viet_km0_thiet_huyet_linh_dinh_chan_quyet", "item.nam_viet_km1_fill_q_5_kim", "item.nam_viet_km2_fill_1x2_kim", "item.nam_viet_km3_fill_2x1_loi", "item.nam_viet_km3_mau_t_4_cp", "item.nam_viet_km4_kiem_cot_bo_p5", "item.nam_viet_km4_tam_kim_phong_loi_2", "item.nam_viet_km5_kim_kiem_p3", "item.nam_viet_km6_nam_viet_tran_quoc_p1", "item.nam_viet_km7_thien_kiem_vo_cuc_p1", "item.nam_viet_km8_thai_bach_kiem_p1", "item.nam_viet_km_f3_55", "item.nam_viet_km_f5_20", "item.nam_viet_km_r2c_22", "item.nam_viet_km_r3_189", "item.nam_viet_km_r3_331"], "nv_icon_042.webp": ["item.nam_viet_tp_xe_hac_giay_yen_tu"], "nv_icon_043.webp": ["item.nam_viet_bm_linh_quy_tran_hai_an", "item.nam_viet_hk_pk_moc_phap_cg7_a", "item.nam_viet_km1_fill_3x1_moc", "item.nam_viet_km4_fill_3x1_bang", "item.nam_viet_km5_tam_thuy_bang_am_11", "item.nam_viet_km_nam_hai_bang_long_an", "item.nam_viet_km_r2d_79", "item.nam_viet_km_r3_170", "item.nam_viet_km_r3_262", "item.nam_viet_km_r3_318"], "nv_icon_044.webp": ["item.nam_viet_pt_liet_khong_than_si"], "nv_icon_045.webp": ["item.nam_viet_bm_lac_long_giao_kinh", "item.nam_viet_hk_pk_ma_cg8_b", "item.nam_viet_km1_fill_plus_5_loi", "item.nam_viet_km3_fill_t_5_loi", "item.nam_viet_km4_mau_q_5_pk", "item.nam_viet_km6_ho_phach_am_hon_p2", "item.nam_viet_km8_dan_mach_hoa_l_5_159", "item.nam_viet_km_r2e_39", "item.nam_viet_km_r3_168"], "nv_icon_046.webp": ["item.nam_viet_bao_do_manh_3", "item.nam_viet_dp_giai_doc_u_minh_phuong", "item.nam_viet_dp_phu_tran_ma_van_kiep", "item.nam_viet_km1_canh_kim_ngu_hanh_ky_bi_luc", "item.nam_viet_km1_fill_s_4_phong", "item.nam_viet_km2_fill_s_4_kim", "item.nam_viet_km3_fill_3x1_kim", "item.nam_viet_km3_song_kim_loi_2", "item.nam_viet_km4_kim_kiem_p1", "item.nam_viet_km4_tam_kim_tho_hoa_0", "item.nam_viet_km5_mau_1x1_cp", "item.nam_viet_km6_nam_viet_tran_quoc_p5", "item.nam_viet_km7_tu_tuong_bien_di_p3", "item.nam_viet_km8_thien_kiem_vo_cuc_p1", "item.nam_viet_km_f4_37", "item.nam_viet_km_f5_46", "item.nam_viet_km_r2c_36"], "nv_icon_047.webp": ["item.nam_viet_dc_cuu_cung_tran_ky_7", "item.nam_viet_dd_pk_bat_quai_tran_ky", "item.nam_viet_hk_pk_tran_cg5_b", "item.nam_viet_km2_fill_l_4_phong", "item.nam_viet_km5_fill_l_5_vo_sac", "item.nam_viet_km6_hon_nguyen_vo_sac_p2", "item.nam_viet_km7_vosac_1x3", "item.nam_viet_km_r2b_21", "item.nam_viet_km_r2c_17"], "nv_icon_048.webp": ["item.nam_viet_dd_pk_hu_cuu_long_thuy_an", "item.nam_viet_hk_pk_ngu_thu_cg7_a", "item.nam_viet_km1_fill_f_5_moc", "item.nam_viet_km4_fill_f_5_kim", "item.nam_viet_km5_tam_thuy_bang_am_3", "item.nam_viet_km_r2a_11", "item.nam_viet_km_r2d_93", "item.nam_viet_km_r3_178", "item.nam_viet_km_r3_270", "item.nam_viet_km_r3_320"], "nv_icon_049.webp": ["item.nam_viet_chu_tuoc_nam_hai_dinh", "item.nam_viet_dc_thai_cuc_dan_dinh", "item.nam_viet_hk_pk_doc_cg6_a", "item.nam_viet_hk_pk_tho_phap_cg6_a", "item.nam_viet_km0_so_nhap_thai_duong_liet_hoa_phien", "item.nam_viet_km1_luyen_khi_linh_dang_linh_ho_lo", "item.nam_viet_km2_fill_v_5_tho", "item.nam_viet_km3_fill_p_5_vo_sac", "item.nam_viet_km4_tho_nhac_p4", "item.nam_viet_km5_song_moc_am_5", "item.nam_viet_km7_dan_mach_bang_l_3_153", "item.nam_viet_km_r2a_06", "item.nam_viet_km_r2c_06", "item.nam_viet_km_r2d_97", "item.nam_viet_km_r3_056", "item.nam_viet_van_linh_ho_thien_dinh"], "nv_icon_050.webp": ["item.nam_viet_db_linh_son_ngu_nhac_kinh", "item.nam_viet_hk_pk_ma_huyet_cg8_b", "item.nam_viet_km1_fill_s_4_kim", "item.nam_viet_km3_fill_u_5_phong", "item.nam_viet_km5_dn_am_1x3_1", "item.nam_viet_km6_phong_f_5_135", "item.nam_viet_km8_moc_hoa_loi_p_5_115", "item.nam_viet_km_r2e_64", "item.nam_viet_km_r3_174"], "nv_icon_051.webp": ["item.nam_viet_db_hoang_sa_dinh_hai_chau", "item.nam_viet_dc_hu_khong_dan_lo", "item.nam_viet_dc_tien_tuyen_ho_lo_8", "item.nam_viet_hk_pk_hoa_phap_cg7_a", "item.nam_viet_hk_pk_tho_phap_cg7_a", "item.nam_viet_km0_thach_bich_song_mach_ngang_dia_hoang_dinh", "item.nam_viet_km1_quy_nhat_thien_tru_chan_nguyen_dinh", "item.nam_viet_km2_fill_z_4_hoa", "item.nam_viet_km3_thiet_hoang_bo_p2", "item.nam_viet_km4_vo_cuc_p2", "item.nam_viet_km5_song_moc_hoa_19", "item.nam_viet_km7_huyen_minh_han_ngoc_p2", "item.nam_viet_km_r2a_13", "item.nam_viet_km_r2c_14", "item.nam_viet_km_r3_002", "item.nam_viet_km_r3_062"], "nv_icon_052.webp": ["item.nam_viet_dd_phu_huyen_thien_hoi_xuan", "item.nam_viet_phu_thien_co_tam_bao", "item.nam_viet_pl_u_minh_toa_hon_phu"], "nv_icon_053.webp": ["item.nam_viet_dh_u_minh_co_diem"], "nv_icon_054.webp": ["item.nam_viet_dd_cp_hu_hop_hoan_mong_hoa_quyet", "item.nam_viet_hk_cp_am_cg6_a", "item.nam_viet_hk_cp_am_cg7_a", "item.nam_viet_hk_cp_dan_cg5_a", "item.nam_viet_hk_cp_ma_cg5_a", "item.nam_viet_hk_cp_ngu_thu_cg8_a", "item.nam_viet_hk_cp_tran_cg7_a", "item.nam_viet_km0_huyen_thuy_thanh_long_trao_thuy_kinh", "item.nam_viet_km0_so_nhap_tich_diet_an_tuc_quyet", "item.nam_viet_km1_fill_f_5_bang", "item.nam_viet_km1_fill_plus_5_bang", "item.nam_viet_km1_fill_y_5_kim", "item.nam_viet_km1_luyen_khi_han_nguc_bang_kinh", "item.nam_viet_km1_u_minh_ban_xa_da_hanh_luc", "item.nam_viet_km2_fill_2x1_thuy", "item.nam_viet_km2_fill_s_4_bang", "item.nam_viet_km2_quy_coc_tu_tuong_phuong_am_hon_quyet", "item.nam_viet_km3_bang_ngoc_p1", "item.nam_viet_km3_fill_3x1_am", "item.nam_viet_km3_fill_v_5_bang", "item.nam_viet_km3_song_thuy_am_8", "item.nam_viet_km4_dn_thuy_1x1_0", "item.nam_viet_km4_fill_s_4_am", "item.nam_viet_km4_mau_t_5_cp", "item.nam_viet_km4_song_moc_thuy_18", "item.nam_viet_km5_fill_3x1_bang", "item.nam_viet_km5_mau_2x2_cp", "item.nam_viet_km5_song_thuy_am_8", "item.nam_viet_km6_bach_long_hai_trieu_p1", "item.nam_viet_km6_huyen_minh_han_ngoc_p1", "item.nam_viet_km6_thien_kiem_vo_cuc_p3", "item.nam_viet_km7_bang_phong_p_5_116", "item.nam_viet_km7_phong_am_v_5_126", "item.nam_viet_km8_bach_long_hai_trieu_p1", "item.nam_viet_km8_dan_mach_phong_1x3_154", "item.nam_viet_km8_thien_kiem_vo_cuc_p3", "item.nam_viet_km_f1_54", "item.nam_viet_km_f2_39", "item.nam_viet_km_f3_05", "item.nam_viet_km_f3_38", "item.nam_viet_km_f5_29", "item.nam_viet_km_r2a_26", "item.nam_viet_km_r2d_03", "item.nam_viet_km_r2d_30", "item.nam_viet_km_r2d_54", "item.nam_viet_km_r2d_71", "item.nam_viet_km_r3_121", "item.nam_viet_km_r3_144", "item.nam_viet_km_r3_209", "item.nam_viet_km_r3_231", "item.nam_viet_km_truong_sa_han_hai_quyet", "item.nam_viet_nh_cuu_dinh_son_ha_dao_kinh", "item.nam_viet_nh_hoang_lien_tran_nhac_kinh"], "nv_icon_055.webp": ["item.nam_viet_hk_pk_am_cg8_b", "item.nam_viet_hk_pk_moc_phap_cg8_b", "item.nam_viet_km1_luyen_khi_bang_tam_bang_tam_kinh", "item.nam_viet_km3_tho_nhac_p2", "item.nam_viet_km5_fill_1x2_am", "item.nam_viet_km7_dan_mach_hoa_l_3_141", "item.nam_viet_km8_moc_hoa_tho_l_5_127", "item.nam_viet_km_r3_176", "item.nam_viet_nh_dong_thau_ho_tam_kinh", "item.nam_viet_tb_hon_nguyen_dai_tu_linh", "item.nam_viet_tb_tan_linh_hu_vo_tran"], "nv_icon_056.webp": ["item.nam_viet_cb_cuu_chau_van_ly_do", "item.nam_viet_hk_pk_loi_phap_cg5_b", "item.nam_viet_km2_fill_plus_5_tho", "item.nam_viet_km2_thien_loi_thanh_long_trao_loi_linh_chau", "item.nam_viet_km4_fill_2x1_moc", "item.nam_viet_km7_am_q_5_119", "item.nam_viet_km8_vosac_1x2", "item.nam_viet_km_f5_07", "item.nam_viet_km_r2e_07", "item.nam_viet_km_r3_130"], "nv_icon_057.webp": ["item.nam_viet_dd_cp_hu_hoa_diem_luyen_dan_quyet", "item.nam_viet_dd_cp_tien_cuu_phuong_phong_than_quyet", "item.nam_viet_dp_tran_bach_dang_thuy", "item.nam_viet_hk_cp_am_phap_cg6_a", "item.nam_viet_hk_cp_ma_cg8_a", "item.nam_viet_km1_co_kiem_tam_tai_ngang_kiem_dien", "item.nam_viet_km1_fill_t_5_tho", "item.nam_viet_km2_fill_z_4_kim", "item.nam_viet_km3_fill_f_5_kim", "item.nam_viet_km3_song_kim_phong_0", "item.nam_viet_km4_kim_kiem_p3", "item.nam_viet_km4_tam_kim_tho_hoa_8", "item.nam_viet_km5_song_kim_tho_16", "item.nam_viet_km6_thanh_de_truong_sinh_p1", "item.nam_viet_km8_dan_mach_kim_1x1_138", "item.nam_viet_km_f2_12", "item.nam_viet_km_f4_38", "item.nam_viet_km_f5_48", "item.nam_viet_km_r2c_42", "item.nam_viet_nh_cuu_thien_thang_phong_tien_kinh", "item.nam_viet_pm_cuu_vi_thien_ho_kinh"], "nv_icon_058.webp": ["item.nam_viet_bm_van_xuan_huyen_bang_kiem", "item.nam_viet_hk_pk_kiem_cg7_b", "item.nam_viet_km1_fill_1x3_phong", "item.nam_viet_km2_fill_u_5_kim", "item.nam_viet_km3_song_kim_phong_15", "item.nam_viet_km4_mau_3x1_pk", "item.nam_viet_km5_mau_t_4_pk", "item.nam_viet_km7_loi_bang_phong_u_5_121", "item.nam_viet_km8_kim_moc_hoa_i_5_131", "item.nam_viet_tb_bach_hac_thanh_suong"], "nv_icon_059.webp": ["item.nam_viet_hk_pk_bang_phap_cg6_b", "item.nam_viet_hk_pk_khi_cg7_a", "item.nam_viet_km3_fill_f_5_vo_sac", "item.nam_viet_km7_bach_long_hai_trieu_p2", "item.nam_viet_km_r3_013"], "nv_icon_060.webp": ["item.nam_viet_bach_dang_han_giang_kinh", "item.nam_viet_dd_cp_tien_vo_cuc_dao_tam_an", "item.nam_viet_hk_cp_am_sat_cg5_a", "item.nam_viet_hk_cp_hoa_phap_cg5_a", "item.nam_viet_hk_cp_hoa_phap_cg7_a", "item.nam_viet_hk_cp_ma_huyet_cg7_a", "item.nam_viet_km0_so_nhap_hoa_lan_hoa_quyet", "item.nam_viet_km2_fill_l_5_hoa", "item.nam_viet_km3_fill_1x2_hoa", "item.nam_viet_km3_song_hoa_tho_10", "item.nam_viet_km4_hoa_diem_p1", "item.nam_viet_km4_mau_y_5_cp", "item.nam_viet_km5_fill_2x1_hoa", "item.nam_viet_km6_dan_mach_hoa_1x1_150", "item.nam_viet_km8_cuu_tieu_than_loi_p3", "item.nam_viet_km_f1_40", "item.nam_viet_km_f3_06", "item.nam_viet_km_f3_40", "item.nam_viet_km_f5_35", "item.nam_viet_km_lac_viet_bat_diet_the_kinh", "item.nam_viet_km_r2b_24", "item.nam_viet_km_r3_129", "item.nam_viet_nh_thai_bach_canh_kim_tien_kinh", "item.nam_viet_pm_co_viet_huyet_hai_ma_kinh", "item.nam_viet_pm_huyet_sat_tam_quyet", "item.nam_viet_pm_thien_trung_doc_kinh"], "nv_icon_061.webp": ["item.nam_viet_dd_pk_tien_thien_kiep_loi_an", "item.nam_viet_hk_pk_ngu_thu_cg7_b", "item.nam_viet_km1_fill_l_5_phong", "item.nam_viet_km4_fill_u_5_thuy", "item.nam_viet_km5_vo_cuc_p4", "item.nam_viet_km_r2b_23", "item.nam_viet_km_r2e_44", "item.nam_viet_km_r3_180", "item.nam_viet_km_r3_279", "item.nam_viet_km_r3_323"], "nv_icon_062.webp": ["item.nam_viet_bm_phoi_chu_sa_hoa_linh", "item.nam_viet_bm_tan_vien_bach_ngoc_but", "item.nam_viet_hk_pk_quy_cg5_b", "item.nam_viet_km2_fill_z_4_moc", "item.nam_viet_km4_fill_j_4_moc", "item.nam_viet_km6_dan_mach_bang_l_3_153", "item.nam_viet_km_r2c_29", "item.nam_viet_km_r2c_35", "item.nam_viet_km_r3_042", "item.nam_viet_km_r3_281"], "nv_icon_063.webp": ["item.nam_viet_km1_luyen_khi_thuy_trieu_long_lan_thuan", "item.nam_viet_km5_tho_nhac_p4", "item.nam_viet_km8_chu_tuoc_dan_hoa_p4", "item.nam_viet_km_r3_254"], "nv_icon_064.webp": ["item.nam_viet_dd_pk_tien_xich_diem_than_thuong", "item.nam_viet_km0_luu_thuy_tam_tai_doc_ngoc_doi", "item.nam_viet_km1_fill_l_4_kim", "item.nam_viet_km2_hoa_lan_huyen_vu_giac_dan_lo", "item.nam_viet_km3_thuy_trieu_p2", "item.nam_viet_km5_fill_i_5_hoa", "item.nam_viet_km6_kim_moc_hoa_i_5_131", "item.nam_viet_km_r2d_02"], "nv_icon_065.webp": ["item.nam_viet_tp_trung_ga_chin_cua"], "nv_icon_066.webp": ["item.nam_viet_ds_yen_sao_cu_lao_cham"], "nv_icon_067.webp": ["item.nam_viet_hk_pk_bang_phap_cg8_a", "item.nam_viet_km1_fill_3x1_loi", "item.nam_viet_km2_liet_duong_phuong_duc_xich_viem_luan", "item.nam_viet_km5_fill_t_5_hoa", "item.nam_viet_km7_hoa_1x1_81", "item.nam_viet_nh_phong_van_hoan_vu_luan"], "nv_icon_068.webp": ["item.nam_viet_hk_pk_am_cg6_b", "item.nam_viet_hk_pk_dan_cg6_b", "item.nam_viet_hk_pk_khoi_loi_cg5_a", "item.nam_viet_km3_fill_q_5_moc", "item.nam_viet_km7_cuu_u_van_doc_p2", "item.nam_viet_km_r3_019"], "nv_icon_069.webp": ["item.nam_viet_quan_luong_dan", "item.nam_viet_tra_thach_thuy"], "nv_icon_070.webp": ["item.nam_viet_dd_cp_dao_dai_phong_van_dao_quyet", "item.nam_viet_dd_cp_hu_nam_hai_phong_van_kinh", "item.nam_viet_dd_cp_tien_dong_hai_thuy_than_kinh", "item.nam_viet_dd_cp_van_kiep_tran_phu_luc", "item.nam_viet_dm_mt_hoa_lu_long_quyen", "item.nam_viet_dm_mt_thien_co_van_tuong", "item.nam_viet_dm_mt_u_minh_doc_kinh", "item.nam_viet_hk_cp_dan_cg7_a", "item.nam_viet_hk_cp_hop_hoan_cg6_a", "item.nam_viet_hk_cp_nho_cg5_a", "item.nam_viet_km4_phong_van_p1", "item.nam_viet_km_f3_09", "item.nam_viet_km_minh_phu_am_sat_chan_kinh", "item.nam_viet_km_nhi_ha_thuy_long_quyet", "item.nam_viet_km_r3_133", "item.nam_viet_pm_yen_tu_thien_tam_quyet"], "nv_icon_071.webp": ["item.nam_viet_dd_pk_hu_hong_ha_thuy_chau", "item.nam_viet_hk_pk_ma_cg7_b", "item.nam_viet_km2_fill_q_5_bang", "item.nam_viet_km3_fill_j_4_bang", "item.nam_viet_km4_fill_t_4_phong", "item.nam_viet_km7_dan_mach_loi_p_5_161", "item.nam_viet_km8_vosac_1x3", "item.nam_viet_km_r2c_08", "item.nam_viet_km_r2e_24", "item.nam_viet_km_r3_134"], "nv_icon_072.webp": ["item.nam_viet_bm_dong_son_loi_co", "item.nam_viet_km1_fill_2x1_thuy", "item.nam_viet_km1_fill_q_5_phong", "item.nam_viet_km2_truc_co_dia_hoa_chu_tuoc_linh", "item.nam_viet_km3_phong_van_p2", "item.nam_viet_km5_fill_v_5_vo_sac", "item.nam_viet_km6_moc_hoa_loi_p_5_115", "item.nam_viet_km6_vosac_f_5", "item.nam_viet_km7_lac_viet_hoang_co_p3", "item.nam_viet_mr_ma_thien_ma_cuu_khuc_cam"], "nv_icon_073.webp": ["item.nam_viet_dd_tru_vat_hong_hoang_bao_am", "item.nam_viet_mr_tru_vat_hop_son_mai_ha_noi", "item.nam_viet_thien_co_bao_hap", "item.nam_viet_tv_hop_the_can_khon_ho_lo"], "nv_icon_074.webp": ["item.nam_viet_dd_phu_thai_co_tran_tien"], "nv_icon_075.webp": ["item.nam_viet_ds_ruou_lang_van"], "nv_icon_076.webp": ["item.nam_viet_bm_bach_ma_van_hai_chung", "item.nam_viet_km2_truc_co_canh_kim_kim_tram", "item.nam_viet_km6_lac_viet_hoang_co_p2"], "nv_icon_077.webp": ["item.nam_viet_hk_pk_am_sat_cg6_b", "item.nam_viet_km_hoang_lien_thiet_uy"], "nv_icon_078.webp": ["item.nam_viet_cb_lac_hong_tran_the_kiem", "item.nam_viet_hk_pk_kiem_cg8_a", "item.nam_viet_km1_fill_3x1_phong", "item.nam_viet_km2_fill_v_5_kim", "item.nam_viet_km3_song_kim_tho_1", "item.nam_viet_km4_mau_l_3_pk", "item.nam_viet_km5_song_kim_phong_15", "item.nam_viet_km7_thai_bach_kiem_p2", "item.nam_viet_km8_lac_viet_hoang_co_p2", "item.nam_viet_tb_tuyet_anh_tram_phong"], "nv_icon_079.webp": ["item.nam_viet_hk_pk_doc_cg6_b", "item.nam_viet_hk_pk_khoi_loi_cg7_a", "item.nam_viet_km3_fill_v_5_moc", "item.nam_viet_km7_ho_phach_am_hon_p2", "item.nam_viet_km_r3_026"], "nv_icon_080.webp": ["item.nam_viet_bm_bach_viet_thanh_phong_phien", "item.nam_viet_km0_so_nhap_thien_phong_phong_linh_doi", "item.nam_viet_km2_fill_t_5_bang", "item.nam_viet_km3_song_hoa_phong_11", "item.nam_viet_nh_bach_ngoc_bang_phien"], "nv_icon_081.webp": ["item.nam_viet_hk_pk_am_phap_cg7_a", "item.nam_viet_hk_pk_nho_cg7_a", "item.nam_viet_km1_hon_nguyen_ngu_hanh_ky_hu_khong_kinh", "item.nam_viet_km4_mau_i_4_pk", "item.nam_viet_km6_moc_thuy_hoa_3x1_95", "item.nam_viet_km_r2b_43", "item.nam_viet_km_r3_038", "item.nam_viet_km_r3_186", "item.nam_viet_km_r3_287", "item.nam_viet_km_r3_325"], "nv_icon_082.webp": ["item.nam_viet_db_cuu_long_thien_dao_kiem", "item.nam_viet_hk_pk_kiem_cg8_b", "item.nam_viet_km1_fill_3x1_vo_sac", "item.nam_viet_km2_nam_minh_tam_tai_doc_hoa_ho_lo", "item.nam_viet_km4_bang_ngoc_p2", "item.nam_viet_km4_mau_u_5_pk", "item.nam_viet_km6_chu_tuoc_dan_hoa_p2", "item.nam_viet_km7_thien_kiem_vo_cuc_p2", "item.nam_viet_km8_lac_viet_hoang_co_p3", "item.nam_viet_pt_phong_loi_phi_kiem_6", "item.nam_viet_thuan_thien_kiem"], "nv_icon_083.webp": ["item.nam_viet_dm_tq_hoang_sa_thach_tran", "item.nam_viet_nl_hon_don_hu_khong_thach", "item.nam_viet_tq_huyet_nguyet_tram_long", "item.nam_viet_tq_vo_hinh_thien_chu"], "nv_icon_084.webp": ["item.nam_viet_tb_hu_khong_tu_linh_tran", "item.nam_viet_tp_tran_bat_quai_co_loa", "item.nam_viet_tv_nam_hai_than_loi_van"], "nv_icon_085.webp": ["item.nam_viet_db_phu_dong_thiet_kiem", "item.nam_viet_km0_chan_thien_khuc_xich_kinh_loi_co", "item.nam_viet_km1_fill_z_4_kim", "item.nam_viet_km2_thai_duong_ngu_hanh_nghich_ky_chu_tuoc_linh", "item.nam_viet_km4_dn_kim_3x1_1", "item.nam_viet_km4_song_kim_phong_15", "item.nam_viet_km6_dan_mach_thuy_p_5_149", "item.nam_viet_km7_thien_kiem_vo_cuc_p4", "item.nam_viet_km8_thai_bach_kiem_p2", "item.nam_viet_thuong_lam_truc_kiem"], "nv_icon_086.webp": ["item.nam_viet_dd_di_hoa_nam_hai_tien_diem", "item.nam_viet_dh_bien_dong_thuy_viem", "item.nam_viet_dh_chu_dang_dia_hoa", "item.nam_viet_dh_hoang_lien_tinh_viem", "item.nam_viet_dh_hon_don_tien_hoa", "item.nam_viet_dh_huyen_bang_lanh_hoa", "item.nam_viet_dh_phuong_hoang_niet_ban_hoa", "item.nam_viet_dh_thai_duong_tien_diem", "item.nam_viet_dh_thien_loi_tu_hoa", "item.nam_viet_mr_di_hoa_lac_hong_tien_diem", "item.nam_viet_mr_di_hoa_ngu_hanh_chan_hoa", "item.nam_viet_mr_di_hoa_nui_lua_chu_dang_ya", "item.nam_viet_mr_di_hoa_tram_huong_linh_diem", "item.nam_viet_nt_nam_hai_chan_hoa"], "nv_icon_087.webp": ["item.nam_viet_hk_pk_hoa_phap_cg5_a", "item.nam_viet_km1_cuu_tieu_thanh_long_trao_loi_linh_chau", "item.nam_viet_km1_fill_s_4_thuy", "item.nam_viet_km2_loi_am_song_mach_ngang_chan_thien_kinh", "item.nam_viet_km4_dn_hoa_1x1_0", "item.nam_viet_km5_fill_s_4_kim", "item.nam_viet_km6_kim_moc_hoa_z_4_113", "item.nam_viet_km_r2d_62"], "nv_icon_088.webp": ["item.nam_viet_dd_pk_bach_viet_thanh_kiem", "item.nam_viet_km0_cuu_am_linh_dinh_suong_tinh_chau", "item.nam_viet_km1_luyen_khi_canh_kim_kim_tram", "item.nam_viet_km2_thien_phong_linh_dinh_vo_anh_cham", "item.nam_viet_km4_fill_f_5_am", "item.nam_viet_km5_fill_3x1_phong", "item.nam_viet_km6_kim_thuy_hoa_f_5_133", "item.nam_viet_km7_thuy_tho_loi_l_4_105", "item.nam_viet_km8_thien_kiem_vo_cuc_p2"], "nv_icon_089.webp": ["item.nam_viet_dd_pk_hu_bach_dieu_vu_phien", "item.nam_viet_km0_so_nhap_tuyet_linh_tuyet_hoa_phien", "item.nam_viet_km2_fill_v_5_bang", "item.nam_viet_km4_dn_phong_1x1_0", "item.nam_viet_pm_tram_huong_tinh_phien"], "nv_icon_090.webp": ["item.nam_viet_dd_cp_dao_thuy_nguyen_dao_kinh", "item.nam_viet_dd_cp_dao_van_loi_dao_kinh", "item.nam_viet_dd_cp_tien_hong_hoang_vo_sac_kinh", "item.nam_viet_dp_tran_bat_quai_co_loa", "item.nam_viet_hk_cp_hoa_phap_cg6_a", "item.nam_viet_hk_cp_khoi_loi_cg7_a", "item.nam_viet_hk_cp_phu_cg5_a", "item.nam_viet_hk_cp_phu_cg6_a", "item.nam_viet_hk_cp_phu_cg7_a", "item.nam_viet_hk_cp_phu_cg8_a", "item.nam_viet_hk_cp_the_cg5_a", "item.nam_viet_km1_fill_2x1_hoa", "item.nam_viet_km1_suong_hoa_song_mach_doc_bang_kinh", "item.nam_viet_km2_fill_p_5_hoa", "item.nam_viet_km3_fill_2x2_hoa", "item.nam_viet_km4_dn_hoa_l_3_1", "item.nam_viet_km4_mau_1x3_cp", "item.nam_viet_km5_fill_j_4_hoa", "item.nam_viet_km6_dan_mach_hoa_2x2_168", "item.nam_viet_km6_tho_loi_1x2_86", "item.nam_viet_km8_dan_mach_hoa_1x1_150", "item.nam_viet_km_f1_48", "item.nam_viet_km_f4_02", "item.nam_viet_km_f5_36", "item.nam_viet_km_f5_53", "item.nam_viet_km_r2d_94", "item.nam_viet_mr_thi_co_mo_truyen", "item.nam_viet_nh_thanh_moc_hoi_xuan_quyet", "item.nam_viet_nh_thien_kim_tram_ma_kinh", "item.nam_viet_pm_van_doc_phat_no_dao_kinh"], "nv_icon_091.webp": ["item.nam_viet_hoan_hon_phuc_mach_dan"], "nv_icon_092.webp": ["item.nam_viet_dd_cp_dao_linh_son_hoa_tho_kinh", "item.nam_viet_dp_tran_linh_nam_tu_linh", "item.nam_viet_hk_cp_hoa_phap_cg8_a", "item.nam_viet_hk_cp_kiem_cg5_a", "item.nam_viet_hk_cp_the_cg7_a", "item.nam_viet_hoa_son_tich_duong_quyet", "item.nam_viet_km1_fill_2x2_moc", "item.nam_viet_km1_tich_lich_kim_ngu_mach_lien_chau_chan_quyet", "item.nam_viet_km2_fill_t_5_hoa", "item.nam_viet_km3_fill_j_4_hoa", "item.nam_viet_km4_fill_i_5_hoa", "item.nam_viet_km4_mau_p_5_cp", "item.nam_viet_km5_hoa_diem_p1", "item.nam_viet_km6_nam_viet_tran_quoc_p3", "item.nam_viet_km6_tho_loi_s_4_112", "item.nam_viet_km8_dan_mach_hoa_2x2_168", "item.nam_viet_km_f2_20", "item.nam_viet_km_f4_03", "item.nam_viet_km_f5_58", "item.nam_viet_km_f5_72", "item.nam_viet_km_r2e_50", "item.nam_viet_km_thanh_long_kiem_tam"], "nv_icon_093.webp": ["item.nam_viet_dp_tran_ngu_hanh_son", "item.nam_viet_hk_cp_kiem_cg6_a", "item.nam_viet_hk_cp_phat_cg7_a", "item.nam_viet_hk_cp_the_cg8_a", "item.nam_viet_km1_luyen_khi_chu_tuoc_viem_kinh", "item.nam_viet_km2_am_anh_bach_ho_trao_an_tuc_quyet", "item.nam_viet_km2_fill_u_5_hoa", "item.nam_viet_km3_hoa_diem_p1", "item.nam_viet_km4_fill_q_5_hoa", "item.nam_viet_km4_mau_t_4_cp", "item.nam_viet_km5_mau_t_4_cp", "item.nam_viet_km6_tho_phong_am_z_4_114", "item.nam_viet_km7_chu_tuoc_dan_hoa_p1", "item.nam_viet_km8_nam_viet_tran_quoc_p3", "item.nam_viet_km_f2_49", "item.nam_viet_km_f4_18", "item.nam_viet_km_f5_66", "item.nam_viet_km_r2a_27", "item.nam_viet_km_r3_321"], "nv_icon_094.webp": ["item.nam_viet_bm_con_lon_huyen_hai_kinh", "item.nam_viet_hk_pk_the_cg6_a", "item.nam_viet_km1_chan_thien_truong_long_loi_cong_chuy", "item.nam_viet_km3_dn_kim_1x3_1", "item.nam_viet_km4_dn_moc_1x1_0", "item.nam_viet_km6_dan_mach_kim_l_3_165", "item.nam_viet_km7_tu_tuong_bien_di_p5", "item.nam_viet_km_r2d_87", "item.nam_viet_pm_am_ti_khoc_tang_bong"], "nv_icon_095.webp": ["item.nam_viet_dd_pk_hu_phat_mon_kim_cuong_xu", "item.nam_viet_hk_pk_tho_phap_cg8_a", "item.nam_viet_km1_fill_t_4_tho", "item.nam_viet_km3_dn_vo_sac_1x1_0", "item.nam_viet_km4_fill_i_5_tho", "item.nam_viet_km6_kim_thuy_tho_t_5_129", "item.nam_viet_km8_kim_moc_hoa_z_4_113", "item.nam_viet_km_r2e_08", "item.nam_viet_pm_moc_ngu_tinh_tam_chuy"], "nv_icon_096.webp": ["item.nam_viet_hk_pk_bang_phap_cg7_b", "item.nam_viet_hk_pk_nho_cg7_b", "item.nam_viet_km1_luyen_khi_ban_nguyen_linh_quy_boi", "item.nam_viet_km4_mau_l_4_pk", "item.nam_viet_km6_moc_thuy_hoa_i_4_103", "item.nam_viet_km_r2b_53", "item.nam_viet_km_r3_054", "item.nam_viet_km_r3_188", "item.nam_viet_km_r3_289", "item.nam_viet_km_r3_328"], "nv_icon_097.webp": ["item.nam_viet_bm_phoi_thien_dao_uan_linh", "item.nam_viet_hk_pk_ma_cg5_a", "item.nam_viet_km2_fill_l_4_hoa", "item.nam_viet_km4_fill_v_5_am", "item.nam_viet_km8_tho_loi_2x1_89"], "nv_icon_098.webp": ["item.nam_viet_pt_hoang_sa_hai_long_chu"], "nv_icon_099.webp": ["item.nam_viet_hk_pk_phong_phap_cg5_b"], "nv_icon_100.webp": ["item.nam_viet_km2_fill_1x3_tho", "item.nam_viet_km2_truc_co_thai_bach_chien_qua", "item.nam_viet_km6_tho_bang_phong_l_3_99"], "nv_icon_101.webp": ["item.nam_viet_ds_sam_ngoc_linh_dai_ngan", "item.nam_viet_ld_bach_hoa_tien_lo", "item.nam_viet_ld_phu_quoc_ho_phach_qua"], "nv_icon_102.webp": ["item.nam_viet_phu_tinh_than_so_nhap", "item.nam_viet_pl_cuu_linh_ho_menh_phu"], "nv_icon_103.webp": ["item.nam_viet_hk_pk_bang_phap_cg7_a", "item.nam_viet_km0_hau_tho_khuc_xich_tran_son_bi", "item.nam_viet_km1_linh_dang_ngu_hanh_ky_moc_truong", "item.nam_viet_km3_fill_i_5_moc", "item.nam_viet_km4_fill_l_3_tho", "item.nam_viet_km6_nam_viet_tran_quoc_p4", "item.nam_viet_km8_nam_viet_tran_quoc_p4", "item.nam_viet_km_r2e_12", "item.nam_viet_tb_kim_o_phuc_ma"], "nv_icon_104.webp": ["item.nam_viet_ds_tra_sen_ho_tay"], "nv_icon_105.webp": ["item.nam_viet_hk_pk_hop_hoan_cg5_b", "item.nam_viet_hk_pk_khoi_loi_cg8_a", "item.nam_viet_km3_mau_i_5_pk", "item.nam_viet_km8_dan_mach_bang_l_3_153", "item.nam_viet_km_r3_028"], "nv_icon_106.webp": ["item.nam_viet_hk_pk_bang_phap_cg6_a", "item.nam_viet_km1_cuc_duong_thong_thien_truc_liet_hoa_phien", "item.nam_viet_km2_lang_phong_bach_ho_trao_thanh_phong_phien", "item.nam_viet_km4_mau_2x1_pk", "item.nam_viet_pm_tu_la_huyet_phien"], "nv_icon_107.webp": ["item.nam_viet_hk_lenh_cg7"], "nv_icon_108.webp": ["item.nam_viet_ds_mat_ong_rung_u_minh"], "nv_icon_109.webp": ["item.nam_viet_ds_banh_pia_sen_vang"], "nv_icon_110.webp": ["item.nam_viet_dd_pk_hu_tuyet_ngoc_nhu_y", "item.nam_viet_km1_fill_u_5_hoa", "item.nam_viet_km1_thien_loi_phuong_duc_loi_am_an", "item.nam_viet_km3_fill_y_5_moc", "item.nam_viet_km4_fill_1x2_loi", "item.nam_viet_km4_mau_v_5_pk", "item.nam_viet_km5_mau_y_5_pk", "item.nam_viet_km6_thien_kiem_vo_cuc_p2", "item.nam_viet_km7_moc_thuy_bang_v_5_125", "item.nam_viet_km8_chu_tuoc_dan_hoa_p2", "item.nam_viet_mr_the_kiem_thanh_giong_giap"], "nv_icon_111.webp": ["item.nam_viet_hk_pk_kim_phap_cg5_a", "item.nam_viet_km1_fill_y_5_loi", "item.nam_viet_km2_fill_1x3_bang", "item.nam_viet_km3_fill_y_5_vo_sac", "item.nam_viet_km4_fill_2x1_loi", "item.nam_viet_km4_mau_y_5_pk", "item.nam_viet_km5_thiet_hoang_bo_p2", "item.nam_viet_km7_dan_mach_hoa_l_5_159", "item.nam_viet_km7_moc_thuy_hoa_q_5_117", "item.nam_viet_km8_kim_bang_phong_t_4_109", "item.nam_viet_mr_thi_thiet_giap_quan"], "nv_icon_112.webp": ["item.nam_viet_dp_tran_van_kiep_sat", "item.nam_viet_km0_chu_tuoc_song_mach_ngang_luyen_hoa_luc", "item.nam_viet_km2_da_hanh_ky_lan_giac_mat_dien", "item.nam_viet_km2_fill_1x1_hoa", "item.nam_viet_km2_liet_duong_bach_ho_trao_hoa_quyet", "item.nam_viet_km3_hoa_diem_p3", "item.nam_viet_km4_fill_q_5_moc", "item.nam_viet_km4_tam_hoa_loi_phong_4", "item.nam_viet_km5_tam_hoa_loi_phong_4", "item.nam_viet_km6_thuy_1x1_80", "item.nam_viet_km7_dan_mach_hoa_1x1_150", "item.nam_viet_km_f1_06", "item.nam_viet_km_f3_19", "item.nam_viet_km_f4_34", "item.nam_viet_km_f5_67", "item.nam_viet_km_r2a_29"], "nv_icon_113.webp": ["item.nam_viet_lb_truong_sa_long_cung_lenh", "item.nam_viet_lenh_bai_nam_quan"], "nv_icon_114.webp": ["item.nam_viet_hk_pk_am_phap_cg6_a", "item.nam_viet_hk_pk_ngu_thu_cg8_b", "item.nam_viet_km2_fill_j_4_moc", "item.nam_viet_km3_vo_cuc_p2", "item.nam_viet_km5_fill_2x1_am", "item.nam_viet_km7_dan_mach_moc_l_4_157", "item.nam_viet_km8_moc_thuy_bang_v_5_125", "item.nam_viet_km_r3_182", "item.nam_viet_nh_van_tai_huyen_bang_kinh"], "nv_icon_115.webp": ["item.nam_viet_dd_pk_hu_vo_sac_linh_chau", "item.nam_viet_hk_pk_ma_huyet_cg6_b", "item.nam_viet_km2_fill_z_4_loi", "item.nam_viet_km3_fill_l_4_bang", "item.nam_viet_km4_song_hoa_loi_9", "item.nam_viet_km7_dan_mach_phong_l_4_145", "item.nam_viet_km8_vosac_f_5", "item.nam_viet_km_r2c_39", "item.nam_viet_km_r2e_52", "item.nam_viet_km_r3_141"], "nv_icon_116.webp": ["item.nam_viet_hk_pk_ma_cg5_b", "item.nam_viet_km1_fill_y_5_moc", "item.nam_viet_km2_fill_y_5_kim", "item.nam_viet_km3_fill_z_4_tho", "item.nam_viet_km4_fill_2x2_loi", "item.nam_viet_km5_fill_y_5_loi", "item.nam_viet_km5_thiet_hoang_bo_p4", "item.nam_viet_km7_dan_mach_tho_1x2_151", "item.nam_viet_km7_phu_dong_loi_giap_p2", "item.nam_viet_km8_loi_phong_y_5_137", "item.nam_viet_nh_huyen_thiet_pha_giap_chuy"], "nv_icon_117.webp": ["item.nam_viet_hk_pk_khoi_loi_cg6_b", "item.nam_viet_hk_pk_ma_cg6_a", "item.nam_viet_km3_mau_l_4_pk", "item.nam_viet_km8_kim_thuy_hoa_s_4_111", "item.nam_viet_km_r3_032"], "nv_icon_118.webp": ["item.nam_viet_tb_that_son_huyen_ao_me_tran"], "nv_icon_119.webp": ["item.nam_viet_cb_thien_co_ngoc_boi", "item.nam_viet_km1_fill_2x2_bang", "item.nam_viet_km2_fill_1x1_am", "item.nam_viet_km2_truc_co_thai_duong_liet_hoa_phien", "item.nam_viet_km4_mau_1x2_pk", "item.nam_viet_km5_tam_moc_tho_thuy_5", "item.nam_viet_km6_moc_hoa_tho_l_5_127", "item.nam_viet_km6_vosac_j_4", "item.nam_viet_km7_moc_1x1_79", "item.nam_viet_pm_co_mo_tran_thi_phu"], "nv_icon_120.webp": ["item.nam_viet_dd_pk_dao_bach_thao_linh_ho", "item.nam_viet_hk_pk_ma_huyet_cg6_a", "item.nam_viet_km2_quy_nhat_tu_tuong_phuong_dao_phu", "item.nam_viet_km6_dan_mach_hoa_l_3_141", "item.nam_viet_km8_tho_loi_bang_1x3_93"], "nv_icon_121.webp": ["item.nam_viet_ld_bach_thao_suong_ngoc", "item.nam_viet_ld_thai_duong_kim_diem_thao"], "nv_icon_122.webp": ["item.nam_viet_hk_pk_am_phap_cg5_a", "item.nam_viet_hk_pk_moc_phap_cg7_b", "item.nam_viet_km2_lac_viet_long_quan_thien_loi_phu", "item.nam_viet_km3_fill_q_5_hoa", "item.nam_viet_km4_tho_nhac_p2", "item.nam_viet_km7_dan_mach_tho_l_4_169", "item.nam_viet_km8_vosac_j_4", "item.nam_viet_km_r2d_11", "item.nam_viet_km_r3_143", "item.nam_viet_nhi_ha_long_chau"], "nv_icon_123.webp": ["item.nam_viet_hk_pk_am_phap_cg7_b", "item.nam_viet_hk_pk_ngu_thu_cg6_b", "item.nam_viet_km3_am_uyen_p2", "item.nam_viet_km3_fill_s_4_am", "item.nam_viet_km5_dn_phong_1x1_0", "item.nam_viet_km7_kim_thuy_hoa_s_4_111", "item.nam_viet_km8_vosac_l_3", "item.nam_viet_km_r2d_17", "item.nam_viet_km_r3_149", "item.nam_viet_nt_lac_long_linh_chau"], "nv_icon_124.webp": ["item.nam_viet_hk_pk_loi_phap_cg6_b", "item.nam_viet_hk_pk_ngu_thu_cg5_a", "item.nam_viet_km3_mau_t_4_pk", "item.nam_viet_km8_kim_thuy_tho_t_5_129", "item.nam_viet_km_r3_034"], "nv_icon_125.webp": ["item.nam_viet_km2_fill_f_5_am", "item.nam_viet_km3_mau_p_5_pk", "item.nam_viet_km_r2b_25"], "nv_icon_126.webp": ["item.nam_viet_dm_tq_lang_biang_tuyet_kiem", "item.nam_viet_huyen_thap_tinh_thach", "item.nam_viet_nl_doan_thien_co_ngoc", "item.nam_viet_nl_nam_hai_long_cung_tien_ngoc", "item.nam_viet_tq_khon_tien_toa_than"], "nv_icon_127.webp": ["item.nam_viet_lb_truong_son_son_quan_lenh", "item.nam_viet_pha_ai_lenh"], "nv_icon_128.webp": ["item.nam_viet_bm_phoi_han_hai_bang_tinh", "item.nam_viet_dd_pk_chu_sa_phu_but", "item.nam_viet_hk_pk_quy_cg6_a", "item.nam_viet_km3_dn_hoa_1x1_0", "item.nam_viet_km4_fill_s_4_vo_sac", "item.nam_viet_km7_chu_tuoc_dan_hoa_p4", "item.nam_viet_km_r2c_33", "item.nam_viet_km_r2c_44", "item.nam_viet_km_r3_044", "item.nam_viet_km_r3_284"], "nv_icon_129.webp": ["item.nam_viet_bm_truc_lam_tinh_tam_tran", "item.nam_viet_hk_pk_doc_cg8_a", "item.nam_viet_km0_duoc_vuong_khuc_xich_dang_tien", "item.nam_viet_km3_mau_3x1_pk", "item.nam_viet_km4_moc_linh_p2", "item.nam_viet_km8_bang_am_1x2_87", "item.nam_viet_km_r2c_46", "item.nam_viet_km_r2d_15", "item.nam_viet_km_r3_050", "item.nam_viet_km_r3_295"], "nv_icon_130.webp": ["item.nam_viet_dd_cp_co_doc_tam_kinh", "item.nam_viet_hk_cp_khi_cg7_a", "item.nam_viet_hk_cp_loi_phap_cg5_a", "item.nam_viet_hk_cp_loi_phap_cg6_a", "item.nam_viet_hk_cp_loi_phap_cg7_a", "item.nam_viet_hk_cp_loi_phap_cg8_a", "item.nam_viet_hk_cp_quy_cg7_a", "item.nam_viet_km1_fill_2x1_loi", "item.nam_viet_km2_fill_3x1_loi", "item.nam_viet_km3_fill_1x2_loi", "item.nam_viet_km4_dn_loi_3x1_1", "item.nam_viet_km4_phong_van_p3", "item.nam_viet_km5_fill_j_4_loi", "item.nam_viet_km6_dan_mach_loi_2x1_152", "item.nam_viet_km6_tu_tuong_bien_di_p1", "item.nam_viet_km8_loi_1x1_82", "item.nam_viet_km_f2_28", "item.nam_viet_km_f3_14", "item.nam_viet_km_f5_45", "item.nam_viet_km_r2c_20", "item.nam_viet_km_r3_146", "item.nam_viet_km_r3_185", "item.nam_viet_km_thai_hoa_vo_cuc_the_kinh", "item.nam_viet_km_thien_co_van_loi_quyet", "item.nam_viet_mr_ma_huyet_sat_tam_kinh", "item.nam_viet_mr_phat_lien_hoa_chan_ngon", "item.nam_viet_mt_vo_hinh_thien_chu", "item.nam_viet_nho_van_mieu_chinh_khi_kinh", "item.nam_viet_pm_ho_tay_me_tam_quyet"], "nv_icon_131.webp": ["item.nam_viet_ds_sen_thap_muoi", "item.nam_viet_ld_cuu_chuyen_hoan_hon_lien", "item.nam_viet_ld_that_son_u_lan", "item.nam_viet_ld_thien_co_ngoc_nhuy"], "nv_icon_132.webp": ["item.nam_viet_hk_pk_ma_huyet_cg5_b", "item.nam_viet_hk_pk_ngu_thu_cg6_a", "item.nam_viet_km3_tam_tho_am_moc_7", "item.nam_viet_km8_moc_1x1_79", "item.nam_viet_km_r3_073"], "nv_icon_133.webp": ["item.nam_viet_cuu_thien_nam_hoa_dao_kinh", "item.nam_viet_dd_cp_dao_han_ngoc_bang_dao_quyet", "item.nam_viet_dd_cp_tien_ngu_hanh_lac_viet_kinh", "item.nam_viet_hk_cp_am_sat_cg6_a", "item.nam_viet_hk_cp_khoi_loi_cg5_a", "item.nam_viet_hk_cp_kim_phap_cg6_a", "item.nam_viet_hk_cp_nho_cg8_a", "item.nam_viet_hk_cp_tho_phap_cg6_a", "item.nam_viet_km0_so_nhap_hoang_tho_tran_nhac_quyet", "item.nam_viet_km1_bat_dong_thanh_long_trao_hau_tho_phap", "item.nam_viet_km1_hoang_tho_song_mach_ngang_cot_kinh", "item.nam_viet_km1_suong_hoa_song_mach_ngang_han_tam_quyet", "item.nam_viet_km2_bach_kim_ngu_phuong_trung_cung_tam_phap", "item.nam_viet_km2_fill_v_5_vo_sac", "item.nam_viet_km2_truc_co_son_nhac_tho_kinh", "item.nam_viet_km3_fill_t_5_am", "item.nam_viet_km3_song_tho_am_12", "item.nam_viet_km4_dn_tho_1x1_0", "item.nam_viet_km4_hoa_diem_p3", "item.nam_viet_km4_song_moc_hoa_4", "item.nam_viet_km4_thiet_hoang_bo_p5", "item.nam_viet_km5_fill_f_5_kim", "item.nam_viet_km5_mau_q_5_cp", "item.nam_viet_km6_dan_mach_tho_1x3_142", "item.nam_viet_km6_tho_bang_am_i_5_132", "item.nam_viet_km7_dan_mach_moc_v_5_148", "item.nam_viet_km7_loi_phong_t_5_130", "item.nam_viet_km7_vosac_q_5", "item.nam_viet_km8_lac_viet_hoang_co_p1", "item.nam_viet_km8_tho_phong_am_z_4_114", "item.nam_viet_km_f1_01", "item.nam_viet_km_f1_41", "item.nam_viet_km_f2_31", "item.nam_viet_km_f3_17", "item.nam_viet_km_f3_26", "item.nam_viet_km_f4_13", "item.nam_viet_km_f5_19", "item.nam_viet_km_f5_50", "item.nam_viet_km_r2a_12", "item.nam_viet_km_r2b_22", "item.nam_viet_km_r2c_51", "item.nam_viet_km_r2e_33", "item.nam_viet_km_r3_101", "item.nam_viet_km_r3_148", "item.nam_viet_km_r3_193", "item.nam_viet_km_r3_271", "item.nam_viet_km_tien_thien_linh_khi_tam", "item.nam_viet_km_u_minh_van_quy_tien_kinh", "item.nam_viet_mr_hop_hoan_phu_dung_mi_quyet", "item.nam_viet_mt_doan_nhac_ban_long", "item.nam_viet_mt_kim_cang_bat_hoai", "item.nam_viet_mt_luc_thuy_vo_ngan"], "nv_icon_134.webp": ["item.nam_viet_hk_pk_doc_cg7_b", "item.nam_viet_hk_pk_phat_cg7_b", "item.nam_viet_km2_dia_hoa_song_mach_ngang_hoa_ngoc_an", "item.nam_viet_km4_mau_plus_5_pk", "item.nam_viet_km8_cuu_u_van_doc_p4", "item.nam_viet_km_r2b_61", "item.nam_viet_km_r3_060", "item.nam_viet_km_r3_194", "item.nam_viet_km_r3_291", "item.nam_viet_km_r3_332"], "nv_icon_135.webp": ["item.nam_viet_hk_pk_bang_phap_cg5_b", "item.nam_viet_hk_pk_tho_phap_cg8_b", "item.nam_viet_km3_dn_loi_1x1_0", "item.nam_viet_km3_fill_t_4_am", "item.nam_viet_km5_fill_i_4_tho", "item.nam_viet_km7_moc_hoa_tho_l_5_127", "item.nam_viet_km8_vosac_p_5", "item.nam_viet_km_r2d_49", "item.nam_viet_km_r3_153"], "nv_icon_136.webp": [], "nv_icon_137.webp": ["item.nam_viet_km0_cuc_duong_don_huyet_duong_phap", "item.nam_viet_km2_fill_1x1_phong", "item.nam_viet_km2_fill_i_5_hoa", "item.nam_viet_km2_truc_co_chu_tuoc_viem_kinh", "item.nam_viet_km3_mau_1x3_cp", "item.nam_viet_km4_fill_t_5_hoa", "item.nam_viet_km5_dn_hoa_1x3_1", "item.nam_viet_km5_tam_kim_thuy_bang_6", "item.nam_viet_km6_vosac_2x1", "item.nam_viet_km7_nam_viet_tran_quoc_p3", "item.nam_viet_km_f1_24", "item.nam_viet_km_f3_35", "item.nam_viet_km_f5_32", "item.nam_viet_km_f5_75", "item.nam_viet_km_r2a_35"], "nv_icon_138.webp": ["item.nam_viet_mr_trung_bach_ma_chin_mao", "item.nam_viet_tt_trung_cu_kinh_nam_hai"], "nv_icon_139.webp": ["item.nam_viet_dd_pk_dao_thai_co_bang_hon_kiem", "item.nam_viet_km0_kim_cuong_don_huyet_doan_kiem", "item.nam_viet_km1_luyen_khi_thai_bach_chien_qua", "item.nam_viet_km3_fill_j_4_kim", "item.nam_viet_km4_fill_i_5_am", "item.nam_viet_km5_fill_f_5_vo_sac", "item.nam_viet_km6_ngu_hanh_dao_tong_p2", "item.nam_viet_km7_vosac_j_4", "item.nam_viet_km8_thien_kiem_vo_cuc_p4"], "nv_icon_140.webp": [], "nv_icon_141.webp": ["item.nam_viet_dd_pk_dao_cuu_u_thi_quan", "item.nam_viet_huyet_huyet_hai_phan_thien_dao", "item.nam_viet_km2_truc_co_am_ty_am_anh_sa", "item.nam_viet_km6_dan_mach_hoa_l_5_159", "item.nam_viet_km_r2c_37"], "nv_icon_142.webp": ["item.nam_viet_hk_pk_ma_cg7_a", "item.nam_viet_km1_fill_1x2_thuy", "item.nam_viet_km1_quang_minh_phuong_duc_xich_viem_luan", "item.nam_viet_km2_truc_co_loi_am_kinh_loi_co", "item.nam_viet_km4_dn_thuy_2x1_1", "item.nam_viet_km5_mau_i_5_pk", "item.nam_viet_km8_dan_mach_loi_p_5_161", "item.nam_viet_km_r3_196"], "nv_icon_143.webp": ["item.nam_viet_ds_linh_ngoc_truong_sa", "item.nam_viet_ds_tuyet_lien_mau_son", "item.nam_viet_ld_cuu_thien_loi_van_qua"], "nv_icon_144.webp": ["item.nam_viet_yt_giao_long_huyet_tinh"], "nv_icon_145.webp": ["item.nam_viet_db_lac_viet_thai_at_dinh", "item.nam_viet_dc_dong_son_khi_dinh", "item.nam_viet_hk_pk_khi_cg6_a", "item.nam_viet_km0_cam_lo_linh_dinh_ngoc_tinh_binh", "item.nam_viet_km0_xich_viem_khuc_xich_hoa_ho_lo", "item.nam_viet_km1_thai_duong_don_huyet_hoa_ho_lo", "item.nam_viet_km2_linh_dang_don_huyet_linh_ho_lo", "item.nam_viet_km3_thiet_hoang_bo_p4", "item.nam_viet_km5_dn_moc_1x1_0", "item.nam_viet_km5_song_moc_thuy_3", "item.nam_viet_km7_nam_viet_tran_quoc_p2", "item.nam_viet_km_r2a_23", "item.nam_viet_km_r2c_41", "item.nam_viet_km_r3_009", "item.nam_viet_km_r3_068"], "nv_icon_146.webp": ["item.nam_viet_dd_pk_doc_nhan_co_binh", "item.nam_viet_km1_fill_2x2_thuy", "item.nam_viet_km2_fill_1x3_am", "item.nam_viet_km2_truc_co_tuyet_linh_tuyet_hoa_phien", "item.nam_viet_km5_fill_j_4_bang", "item.nam_viet_km6_am_q_5_119", "item.nam_viet_km6_moc_thuy_bang_v_5_125", "item.nam_viet_km6_vosac_l_3", "item.nam_viet_km7_moc_thuy_hoa_3x1_95", "item.nam_viet_pm_u_minh_co_vuong_ho"], "nv_icon_147.webp": ["item.nam_viet_mr_tran_ban_me_tung_bach_dang"], "nv_icon_148.webp": ["item.nam_viet_km2_cuu_long_ngu_hanh_ky_long_lan_thuan", "item.nam_viet_km8_dan_mach_hoa_l_3_141", "item.nam_viet_km_dong_son_thiet_thuon", "item.nam_viet_km_r3_258"], "nv_icon_149.webp": ["item.nam_viet_hk_pk_ma_huyet_cg7_a", "item.nam_viet_km1_fill_1x3_hoa", "item.nam_viet_km2_fill_2x1_loi", "item.nam_viet_km2_truc_co_than_tieu_loi_am_an", "item.nam_viet_km4_fill_s_4_loi", "item.nam_viet_km5_song_loi_phong_13", "item.nam_viet_km_r2b_27", "item.nam_viet_mr_quy_vo_thuong_phan"], "nv_icon_150.webp": ["item.nam_viet_dd_pk_tien_thai_so_vo_hinh_kiem", "item.nam_viet_km0_kim_cuong_huyen_vu_giac_kim_chung", "item.nam_viet_km1_nam_minh_huyen_vu_giac_dan_lo", "item.nam_viet_km3_fill_s_4_kim", "item.nam_viet_km4_fill_i_5_bang", "item.nam_viet_km5_fill_i_5_vo_sac", "item.nam_viet_km6_thai_bach_kiem_p2", "item.nam_viet_km7_vosac_v_5", "item.nam_viet_km_chi_linh_kiem_hoan"], "nv_icon_151.webp": ["item.nam_viet_pt_hu_khong_van_thuyen"], "nv_icon_152.webp": ["item.nam_viet_hk_pk_dan_cg7_b", "item.nam_viet_km1_fill_z_4_tho", "item.nam_viet_km3_dn_tho_l_3_1", "item.nam_viet_km3_fill_t_5_hoa", "item.nam_viet_km5_hoa_diem_p2", "item.nam_viet_km7_moc_thuy_hoa_i_4_103", "item.nam_viet_km8_vosac_s_4", "item.nam_viet_km_r2d_55", "item.nam_viet_km_r3_155"], "nv_icon_153.webp": ["item.nam_viet_hk_pk_bang_phap_cg5_a", "item.nam_viet_km0_pha_ac_huyen_vu_giac_thien_loi_phu", "item.nam_viet_km1_phan_thien_du_long_xich_tieu_kiem", "item.nam_viet_km3_kiem_cot_bo_p2", "item.nam_viet_km4_fill_j_4_loi", "item.nam_viet_km5_fill_l_3_vo_sac", "item.nam_viet_km6_thien_kiem_vo_cuc_p4", "item.nam_viet_km8_am_q_5_119", "item.nam_viet_km_r2d_41"], "nv_icon_154.webp": ["item.nam_viet_km0_so_nhap_chu_tuoc_viem_kinh", "item.nam_viet_km2_fill_1x2_am", "item.nam_viet_km2_fill_l_3_hoa", "item.nam_viet_km2_truc_co_hoa_lan_hoa_quyet", "item.nam_viet_km3_mau_p_5_cp", "item.nam_viet_km4_fill_v_5_hoa", "item.nam_viet_km5_fill_1x2_hoa", "item.nam_viet_km6_chu_tuoc_dan_hoa_p1", "item.nam_viet_km6_vosac_3x1", "item.nam_viet_km8_chu_tuoc_dan_hoa_p1", "item.nam_viet_km_f1_38", "item.nam_viet_km_f3_36", "item.nam_viet_km_f5_33", "item.nam_viet_km_r2a_14", "item.nam_viet_km_r2b_15"], "nv_icon_155.webp": ["item.nam_viet_dm_tq_thien_co_van_tuong", "item.nam_viet_nl_thai_duong_tien_kim", "item.nam_viet_tq_kim_cang_bat_hoai"], "nv_icon_156.webp": ["item.nam_viet_dd_trung_than_quy_ho_guom", "item.nam_viet_tt_trung_hai_long_vuong_tien"], "nv_icon_157.webp": [], "nv_icon_158.webp": ["item.nam_viet_dm_tq_truong_son_loi_dao", "item.nam_viet_nl_tu_vi_tinh_huyen_ngoc", "item.nam_viet_tq_luc_thuy_vo_ngan"], "nv_icon_159.webp": ["item.nam_viet_dm_tq_u_minh_doc_kinh", "item.nam_viet_phoi_than_binh_thuong_co", "item.nam_viet_tq_nam_hai_long_ngam"], "nv_icon_160.webp": ["item.nam_viet_hk_pk_hoa_phap_cg7_b", "item.nam_viet_hk_pk_phu_cg5_b", "item.nam_viet_km2_thach_bich_don_huyet_thach_an", "item.nam_viet_km4_moc_linh_p4", "item.nam_viet_km8_dan_mach_thuy_3x1_167", "item.nam_viet_km_r2c_04", "item.nam_viet_km_r3_066", "item.nam_viet_km_r3_203", "item.nam_viet_km_r3_293", "item.nam_viet_nho_chu_van_an_luat_thu"], "nv_icon_161.webp": ["item.nam_viet_hk_pk_moc_phap_cg6_b", "item.nam_viet_hk_pk_nho_cg6_a", "item.nam_viet_km3_thuy_trieu_p4", "item.nam_viet_km8_tho_bang_phong_l_3_99", "item.nam_viet_km_r3_075"], "nv_icon_162.webp": ["item.nam_viet_hk_pk_ngu_thu_cg5_b", "item.nam_viet_hk_pk_nho_cg6_b", "item.nam_viet_km4_dn_am_l_3_1", "item.nam_viet_km_f2_19", "item.nam_viet_km_r3_077"], "nv_icon_163.webp": ["item.nam_viet_hk_pk_nho_cg5_b", "item.nam_viet_hk_pk_nho_cg8_a", "item.nam_viet_km4_fill_p_5_bang", "item.nam_viet_km_r2b_38", "item.nam_viet_km_r3_079"], "nv_icon_164.webp": ["item.nam_viet_dd_trung_phuong_hoang_lac_viet", "item.nam_viet_tt_trung_than_quy_luc_thuy"], "nv_icon_165.webp": ["item.nam_viet_dc_bat_quai_tran_ky_6", "item.nam_viet_hk_pk_hop_hoan_cg7_a", "item.nam_viet_km1_fill_f_5_vo_sac", "item.nam_viet_km2_fill_v_5_am", "item.nam_viet_km5_fill_p_5_vo_sac", "item.nam_viet_km6_hon_nguyen_vo_sac_p4", "item.nam_viet_km_r2a_42", "item.nam_viet_km_r2b_29", "item.nam_viet_tb_that_tinh_dan_loi"], "nv_icon_166.webp": ["item.nam_viet_hk_pk_the_cg5_b", "item.nam_viet_km1_fill_y_5_vo_sac", "item.nam_viet_km2_fill_y_5_tho", "item.nam_viet_km3_hoa_diem_p2", "item.nam_viet_km4_fill_f_5_tho", "item.nam_viet_km5_fill_y_5_moc", "item.nam_viet_km6_dan_mach_kim_l_5_147", "item.nam_viet_km7_dan_mach_thuy_3x1_167", "item.nam_viet_km7_phu_dong_loi_giap_p4", "item.nam_viet_km8_phu_dong_loi_giap_p2", "item.nam_viet_nh_thien_phong_truy_anh_giap"], "nv_icon_167.webp": ["item.nam_viet_ld_hai_van_phong_lan"], "nv_icon_168.webp": ["item.nam_viet_km2_fill_1x2_thuy", "item.nam_viet_km6_vosac_i_5", "item.nam_viet_km_r2b_03"], "nv_icon_169.webp": ["item.nam_viet_hk_pk_doc_cg5_a", "item.nam_viet_km0_so_nhap_loi_am_kinh_loi_co", "item.nam_viet_km1_truong_xuan_ngu_hanh_ky_thanh_tieu", "item.nam_viet_km3_fill_l_5_moc", "item.nam_viet_km4_fill_l_5_tho", "item.nam_viet_km6_thanh_de_truong_sinh_p2", "item.nam_viet_km8_thanh_de_truong_sinh_p2", "item.nam_viet_km_r2e_15", "item.nam_viet_tb_thiet_truc_dinh_hai"], "nv_icon_170.webp": ["item.nam_viet_km1_lang_phong_ky_lan_giac_tat_phong_ngoa"], "nv_icon_171.webp": ["item.nam_viet_dd_cp_hu_cuu_u_thi_vuong_kinh", "item.nam_viet_hk_cp_dan_cg6_a", "item.nam_viet_hk_cp_kim_phap_cg5_a", "item.nam_viet_hk_cp_ma_cg6_a", "item.nam_viet_hk_cp_phat_cg5_a", "item.nam_viet_hk_cp_tho_phap_cg8_a", "item.nam_viet_km0_so_nhap_son_nhac_tho_kinh", "item.nam_viet_km0_so_nhap_suong_hoa_han_tam_quyet", "item.nam_viet_km0_vo_cuc_song_mach_ngang_quy_nhat_dien", "item.nam_viet_km1_bich_ba_ngu_hanh_nghich_ky_trieu_tich_quyet", "item.nam_viet_km1_fill_l_3_thuy", "item.nam_viet_km1_fill_u_5_am", "item.nam_viet_km1_linh_tuyen_huyen_vu_giac_thanh_tuyen_luc", "item.nam_viet_km1_luyen_khi_bach_thao_thao_kinh", "item.nam_viet_km1_tan_vien_ngu_hanh_nghich_ky_hau_tho_phap", "item.nam_viet_km2_canh_kim_don_huyet_kim_kinh", "item.nam_viet_km2_fill_1x3_hoa", "item.nam_viet_km2_fill_y_5_moc", "item.nam_viet_km2_truc_co_tich_diet_an_tuc_quyet", "item.nam_viet_km2_vo_khuyet_tam_tai_ngang_kiem_y", "item.nam_viet_km3_fill_2x2_loi", "item.nam_viet_km3_fill_plus_5_am", "item.nam_viet_km3_fill_u_5_thuy", "item.nam_viet_km3_kiem_cot_bo_p3", "item.nam_viet_km3_tam_hoa_loi_phong_4", "item.nam_viet_km3_tam_kim_thuy_bang_6", "item.nam_viet_km4_dn_bang_1x1_0", "item.nam_viet_km4_dn_vo_sac_1x3_1", "item.nam_viet_km4_fill_f_5_phong", "item.nam_viet_km4_fill_s_4_kim", "item.nam_viet_km4_loi_tieu_p1", "item.nam_viet_km4_mau_3x1_cp", "item.nam_viet_km4_mau_u_5_cp", "item.nam_viet_km4_tho_nhac_p1", "item.nam_viet_km4_thuy_trieu_p1", "item.nam_viet_km5_dn_loi_1x2_1", "item.nam_viet_km5_fill_f_5_tho", "item.nam_viet_km5_fill_i_5_bang", "item.nam_viet_km5_fill_t_5_bang", "item.nam_viet_km5_mau_1x3_cp", "item.nam_viet_km5_mau_v_5_cp", "item.nam_viet_km5_moc_linh_p1", "item.nam_viet_km5_thiet_hoang_bo_p1", "item.nam_viet_km6_cuu_tieu_than_loi_p3", "item.nam_viet_km6_dan_mach_tho_v_5_160", "item.nam_viet_km6_hon_nguyen_vo_sac_p1", "item.nam_viet_km7_am_l_5_128", "item.nam_viet_km7_cuu_tieu_than_loi_p1", "item.nam_viet_km7_dan_mach_phong_1x3_154", "item.nam_viet_km7_moc_thuy_hoa_y_5_136", "item.nam_viet_km7_nam_viet_tran_quoc_p1", "item.nam_viet_km7_vosac_t_4", "item.nam_viet_km8_chu_tuoc_dan_hoa_p3", "item.nam_viet_km8_loi_bang_am_i_4_104", "item.nam_viet_km8_vosac_2x1", "item.nam_viet_km_cuu_thien_huyen_phu_luc", "item.nam_viet_km_f1_02", "item.nam_viet_km_f1_19", "item.nam_viet_km_f1_44", "item.nam_viet_km_f2_04", "item.nam_viet_km_f2_41", "item.nam_viet_km_f2_46", "item.nam_viet_km_f3_27", "item.nam_viet_km_f3_39", "item.nam_viet_km_f3_42", "item.nam_viet_km_f4_17", "item.nam_viet_km_f4_23", "item.nam_viet_km_f5_21", "item.nam_viet_km_f5_24", "item.nam_viet_km_f5_52", "item.nam_viet_km_f5_63", "item.nam_viet_km_hu_khong_kiem_tam_an", "item.nam_viet_km_r2a_21", "item.nam_viet_km_r2b_30", "item.nam_viet_km_r2c_52", "item.nam_viet_km_r2d_26", "item.nam_viet_km_r2e_13", "item.nam_viet_km_r2e_34", "item.nam_viet_km_r3_033", "item.nam_viet_km_r3_103", "item.nam_viet_km_r3_117", "item.nam_viet_km_r3_154", "item.nam_viet_km_r3_201", "item.nam_viet_km_r3_206", "item.nam_viet_km_r3_278", "item.nam_viet_km_r3_285", "item.nam_viet_km_r3_327", "item.nam_viet_mt_khon_tien_toa_than", "item.nam_viet_mt_thap_bo_nhat_sat", "item.nam_viet_mt_trieu_tich_nhiep_hon", "item.nam_viet_nt_hong_bang_thai_so_quyen", "item.nam_viet_son_tinh_ngu_thu_kinh", "item.nam_viet_truc_lam_kiem_quyet"], "nv_icon_172.webp": ["item.nam_viet_dd_pk_dao_hoa_diem_chu_tuoc_phien", "item.nam_viet_km0_am_anh_huyen_vu_giac_hac_ngoc_boi", "item.nam_viet_km0_vong_xuyen_khuc_xich_vo_thanh_tieu", "item.nam_viet_km2_truc_co_an_anh_vo_thanh_tieu", "item.nam_viet_km6_dan_mach_tho_1x2_151", "item.nam_viet_km_r3_214"], "nv_icon_173.webp": ["item.nam_viet_dd_cp_hong_lac_kiem_tam", "item.nam_viet_dd_cp_tien_cuu_thien_cuong_loi_kinh", "item.nam_viet_km0_bach_thao_song_mach_ngang_truong_sinh_quyet", "item.nam_viet_km0_liet_duong_tam_tai_doc_chan_kinh", "item.nam_viet_km1_fill_1x3_thuy", "item.nam_viet_km1_fill_l_4_hoa", "item.nam_viet_km1_fill_u_5_kim", "item.nam_viet_km2_am_ty_ngu_phuong_trung_cung_u_minh_kinh", "item.nam_viet_km2_fill_1x3_phong", "item.nam_viet_km2_fill_l_4_am", "item.nam_viet_km2_truc_co_bach_kim_kiem_quyet", "item.nam_viet_km3_am_uyen_p1", "item.nam_viet_km3_fill_2x2_vo_sac", "item.nam_viet_km3_fill_q_5_am", "item.nam_viet_km3_kiem_cot_bo_p5", "item.nam_viet_km3_tam_kim_phong_loi_2", "item.nam_viet_km4_fill_f_5_vo_sac", "item.nam_viet_km4_loi_tieu_p3", "item.nam_viet_km4_mau_v_5_cp", "item.nam_viet_km4_tam_tai_bo_p1", "item.nam_viet_km5_dn_moc_2x1_1", "item.nam_viet_km5_mau_2x1_cp", "item.nam_viet_km5_moc_linh_p3", "item.nam_viet_km5_thiet_hoang_bo_p3", "item.nam_viet_km6_hon_nguyen_vo_sac_p3", "item.nam_viet_km6_vosac_t_4", "item.nam_viet_km7_cuu_tieu_than_loi_p3", "item.nam_viet_km7_hon_nguyen_vo_sac_p1", "item.nam_viet_km8_cuu_tieu_than_loi_p1", "item.nam_viet_km8_moc_thuy_hoa_y_5_136", "item.nam_viet_km_f1_21", "item.nam_viet_km_f2_48", "item.nam_viet_km_f3_41", "item.nam_viet_km_f4_25", "item.nam_viet_km_f5_23", "item.nam_viet_km_f5_65", "item.nam_viet_km_r2a_30", "item.nam_viet_km_r2b_04", "item.nam_viet_km_r2d_28", "item.nam_viet_km_r2e_57", "item.nam_viet_km_r3_035", "item.nam_viet_km_r3_119", "item.nam_viet_km_r3_329", "item.nam_viet_km_tan_vien_son_than_the_kinh", "item.nam_viet_nh_u_minh_thuc_anh_kinh", "item.nam_viet_pm_thien_ma_doat_hon_kinh", "item.nam_viet_van_kiep_hoan_kiem_dao"], "nv_icon_174.webp": ["item.nam_viet_hk_pk_hop_hoan_cg7_b", "item.nam_viet_hk_pk_quy_cg7_b", "item.nam_viet_km3_fill_1x2_tho", "item.nam_viet_km4_vo_cuc_p4", "item.nam_viet_km8_dan_mach_thuy_p_5_149", "item.nam_viet_km_r2c_26", "item.nam_viet_km_r3_114", "item.nam_viet_km_r3_120", "item.nam_viet_km_r3_210", "item.nam_viet_km_r3_300", "item.nam_viet_km_r3_330", "item.nam_viet_pm_quan_tai_thiet_an"], "nv_icon_175.webp": ["item.nam_viet_dd_dung_cu_chu_tuoc_dan_lo", "item.nam_viet_loi_quang_chien_dan"], "nv_icon_176.webp": ["item.nam_viet_hk_pk_khi_cg5_a", "item.nam_viet_km0_so_nhap_than_tieu_loi_am_an", "item.nam_viet_km1_tung_lam_don_huyet_moc_truong", "item.nam_viet_km3_mau_u_5_pk", "item.nam_viet_km4_loi_tieu_p2", "item.nam_viet_km6_thanh_de_truong_sinh_p3", "item.nam_viet_km8_thanh_de_truong_sinh_p3", "item.nam_viet_km_r2e_60", "item.nam_viet_km_thanh_giong_thiet_bong", "item.nam_viet_truong_sa_hai_long_an"], "nv_icon_177.webp": ["item.nam_viet_dd_cp_dao_am_duong_quy_dao_kinh", "item.nam_viet_dd_cp_duong_thi_tieu_quyet", "item.nam_viet_dong_hai_thuy_phu_tien_kinh", "item.nam_viet_hk_cp_am_sat_cg8_a", "item.nam_viet_hk_cp_kim_phap_cg7_a", "item.nam_viet_hk_cp_quy_cg5_a", "item.nam_viet_huyet_co_viet_huyet_than_kinh", "item.nam_viet_huyet_u_minh_huyet_nang_kinh", "item.nam_viet_km0_bat_dong_song_mach_ngang_hau_tho_phap", "item.nam_viet_km0_ngung_suong_tam_tai_ngang_suong_tuyet_dien", "item.nam_viet_km0_thuy_trieu_tam_tai_ngang_tam_phap", "item.nam_viet_km1_ban_thach_tam_tai_doc_tran_nhac_quyet", "item.nam_viet_km1_fill_2x1_moc", "item.nam_viet_km1_fill_f_5_kim", "item.nam_viet_km1_fill_plus_5_thuy", "item.nam_viet_km1_fill_v_5_am", "item.nam_viet_km1_fill_y_5_thuy", "item.nam_viet_km1_luyen_khi_bach_kim_kiem_quyet", "item.nam_viet_km1_luyen_khi_hong_ha_thuy_kinh", "item.nam_viet_km1_van_vu_thong_thien_truc_hai_dien", "item.nam_viet_km2_fill_2x2_thuy", "item.nam_viet_km2_fill_s_4_thuy", "item.nam_viet_km2_loi_am_song_mach_ngang_than_tieu_kinh", "item.nam_viet_km2_thai_am_ky_lan_giac_ngung_bang_luc", "item.nam_viet_km3_bang_ngoc_p3", "item.nam_viet_km3_fill_f_5_am", "item.nam_viet_km3_fill_i_5_am", "item.nam_viet_km3_mau_2x1_cp", "item.nam_viet_km3_song_thuy_bang_6", "item.nam_viet_km4_fill_1x2_thuy", "item.nam_viet_km4_fill_t_4_tho", "item.nam_viet_km4_fill_u_5_phong", "item.nam_viet_km4_mau_1x2_cp", "item.nam_viet_km4_mau_z_4_cp", "item.nam_viet_km4_thuy_trieu_p3", "item.nam_viet_km4_vo_cuc_p1", "item.nam_viet_km5_fill_i_5_am", "item.nam_viet_km5_fill_v_5_bang", "item.nam_viet_km5_mau_3x1_cp", "item.nam_viet_km5_mau_plus_5_cp", "item.nam_viet_km5_phong_van_p3", "item.nam_viet_km5_song_thuy_bang_6", "item.nam_viet_km6_bach_long_hai_trieu_p3", "item.nam_viet_km6_huyen_minh_han_ngoc_p3", "item.nam_viet_km6_ngu_hanh_dao_tong_p3", "item.nam_viet_km6_thien_kiem_vo_cuc_p5", "item.nam_viet_km7_cuu_u_van_doc_p1", "item.nam_viet_km7_hon_nguyen_vo_sac_p5", "item.nam_viet_km7_ngu_hanh_dao_tong_p1", "item.nam_viet_km7_thai_bach_kiem_p3", "item.nam_viet_km7_vosac_2x1", "item.nam_viet_km8_bang_phong_2x1_90", "item.nam_viet_km8_dan_mach_thuy_t_4_158", "item.nam_viet_km8_hon_nguyen_vo_sac_p3", "item.nam_viet_km8_thien_kiem_vo_cuc_p5", "item.nam_viet_km_cuu_thien_xich_loi_chan_kinh", "item.nam_viet_km_cuu_u_linh_phu_quyet", "item.nam_viet_km_f1_25", "item.nam_viet_km_f1_57", "item.nam_viet_km_f2_10", "item.nam_viet_km_f2_42", "item.nam_viet_km_f3_03", "item.nam_viet_km_f3_34", "item.nam_viet_km_f3_45", "item.nam_viet_km_f3_47", "item.nam_viet_km_f4_29", "item.nam_viet_km_f5_27", "item.nam_viet_km_f5_30", "item.nam_viet_km_f5_69", "item.nam_viet_km_r2a_34", "item.nam_viet_km_r2b_11", "item.nam_viet_km_r2c_01", "item.nam_viet_km_r2c_43", "item.nam_viet_km_r2d_05", "item.nam_viet_km_r2d_32", "item.nam_viet_km_r2d_34", "item.nam_viet_km_r2d_56", "item.nam_viet_km_r2d_74", "item.nam_viet_km_r2d_82", "item.nam_viet_km_r2e_61", "item.nam_viet_km_r3_039", "item.nam_viet_km_r3_123", "item.nam_viet_km_r3_156", "item.nam_viet_km_r3_158", "item.nam_viet_km_r3_165", "item.nam_viet_km_r3_213", "item.nam_viet_km_r3_294", "item.nam_viet_km_truong_son_co_doc_kinh", "item.nam_viet_mt_thap_dien_mai_phuc", "item.nam_viet_nh_hau_tho_tai_vat_quyet", "item.nam_viet_nho_thang_long_ngoc_gian", "item.nam_viet_pm_co_mo_thi_sat_kinh"], "nv_icon_178.webp": [], "nv_icon_179.webp": ["item.nam_viet_hk_pk_the_cg7_a", "item.nam_viet_km0_so_nhap_thuy_trieu_long_lan_thuan", "item.nam_viet_km1_fill_j_4_kim", "item.nam_viet_km2_fill_2x2_loi", "item.nam_viet_km3_mau_1x1_pk", "item.nam_viet_km5_dn_loi_1x1_0", "item.nam_viet_km6_chu_tuoc_dan_hoa_p4", "item.nam_viet_km_r2c_23", "item.nam_viet_pm_ong_nua_kich_doc"], "nv_icon_180.webp": ["item.nam_viet_hk_pk_khi_cg8_a", "item.nam_viet_km0_so_nhap_canh_kim_kim_tram", "item.nam_viet_km2_dan_hoa_du_long_xich_tieu_kiem", "item.nam_viet_km3_kiem_cot_bo_p4", "item.nam_viet_km4_fill_l_3_bang", "item.nam_viet_km5_kiem_cot_bo_p2", "item.nam_viet_km7_dan_mach_am_3x1_155", "item.nam_viet_km8_dan_mach_kim_l_3_165", "item.nam_viet_km_r2d_35", "item.nam_viet_km_r2d_58"], "nv_icon_181.webp": ["item.nam_viet_bao_do_manh_4", "item.nam_viet_km0_canh_kim_tam_tai_doc_kiem_dien", "item.nam_viet_km0_nguyen_khi_don_huyet_chan_nguyen_phap", "item.nam_viet_km0_so_nhap_tich_tinh_vo_tuong_kinh", "item.nam_viet_km1_fill_2x2_hoa", "item.nam_viet_km1_fill_l_5_thuy", "item.nam_viet_km1_fill_v_5_tho", "item.nam_viet_km1_quy_coc_thien_tru_cuu_u_phap", "item.nam_viet_km2_bich_ba_don_huyet_luu_van_phap", "item.nam_viet_km2_fill_2x1_kim", "item.nam_viet_km2_fill_l_5_phong", "item.nam_viet_km2_fill_v_5_phong", "item.nam_viet_km2_truc_co_cuu_long_trieu_tich_quyet", "item.nam_viet_km3_fill_f_5_tho", "item.nam_viet_km4_fill_i_5_moc", "item.nam_viet_km4_fill_t_5_loi", "item.nam_viet_km4_mau_2x1_cp", "item.nam_viet_km4_moc_linh_p3", "item.nam_viet_km4_thiet_hoang_bo_p3", "item.nam_viet_km5_dn_vo_sac_3x1_1", "item.nam_viet_km5_fill_j_4_moc", "item.nam_viet_km5_fill_y_5_kim", "item.nam_viet_km5_mau_i_4_cp", "item.nam_viet_km5_song_hoa_tho_10", "item.nam_viet_km6_phong_am_plus_5_124", "item.nam_viet_km6_vosac_l_4", "item.nam_viet_km6_vosac_z_4", "item.nam_viet_km7_dan_mach_bang_1x1_162", "item.nam_viet_km7_kim_1x1_78", "item.nam_viet_km7_ngu_hanh_dao_tong_p5", "item.nam_viet_km8_ngu_hanh_dao_tong_p3", "item.nam_viet_km_f1_29", "item.nam_viet_km_f2_14", "item.nam_viet_km_f3_49", "item.nam_viet_km_f4_33", "item.nam_viet_km_f5_31", "item.nam_viet_km_f5_73", "item.nam_viet_km_r2a_38", "item.nam_viet_km_r2b_06", "item.nam_viet_km_r2c_05", "item.nam_viet_km_r2c_47", "item.nam_viet_km_r2d_36", "item.nam_viet_km_r2d_78", "item.nam_viet_km_r3_001", "item.nam_viet_km_r3_043", "item.nam_viet_km_r3_085", "item.nam_viet_km_r3_127", "item.nam_viet_km_r3_169", "item.nam_viet_km_r3_211", "item.nam_viet_km_r3_253"], "nv_icon_182.webp": [], "nv_icon_183.webp": ["item.nam_viet_dd_dung_cu_ngoc_but_thien_su", "item.nam_viet_dd_pk_tien_bach_quy_da_hanh_do", "item.nam_viet_hk_pk_khoi_loi_cg6_a", "item.nam_viet_km1_tan_vien_son_than_thuy_tinh_dang", "item.nam_viet_km3_dn_bang_3x1_1", "item.nam_viet_km3_mau_f_5_pk", "item.nam_viet_km4_song_thuy_phong_7", "item.nam_viet_km5_thuy_trieu_p4", "item.nam_viet_km6_kim_moc_1x2_85", "item.nam_viet_km8_dan_mach_moc_1x2_139", "item.nam_viet_km_f2_16", "item.nam_viet_km_r2d_06", "item.nam_viet_km_r2d_83", "item.nam_viet_km_r3_052", "item.nam_viet_km_thai_at_thien_phu_ban"], "nv_icon_184.webp": ["item.nam_viet_hk_pk_khi_cg6_b", "item.nam_viet_hk_pk_thi_cg8_a", "item.nam_viet_km1_chu_tuoc_song_mach_ngang_hoa_ngoc_an", "item.nam_viet_km3_fill_i_4_am", "item.nam_viet_km4_mau_2x2_pk", "item.nam_viet_km5_bang_ngoc_p4", "item.nam_viet_km8_ho_phach_am_hon_p3", "item.nam_viet_km_r2c_31", "item.nam_viet_km_r2d_39", "item.nam_viet_km_r3_046", "item.nam_viet_km_r3_126", "item.nam_viet_km_r3_172", "item.nam_viet_km_r3_216", "item.nam_viet_km_r3_256", "item.nam_viet_km_r3_298", "item.nam_viet_km_r3_302", "item.nam_viet_tb_bach_ngoc_tinh_the"], "nv_icon_185.webp": ["item.nam_viet_hk_pk_khoi_loi_cg7_b", "item.nam_viet_hk_pk_tho_phap_cg5_a", "item.nam_viet_km3_fill_i_4_tho", "item.nam_viet_km3_fill_p_5_loi", "item.nam_viet_km5_dn_thuy_l_3_1", "item.nam_viet_km5_vo_cuc_p2", "item.nam_viet_km8_nam_viet_tran_quoc_p2", "item.nam_viet_km_r2d_08", "item.nam_viet_km_r3_132", "item.nam_viet_km_r3_218", "item.nam_viet_km_r3_305"], "nv_icon_186.webp": ["item.nam_viet_km2_fill_i_5_am", "item.nam_viet_km5_mau_u_5_pk", "item.nam_viet_km_r2e_28"], "nv_icon_187.webp": ["item.nam_viet_hk_pk_phat_cg5_b", "item.nam_viet_hk_pk_phong_phap_cg6_b", "item.nam_viet_km4_dn_vo_sac_1x1_0", "item.nam_viet_km4_fill_t_5_bang", "item.nam_viet_km_r2b_47", "item.nam_viet_km_r3_081"], "nv_icon_188.webp": ["item.nam_viet_dd_pk_dao_hoang_sa_thuy_long_thuong", "item.nam_viet_km0_huyen_dieu_khuc_xich_dao_phu", "item.nam_viet_km2_truc_co_dai_dao_thai_cuc_ban", "item.nam_viet_km6_dan_mach_tho_l_4_169", "item.nam_viet_km_r3_222"], "nv_icon_189.webp": ["item.nam_viet_km0_cuu_long_don_huyet_luu_van_phap", "item.nam_viet_km0_so_nhap_bach_kim_kiem_quyet", "item.nam_viet_km0_thai_so_don_huyet_dao_tam_luc", "item.nam_viet_km1_cuu_am_thanh_long_trao_tam_phap", "item.nam_viet_km1_fill_z_4_hoa", "item.nam_viet_km1_luyen_khi_hoa_lan_hoa_quyet", "item.nam_viet_km2_cuu_dinh_song_mach_ngang_cot_kinh", "item.nam_viet_km2_fill_3x1_phong", "item.nam_viet_km2_fill_3x1_vo_sac", "item.nam_viet_km2_fill_plus_5_hoa", "item.nam_viet_km2_fill_y_5_vo_sac", "item.nam_viet_km2_truc_co_huyet_nguyet_u_minh_kinh", "item.nam_viet_km3_dn_loi_1x3_1", "item.nam_viet_km4_fill_1x2_am", "item.nam_viet_km4_mau_i_4_cp", "item.nam_viet_km4_song_hoa_tho_10", "item.nam_viet_km5_fill_1x3_thuy", "item.nam_viet_km5_fill_l_5_bang", "item.nam_viet_km5_fill_z_4_moc", "item.nam_viet_km5_mau_l_4_cp", "item.nam_viet_km6_am_1x3_94", "item.nam_viet_km6_vosac_y_5", "item.nam_viet_km7_am_1x3_94", "item.nam_viet_km7_dan_mach_kim_2x2_156", "item.nam_viet_km_f1_37", "item.nam_viet_km_f3_15", "item.nam_viet_km_f3_57", "item.nam_viet_km_f4_41", "item.nam_viet_km_f5_39", "item.nam_viet_km_r2a_46", "item.nam_viet_km_r2b_09", "item.nam_viet_km_r2b_39", "item.nam_viet_km_r2c_13", "item.nam_viet_km_r2d_44", "item.nam_viet_km_r2d_86", "item.nam_viet_km_r3_051", "item.nam_viet_km_r3_093", "item.nam_viet_km_r3_135", "item.nam_viet_km_r3_177", "item.nam_viet_km_r3_219", "item.nam_viet_km_r3_261", "item.nam_viet_km_r3_303"], "nv_icon_190.webp": ["item.nam_viet_hk_pk_doc_cg5_b", "item.nam_viet_km1_tan_vien_son_than_loi_linh_chau", "item.nam_viet_km3_dn_thuy_1x2_1", "item.nam_viet_km3_fill_v_5_vo_sac", "item.nam_viet_km5_hoa_diem_p4", "item.nam_viet_km5_mau_l_4_pk", "item.nam_viet_km6_am_2x1_91", "item.nam_viet_km7_phong_f_5_135", "item.nam_viet_km8_vosac_v_5", "item.nam_viet_km_r2d_75", "item.nam_viet_km_r3_094", "item.nam_viet_km_r3_136", "item.nam_viet_km_r3_159", "item.nam_viet_km_r3_220"], "nv_icon_191.webp": ["item.nam_viet_hk_pk_hoa_phap_cg5_b", "item.nam_viet_km1_vo_anh_khuc_xich_bach_hac_vu", "item.nam_viet_km3_fill_1x2_am", "item.nam_viet_km3_tho_nhac_p4", "item.nam_viet_km4_thuy_trieu_p4", "item.nam_viet_km6_am_3x1_97", "item.nam_viet_km6_ho_phach_am_hon_p3", "item.nam_viet_km8_dan_mach_phong_1x2_163", "item.nam_viet_km8_vosac_t_5", "item.nam_viet_km_f2_05", "item.nam_viet_km_r2a_48", "item.nam_viet_km_r2d_89", "item.nam_viet_km_r3_011", "item.nam_viet_km_r3_161"], "nv_icon_192.webp": [], "nv_icon_193.webp": ["item.nam_viet_hk_pk_thi_cg6_a", "item.nam_viet_km1_kinh_loi_khuc_xich_kinh_loi_co", "item.nam_viet_km2_da_hanh_linh_dinh_quy_dien_giap", "item.nam_viet_km2_fill_y_5_thuy", "item.nam_viet_km3_hoa_diem_p4", "item.nam_viet_km4_fill_y_5_kim", "item.nam_viet_km5_fill_y_5_vo_sac", "item.nam_viet_km6_loi_phong_y_5_137", "item.nam_viet_km7_dan_mach_loi_3x1_143", "item.nam_viet_km7_kim_bang_phong_t_4_109", "item.nam_viet_km7_kim_thuy_tho_t_5_129", "item.nam_viet_km7_vosac_f_5", "item.nam_viet_km8_phu_dong_loi_giap_p4", "item.nam_viet_phu_dong_thiet_ma_giap"], "nv_icon_194.webp": ["item.nam_viet_km0_dia_mach_tam_tai_doc_tho_kinh", "item.nam_viet_km1_fill_f_5_thuy", "item.nam_viet_km1_fill_q_5_am", "item.nam_viet_km1_fill_z_4_vo_sac", "item.nam_viet_km1_thanh_khe_ngu_mach_lien_chau_thuy_kinh", "item.nam_viet_km2_fill_f_5_vo_sac", "item.nam_viet_km2_fill_z_4_tho", "item.nam_viet_km2_thach_bich_ngu_hanh_nghich_ky_dia_mach_dien", "item.nam_viet_km2_truc_co_pha_ac_than_tieu_kinh", "item.nam_viet_km3_dn_tho_1x1_0", "item.nam_viet_km3_mau_f_5_cp", "item.nam_viet_km4_fill_l_4_bang", "item.nam_viet_km4_fill_z_4_am", "item.nam_viet_km4_vo_cuc_p3", "item.nam_viet_km5_fill_2x2_hoa", "item.nam_viet_km5_fill_p_5_bang", "item.nam_viet_km5_hoa_diem_p3", "item.nam_viet_km5_song_tho_am_12", "item.nam_viet_km6_dan_mach_moc_1x3_166", "item.nam_viet_km6_thien_kiem_vo_cuc_p1", "item.nam_viet_km7_am_l_3_100", "item.nam_viet_km7_bang_phong_am_2x2_102", "item.nam_viet_km7_lac_viet_hoang_co_p1", "item.nam_viet_km8_dan_mach_loi_2x1_152", "item.nam_viet_km8_thai_bach_kiem_p3", "item.nam_viet_km8_vosac_z_4", "item.nam_viet_km_f1_42", "item.nam_viet_km_f2_27", "item.nam_viet_km_f3_20", "item.nam_viet_km_f4_04", "item.nam_viet_km_f5_02", "item.nam_viet_km_f5_44", "item.nam_viet_km_r2b_02", "item.nam_viet_km_r2b_17", "item.nam_viet_km_r2b_44", "item.nam_viet_km_r2c_18", "item.nam_viet_km_r2d_07", "item.nam_viet_km_r3_014", "item.nam_viet_km_r3_140", "item.nam_viet_km_r3_308"], "nv_icon_195.webp": ["item.nam_viet_dd_pk_tien_cuong_phong_tien_phien", "item.nam_viet_dd_pk_tien_vo_sac_tien_ngoc_an", "item.nam_viet_hk_pk_dan_cg6_a", "item.nam_viet_hk_pk_moc_phap_cg6_a", "item.nam_viet_km0_dia_hoa_khuc_xich_hoa_ngoc_an", "item.nam_viet_km1_fill_i_5_hoa", "item.nam_viet_km4_fill_1x2_hoa", "item.nam_viet_km4_hoa_diem_p2", "item.nam_viet_km_hong_lac_tien_phu_ngoc", "item.nam_viet_km_r2a_15", "item.nam_viet_km_r2a_36", "item.nam_viet_km_r2c_10", "item.nam_viet_nh_u_anh_doat_menh_liem"], "nv_icon_196.webp": ["item.nam_viet_dd_pk_dao_hong_nhan_hop_hoan_linh", "item.nam_viet_km0_tieu_dao_khuc_xich_phi_hoang_luan", "item.nam_viet_km1_dai_dao_ngu_phuong_trung_cung_vo_tuong_boi", "item.nam_viet_km3_mau_j_4_pk", "item.nam_viet_km6_ngu_hanh_dao_tong_p4", "item.nam_viet_km_r3_230"], "nv_icon_197.webp": ["item.nam_viet_hk_pk_am_phap_cg8_a", "item.nam_viet_hk_pk_loi_phap_cg8_a", "item.nam_viet_hk_pk_phat_cg7_a", "item.nam_viet_km1_fill_1x1_vo_sac", "item.nam_viet_km1_fill_p_5_hoa", "item.nam_viet_km1_fill_plus_5_hoa", "item.nam_viet_km1_fill_t_5_hoa", "item.nam_viet_km1_fill_t_5_loi", "item.nam_viet_km1_fill_v_5_loi", "item.nam_viet_km1_quy_nhat_khuc_xich_thai_cuc_ban", "item.nam_viet_km2_chan_nguyen_bach_ho_trao_thai_cuc_ban", "item.nam_viet_km2_fill_1x1_bang", "item.nam_viet_km2_fill_1x2_moc", "item.nam_viet_km2_fill_1x3_thuy", "item.nam_viet_km2_fill_2x1_moc", "item.nam_viet_km2_fill_2x2_moc", "item.nam_viet_km2_fill_q_5_am", "item.nam_viet_km3_bang_ngoc_p2", "item.nam_viet_km3_bang_ngoc_p4", "item.nam_viet_km3_dn_am_2x1_1", "item.nam_viet_km3_mau_2x2_pk", "item.nam_viet_km3_mau_i_4_pk", "item.nam_viet_km4_fill_z_4_vo_sac", "item.nam_viet_km5_dn_tho_3x1_1", "item.nam_viet_km5_dn_vo_sac_1x1_0", "item.nam_viet_km5_fill_1x3_vo_sac", "item.nam_viet_km5_fill_v_5_hoa", "item.nam_viet_km5_tam_tho_am_moc_7", "item.nam_viet_km6_bang_1x1_83", "item.nam_viet_km6_dan_mach_moc_1x2_139", "item.nam_viet_km6_hoa_1x1_81", "item.nam_viet_km7_chu_tuoc_dan_hoa_p2", "item.nam_viet_km7_tu_tuong_bien_di_p2", "item.nam_viet_km8_dan_mach_tho_1x2_151", "item.nam_viet_km8_dan_mach_tho_l_4_169", "item.nam_viet_km8_huyen_minh_han_ngoc_p2", "item.nam_viet_km_cuu_thien_loi_hoa_thap", "item.nam_viet_km_dong_thap_bach_thu_linh", "item.nam_viet_km_r2b_35", "item.nam_viet_km_r2b_57", "item.nam_viet_km_r2c_27", "item.nam_viet_km_r2e_16", "item.nam_viet_pm_thap_dien_sinh_tu_bo"], "nv_icon_198.webp": ["item.nam_viet_dd_pk_dao_nam_hai_hai_quang_kinh", "item.nam_viet_km0_so_nhap_dai_dao_thai_cuc_ban", "item.nam_viet_km0_u_minh_tam_tai_ngang_am_anh_sa", "item.nam_viet_km3_mau_l_5_pk", "item.nam_viet_km7_ngu_hanh_dao_tong_p2", "item.nam_viet_pm_dao_hoa_linh_lung_dai"], "nv_icon_199.webp": ["item.nam_viet_hk_pk_thi_cg6_b", "item.nam_viet_km1_loi_am_linh_dinh_thien_loi_phu", "item.nam_viet_km2_tich_lich_kim_khuc_xich_kim_tram", "item.nam_viet_km3_mau_1x2_pk", "item.nam_viet_km4_fill_y_5_tho", "item.nam_viet_km5_kim_kiem_p4", "item.nam_viet_km6_phu_dong_loi_giap_p2", "item.nam_viet_km7_kim_thuy_hoa_f_5_133", "item.nam_viet_km7_vosac_l_3", "item.nam_viet_km8_tu_tuong_bien_di_p2", "item.nam_viet_pm_van_nam_ngoc_quan_giap"], "nv_icon_200.webp": [], "nv_icon_201.webp": ["item.nam_viet_km2_fill_i_5_phong", "item.nam_viet_km7_huyen_minh_han_ngoc_p1", "item.nam_viet_km_r2b_18"], "nv_icon_202.webp": ["item.nam_viet_chay_gia_gao_kim_cuong", "item.nam_viet_dd_pk_kim_quy_ho_tam_kinh", "item.nam_viet_hk_pk_am_cg5_a", "item.nam_viet_hk_pk_am_sat_cg6_a", "item.nam_viet_hk_pk_kim_phap_cg5_b", "item.nam_viet_hk_pk_kim_phap_cg8_a", "item.nam_viet_hk_pk_the_cg8_a", "item.nam_viet_km0_lac_nhan_huyen_vu_giac_vo_anh_cham", "item.nam_viet_km0_so_nhap_lac_nhan_lac_nhan_tieu", "item.nam_viet_km1_bach_hac_song_mach_doc_lac_nhan_tieu", "item.nam_viet_km1_fill_1x1_loi", "item.nam_viet_km1_fill_j_4_bang", "item.nam_viet_km1_fill_v_5_phong", "item.nam_viet_km1_luyen_khi_an_anh_vo_thanh_tieu", "item.nam_viet_km1_luyen_khi_loi_am_kinh_loi_co", "item.nam_viet_km1_phieu_dieu_song_mach_doc_phi_hoang_luan", "item.nam_viet_km2_bach_hac_thien_tru_lac_nhan_tieu", "item.nam_viet_km2_chan_thien_khuc_xich_kinh_loi_co", "item.nam_viet_km2_thanh_phong_ban_xa_phong_linh_doi", "item.nam_viet_km2_truc_co_thien_phong_phong_linh_doi", "item.nam_viet_km3_fill_1x3_moc", "item.nam_viet_km3_fill_z_4_am", "item.nam_viet_km3_mau_z_4_pk", "item.nam_viet_km4_fill_z_4_loi", "item.nam_viet_km4_mau_z_4_pk", "item.nam_viet_km4_thiet_hoang_bo_p4", "item.nam_viet_km5_fill_j_4_kim", "item.nam_viet_km5_loi_tieu_p2", "item.nam_viet_km5_mau_l_3_pk", "item.nam_viet_km6_tho_loi_2x1_89", "item.nam_viet_km7_cuu_tieu_than_loi_p2", "item.nam_viet_km8_am_2x1_91", "item.nam_viet_km8_cuu_tieu_than_loi_p2", "item.nam_viet_km_f1_04", "item.nam_viet_km_kim_quy_ho_tam_kinh", "item.nam_viet_km_r2c_02", "item.nam_viet_km_r2e_20", "item.nam_viet_km_r2e_32", "item.nam_viet_km_r2e_55", "item.nam_viet_mr_phat_bat_nha_kim_chung", "item.nam_viet_no_than_lien_chau"], "nv_icon_203.webp": ["item.nam_viet_hk_pk_phat_cg6_b", "item.nam_viet_hk_pk_phu_cg6_b", "item.nam_viet_hk_pk_tho_phap_cg6_b", "item.nam_viet_km4_fill_v_5_bang", "item.nam_viet_km_r2b_59", "item.nam_viet_km_r3_084"], "nv_icon_204.webp": ["item.nam_viet_mr_tru_vat_cuu_dinh_can_khon"], "nv_icon_205.webp": ["item.nam_viet_km2_fill_l_5_vo_sac", "item.nam_viet_km7_kim_moc_2x1_88", "item.nam_viet_km_r2b_28"], "nv_icon_206.webp": ["item.nam_viet_km2_fill_p_5_phong", "item.nam_viet_km7_loi_1x1_82", "item.nam_viet_km_r2b_32"], "nv_icon_207.webp": ["item.nam_viet_hk_pk_am_phap_cg8_b", "item.nam_viet_hk_pk_nho_cg8_b", "item.nam_viet_km2_fill_l_4_moc", "item.nam_viet_km3_vo_cuc_p4", "item.nam_viet_km5_fill_z_4_kim", "item.nam_viet_km7_dan_mach_thuy_p_5_149", "item.nam_viet_km8_moc_thuy_hoa_3x1_95", "item.nam_viet_km_r3_184"], "nv_icon_208.webp": ["item.nam_viet_hk_pk_am_sat_cg7_a", "item.nam_viet_hk_pk_phong_phap_cg7_a", "item.nam_viet_hk_pk_quy_cg6_b", "item.nam_viet_hk_pk_tran_cg5_a", "item.nam_viet_km4_song_kim_tho_1", "item.nam_viet_km_r2d_37", "item.nam_viet_km_r3_086"], "nv_icon_209.webp": [], "nv_icon_210.webp": [], "nv_icon_211.webp": ["item.nam_viet_km2_fill_plus_5_phong", "item.nam_viet_km7_phong_1x1_84", "item.nam_viet_km_r2b_36"], "nv_icon_212.webp": ["item.nam_viet_hk_pk_hoa_phap_cg6_a", "item.nam_viet_km1_fill_u_5_moc", "item.nam_viet_km2_quang_minh_thong_thien_truc_liet_hoa_phien", "item.nam_viet_km4_mau_l_5_pk", "item.nam_viet_quat_mo_cuong_phong"], "nv_icon_213.webp": ["item.nam_viet_hk_pk_hoa_phap_cg8_a", "item.nam_viet_km1_fill_l_3_hoa", "item.nam_viet_km3_fill_2x1_bang", "item.nam_viet_km5_mau_z_4_pk", "item.nam_viet_km8_dan_mach_phong_l_4_145"], "nv_icon_214.webp": ["item.nam_viet_dd_pk_dao_thai_hu_bat_quai_ban", "item.nam_viet_km1_dai_dao_thanh_long_trao_dao_phu", "item.nam_viet_km3_mau_t_5_pk", "item.nam_viet_km7_ngu_hanh_dao_tong_p4", "item.nam_viet_pm_huyet_ngoc_ma_dao"], "nv_icon_215.webp": ["item.nam_viet_hk_pk_am_sat_cg8_b", "item.nam_viet_hk_pk_phat_cg8_b", "item.nam_viet_hk_pk_tran_cg8_b", "item.nam_viet_km3_mau_2x1_pk", "item.nam_viet_km4_dn_loi_1x1_0", "item.nam_viet_km5_mau_3x1_pk", "item.nam_viet_km7_hoa_tho_bang_plus_5_123", "item.nam_viet_km8_moc_thuy_hoa_i_4_103", "item.nam_viet_km_r3_190"], "nv_icon_216.webp": ["item.nam_viet_bm_phoi_huyen_hoang_ho_tam", "item.nam_viet_hong_ha_han_ngoc_kien", "item.nam_viet_km2_truc_co_thuy_trieu_long_lan_thuan", "item.nam_viet_km8_ho_phach_am_hon_p2", "item.nam_viet_km_r3_260"], "nv_icon_217.webp": ["item.nam_viet_hk_pk_phat_cg8_a", "item.nam_viet_km1_fill_l_5_hoa", "item.nam_viet_km3_mau_q_5_pk", "item.nam_viet_km6_kim_bang_phong_t_4_109", "item.nam_viet_km8_phong_f_5_135"], "nv_icon_218.webp": ["item.nam_viet_bm_phoi_linh_thach_ho_tam", "item.nam_viet_hk_pk_bang_phap_cg8_b", "item.nam_viet_hk_pk_phong_phap_cg8_b", "item.nam_viet_km3_mau_plus_5_pk", "item.nam_viet_km4_fill_2x2_phong", "item.nam_viet_km5_mau_i_4_pk", "item.nam_viet_km7_kim_moc_1x2_85", "item.nam_viet_km8_moc_thuy_hoa_q_5_117", "item.nam_viet_km_bach_ho_ngu_thu_phu", "item.nam_viet_km_r3_192"], "nv_icon_219.webp": [], "nv_icon_220.webp": ["item.nam_viet_bm_phoi_thai_at_loi_van", "item.nam_viet_hk_pk_am_cg7_b", "item.nam_viet_hk_pk_moc_phap_cg5_b", "item.nam_viet_km1_thien_dia_bach_ho_trao_thai_cuc_ban", "item.nam_viet_km3_mau_s_4_pk", "item.nam_viet_km4_tam_thuy_bang_am_11", "item.nam_viet_km8_thuy_tho_loi_l_4_105", "item.nam_viet_km_r2d_29", "item.nam_viet_km_r2e_11", "item.nam_viet_km_r3_058", "item.nam_viet_km_van_don_tran_hai_ban"], "nv_icon_221.webp": ["item.nam_viet_hk_cp_kim_phap_cg8_a", "item.nam_viet_km0_kinh_loi_song_mach_doc_than_tieu_kinh", "item.nam_viet_km1_fill_i_4_loi", "item.nam_viet_km2_fill_p_5_loi", "item.nam_viet_km3_fill_l_4_loi", "item.nam_viet_km4_fill_f_5_loi", "item.nam_viet_km5_fill_1x2_vo_sac", "item.nam_viet_km5_fill_l_4_loi", "item.nam_viet_km6_loi_1x1_82", "item.nam_viet_km6_tu_tuong_bien_di_p3", "item.nam_viet_km8_loi_bang_am_j_4_108", "item.nam_viet_km_f2_29", "item.nam_viet_km_f3_37", "item.nam_viet_km_r2c_03", "item.nam_viet_km_r2c_25", "item.nam_viet_km_r3_187"], "nv_icon_222.webp": ["item.nam_viet_huyen_thiet_phoi_kiem", "item.nam_viet_tq_doan_nhac_ban_long", "item.nam_viet_tq_nhat_kiem_khai_thien"], "nv_icon_223.webp": ["item.nam_viet_km2_fill_q_5_phong", "item.nam_viet_km7_phong_am_plus_5_124", "item.nam_viet_km_r2b_40"], "nv_icon_224.webp": ["item.nam_viet_km2_hong_ha_huyen_vu_giac_thanh_tuyen_luc", "item.nam_viet_km7_phu_dong_loi_giap_p1", "item.nam_viet_km_r2b_46"], "nv_icon_225.webp": ["item.nam_viet_dd_cp_dao_vo_cuc_thai_hu_cong", "item.nam_viet_dd_cp_tien_u_minh_thi_tien_kinh", "item.nam_viet_hk_cp_bang_phap_cg5_a", "item.nam_viet_hk_cp_ma_cg7_a", "item.nam_viet_hk_cp_thi_cg6_a", "item.nam_viet_km0_phieu_dieu_bach_ho_trao_phong_hanh_luc", "item.nam_viet_km1_bang_phach_khuc_xich_thai_am_phap", "item.nam_viet_km1_fill_i_4_vo_sac", "item.nam_viet_km1_fill_q_5_bang", "item.nam_viet_km1_han_giang_bach_ho_trao_thuy_kinh", "item.nam_viet_km1_luyen_khi_phieu_dieu_ngu_phong_kinh", "item.nam_viet_km1_vong_xuyen_tu_tuong_phuong_am_hon_quyet", "item.nam_viet_km2_fill_3x1_moc", "item.nam_viet_km2_han_giang_ngu_mach_lien_chau_thuy_kinh", "item.nam_viet_km2_thanh_khe_thong_thien_truc_hai_dien", "item.nam_viet_km3_dn_bang_1x1_0", "item.nam_viet_km3_fill_i_5_bang", "item.nam_viet_km3_mau_2x2_cp", "item.nam_viet_km3_tam_tai_bo_p1", "item.nam_viet_km4_fill_2x1_bang", "item.nam_viet_km4_fill_v_5_moc", "item.nam_viet_km5_am_uyen_p1", "item.nam_viet_km5_fill_2x2_loi", "item.nam_viet_km5_fill_i_5_thuy", "item.nam_viet_km5_mau_y_5_cp", "item.nam_viet_km5_tam_kim_tho_hoa_0", "item.nam_viet_km6_bang_phong_2x1_90", "item.nam_viet_km6_kim_moc_thuy_u_5_120", "item.nam_viet_km6_vosac_l_5", "item.nam_viet_km7_dan_mach_bang_2x2_144", "item.nam_viet_km7_thien_kiem_vo_cuc_p3", "item.nam_viet_km8_bang_phong_am_2x2_102", "item.nam_viet_km8_ho_phach_am_hon_p1", "item.nam_viet_km8_tho_bang_am_i_5_132", "item.nam_viet_km_cuu_thien_duong_loi_dao_kinh", "item.nam_viet_km_f2_09", "item.nam_viet_km_f2_45", "item.nam_viet_km_f3_48", "item.nam_viet_km_f3_53", "item.nam_viet_km_f5_42", "item.nam_viet_km_phuong_hoang_nam_hai_kinh", "item.nam_viet_km_r2b_26", "item.nam_viet_km_r2d_09", "item.nam_viet_km_r2d_38", "item.nam_viet_km_r2d_57", "item.nam_viet_km_r2d_90", "item.nam_viet_km_r3_162", "item.nam_viet_km_r3_191", "item.nam_viet_km_r3_215", "item.nam_viet_km_r3_301", "item.nam_viet_nh_cuu_u_huyen_bang_dao_kinh"], "nv_icon_226.webp": ["item.nam_viet_db_bach_viet_tinh_than_quyen", "item.nam_viet_dd_cp_hu_nhi_ha_thuy_long_kinh", "item.nam_viet_dd_cp_tien_hop_hoan_tinh_hai_kinh", "item.nam_viet_hk_cp_bang_phap_cg6_a", "item.nam_viet_hk_cp_phat_cg6_a", "item.nam_viet_km0_bang_tam_don_huyet_bang_kinh", "item.nam_viet_km0_so_nhap_bach_thao_thao_kinh", "item.nam_viet_km1_cuu_long_don_huyet_luu_van_phap", "item.nam_viet_km1_fill_i_5_bang", "item.nam_viet_km1_fill_t_4_phong", "item.nam_viet_km1_han_vu_ky_lan_giac_ngung_bang_luc", "item.nam_viet_km1_luyen_khi_suong_hoa_han_tam_quyet", "item.nam_viet_km2_bang_ha_ban_xa_suong_tuyet_dien", "item.nam_viet_km2_fill_i_4_bang", "item.nam_viet_km2_han_nguc_truong_long_han_tam_quyet", "item.nam_viet_km2_truc_co_han_nguc_bang_kinh", "item.nam_viet_km3_dn_hoa_2x1_1", "item.nam_viet_km3_fill_i_5_thuy", "item.nam_viet_km3_mau_i_4_cp", "item.nam_viet_km3_thiet_hoang_bo_p3", "item.nam_viet_km4_fill_3x1_phong", "item.nam_viet_km4_fill_v_5_vo_sac", "item.nam_viet_km5_am_uyen_p3", "item.nam_viet_km5_fill_2x2_phong", "item.nam_viet_km5_fill_j_4_phong", "item.nam_viet_km5_mau_z_4_cp", "item.nam_viet_km5_thuy_trieu_p1", "item.nam_viet_km6_bang_phong_am_l_4_106", "item.nam_viet_km6_loi_bang_am_i_4_104", "item.nam_viet_km6_vosac_q_5", "item.nam_viet_km7_dan_mach_thuy_2x1_140", "item.nam_viet_km7_thien_kiem_vo_cuc_p5", "item.nam_viet_km8_bang_phong_am_l_4_106", "item.nam_viet_km8_huyen_minh_han_ngoc_p1", "item.nam_viet_km8_thuy_1x1_80", "item.nam_viet_km_bach_hoa_tu_linh_quyet", "item.nam_viet_km_f2_17", "item.nam_viet_km_f3_21", "item.nam_viet_km_f3_54", "item.nam_viet_km_f3_56", "item.nam_viet_km_f5_43", "item.nam_viet_km_r2b_34", "item.nam_viet_km_r2d_10", "item.nam_viet_km_r2d_40", "item.nam_viet_km_r2d_61", "item.nam_viet_km_r2e_62", "item.nam_viet_km_r3_195", "item.nam_viet_km_r3_199", "item.nam_viet_km_r3_217", "item.nam_viet_linh_nam_luyen_dan_kinh", "item.nam_viet_nh_bach_luyen_kim_khi_quyet"], "nv_icon_227.webp": ["item.nam_viet_km3_fill_t_4_tho", "item.nam_viet_km_bach_thu_hoan_hon_linh", "item.nam_viet_km_r3_264"], "nv_icon_228.webp": ["item.nam_viet_dp_hoi_xuan_thang_hai_thuong_phuong", "item.nam_viet_km2_linh_tuyen_tam_tai_doc_thuy_dao", "item.nam_viet_km7_tho_loi_1x2_86", "item.nam_viet_km_r2b_48"], "nv_icon_229.webp": ["item.nam_viet_hk_cp_dan_cg8_a", "item.nam_viet_hk_cp_ma_huyet_cg5_a", "item.nam_viet_hk_cp_phat_cg8_a", "item.nam_viet_hk_cp_phong_phap_cg8_a", "item.nam_viet_hk_cp_tran_cg5_a", "item.nam_viet_km0_tham_uyen_don_huyet_am_anh_dien", "item.nam_viet_km1_cuu_dinh_ngu_hanh_nghich_ky_dia_mach_dien", "item.nam_viet_km1_luyen_khi_hoang_tho_tran_nhac_quyet", "item.nam_viet_km1_tan_vien_son_than_ban_thach_cong", "item.nam_viet_km2_fill_i_5_vo_sac", "item.nam_viet_km2_hau_tho_thanh_long_trao_hau_tho_phap", "item.nam_viet_km3_fill_i_4_vo_sac", "item.nam_viet_km3_fill_v_5_am", "item.nam_viet_km3_thiet_hoang_bo_p1", "item.nam_viet_km4_fill_1x2_tho", "item.nam_viet_km4_mau_l_4_cp", "item.nam_viet_km4_tho_nhac_p3", "item.nam_viet_km5_fill_2x2_vo_sac", "item.nam_viet_km5_fill_i_5_tho", "item.nam_viet_km5_song_kim_phong_0", "item.nam_viet_km6_hon_nguyen_vo_sac_p5", "item.nam_viet_km7_am_t_4_110", "item.nam_viet_km7_dan_mach_tho_1x3_142", "item.nam_viet_km7_tho_bang_am_i_5_132", "item.nam_viet_km7_vosac_y_5", "item.nam_viet_km8_loi_bang_phong_3x1_96", "item.nam_viet_km8_vosac_3x1", "item.nam_viet_km_f1_05", "item.nam_viet_km_f1_45", "item.nam_viet_km_f3_02", "item.nam_viet_km_f3_43", "item.nam_viet_km_f3_58", "item.nam_viet_km_f4_27", "item.nam_viet_km_f5_34", "item.nam_viet_km_f5_55", "item.nam_viet_km_r2a_22", "item.nam_viet_km_r2b_37", "item.nam_viet_km_r2d_14", "item.nam_viet_km_r2e_38", "item.nam_viet_km_r3_105", "item.nam_viet_km_r3_227", "item.nam_viet_km_r3_237", "item.nam_viet_km_r3_297"], "nv_icon_230.webp": ["item.nam_viet_hk_cp_doc_cg5_a", "item.nam_viet_hk_cp_ma_huyet_cg6_a", "item.nam_viet_hk_cp_phong_phap_cg5_a", "item.nam_viet_hk_cp_quy_cg6_a", "item.nam_viet_hk_cp_tran_cg6_a", "item.nam_viet_km0_thien_dia_song_mach_doc_tam_kinh", "item.nam_viet_km1_cuu_dinh_song_mach_ngang_tran_nhac_quyet", "item.nam_viet_km1_luyen_khi_huyen_dieu_hon_nguyen_quyet", "item.nam_viet_km1_tan_vien_son_than_linh_quyen", "item.nam_viet_km2_fill_l_3_vo_sac", "item.nam_viet_km2_huyen_vu_phuong_duc_ban_thach_cong", "item.nam_viet_km3_fill_i_5_tho", "item.nam_viet_km3_fill_y_5_tho", "item.nam_viet_km3_thiet_hoang_bo_p5", "item.nam_viet_km4_fill_i_5_vo_sac", "item.nam_viet_km4_mau_l_5_cp", "item.nam_viet_km4_vo_cuc_p5", "item.nam_viet_km5_fill_3x1_am", "item.nam_viet_km5_fill_l_3_tho", "item.nam_viet_km5_tam_kim_phong_loi_10", "item.nam_viet_km6_kim_1x1_78", "item.nam_viet_km7_am_u_5_122", "item.nam_viet_km7_dan_mach_tho_v_5_160", "item.nam_viet_km7_tho_loi_bang_q_5_118", "item.nam_viet_km7_vosac_z_4", "item.nam_viet_km8_nam_viet_tran_quoc_p5", "item.nam_viet_km8_vosac_i_5", "item.nam_viet_km_f1_07", "item.nam_viet_km_f1_55", "item.nam_viet_km_f3_10", "item.nam_viet_km_f3_44", "item.nam_viet_km_f4_01", "item.nam_viet_km_f4_31", "item.nam_viet_km_f5_37", "item.nam_viet_km_f5_60", "item.nam_viet_km_r2a_39", "item.nam_viet_km_r2b_50", "item.nam_viet_km_r2d_96", "item.nam_viet_km_r2e_41", "item.nam_viet_km_r3_109", "item.nam_viet_km_r3_233", "item.nam_viet_km_r3_238"], "nv_icon_231.webp": [], "nv_icon_232.webp": ["item.nam_viet_hk_pk_ngu_thu_cg8_a", "item.nam_viet_km3_song_thuy_phong_7", "item.nam_viet_km_dong_hai_bang_ngoc_chi", "item.nam_viet_km_r3_266"], "nv_icon_233.webp": ["item.nam_viet_dd_cp_hu_sapa_bang_tam_kinh", "item.nam_viet_dd_cp_hu_thien_loi_co_quyet", "item.nam_viet_dd_cp_hu_tu_la_huyet_ma_kinh", "item.nam_viet_dd_cp_tien_thai_bach_bang_phach_kinh", "item.nam_viet_hk_cp_kiem_cg8_a", "item.nam_viet_hk_cp_phong_phap_cg6_a", "item.nam_viet_km1_kim_cuong_tam_hoa_tu_dinh_kiem_dien", "item.nam_viet_km2_lac_viet_long_quan_kiem_dien", "item.nam_viet_km3_fill_q_5_kim", "item.nam_viet_km3_tam_kim_phong_loi_10", "item.nam_viet_km4_song_kim_loi_2", "item.nam_viet_km5_fill_f_5_am", "item.nam_viet_km5_kiem_cot_bo_p1", "item.nam_viet_km6_dan_mach_bang_2x2_144", "item.nam_viet_km8_kim_1x1_78", "item.nam_viet_km_f2_35", "item.nam_viet_km_f4_05", "item.nam_viet_km_f4_40", "item.nam_viet_km_lac_hong_linh_tran_quyet", "item.nam_viet_km_r2d_50", "item.nam_viet_km_r3_244", "item.nam_viet_nh_suong_mu_han_quyet", "item.nam_viet_nh_van_moc_sinh_sinh_dao_kinh", "item.nam_viet_nh_vinh_da_thon_thien_dao_kinh", "item.nam_viet_thanh_giong_thiet_cot_dao"], "nv_icon_234.webp": ["item.nam_viet_hk_pk_phu_cg7_b", "item.nam_viet_hk_pk_thi_cg7_b", "item.nam_viet_km4_song_moc_am_5", "item.nam_viet_km_r2d_43", "item.nam_viet_km_r3_088"], "nv_icon_235.webp": ["item.nam_viet_km2_sac_ben_ngu_mach_lien_chau_chan_quyet", "item.nam_viet_km7_tho_loi_bang_f_5_134", "item.nam_viet_km_r2b_52"], "nv_icon_236.webp": ["item.nam_viet_km2_thai_so_tam_hoa_tu_dinh_quy_nhat_dien", "item.nam_viet_km8_am_1x3_94", "item.nam_viet_km_r2b_58"], "nv_icon_237.webp": ["item.nam_viet_dc_thai_co_tien_ky_8", "item.nam_viet_hk_pk_quy_cg5_a", "item.nam_viet_km1_fill_i_5_vo_sac", "item.nam_viet_km2_thai_so_ngu_hanh_ky_hu_khong_kinh", "item.nam_viet_km6_dan_mach_phong_1x2_163", "item.nam_viet_km7_cuu_u_van_doc_p4", "item.nam_viet_km_r2a_45", "item.nam_viet_km_r2b_49"], "nv_icon_238.webp": ["item.nam_viet_hk_cp_doc_cg7_a", "item.nam_viet_hk_cp_moc_phap_cg8_a", "item.nam_viet_hk_cp_phong_phap_cg7_a", "item.nam_viet_km0_u_minh_thao_song_mach_doc_truong_sinh_quyet", "item.nam_viet_km2_fill_plus_5_moc", "item.nam_viet_km2_truc_co_truong_xuan_truong_sinh_quyet", "item.nam_viet_km3_mau_s_4_cp", "item.nam_viet_km4_fill_1x3_moc", "item.nam_viet_km5_fill_i_4_vo_sac", "item.nam_viet_km5_mau_1x2_cp", "item.nam_viet_km6_chu_tuoc_dan_hoa_p3", "item.nam_viet_km6_thai_bach_kiem_p3", "item.nam_viet_km8_am_t_4_110", "item.nam_viet_km_f1_11", "item.nam_viet_km_f1_34", "item.nam_viet_km_f1_53", "item.nam_viet_km_f4_07", "item.nam_viet_km_f4_16", "item.nam_viet_km_f5_57", "item.nam_viet_km_r2a_18", "item.nam_viet_km_r2b_01", "item.nam_viet_km_r2d_88", "item.nam_viet_km_r2e_49", "item.nam_viet_km_r3_012", "item.nam_viet_km_r3_025", "item.nam_viet_km_r3_045", "item.nam_viet_km_r3_059", "item.nam_viet_km_r3_071", "item.nam_viet_km_r3_250", "item.nam_viet_km_r3_273"], "nv_icon_239.webp": ["item.nam_viet_hk_pk_hoa_phap_cg6_b", "item.nam_viet_hk_pk_quy_cg7_a", "item.nam_viet_hk_pk_tran_cg7_b", "item.nam_viet_km4_song_moc_hoa_19", "item.nam_viet_km_r2d_60", "item.nam_viet_km_r3_090"], "nv_icon_240.webp": ["item.nam_viet_hk_cp_bang_phap_cg7_a", "item.nam_viet_hk_cp_thi_cg7_a", "item.nam_viet_km0_cuu_dinh_don_huyet_cot_kinh", "item.nam_viet_km0_so_nhap_cuu_long_trieu_tich_quyet", "item.nam_viet_km1_fill_1x1_bang", "item.nam_viet_km1_fill_j_4_moc", "item.nam_viet_km1_fill_t_5_bang", "item.nam_viet_km1_huyen_thuy_tam_hoa_tu_dinh_tam_phap", "item.nam_viet_km1_ngoc_tuyet_truong_long_han_tam_quyet", "item.nam_viet_km2_bang_tam_linh_dinh_han_phach_quyet", "item.nam_viet_km2_fill_j_4_bang", "item.nam_viet_km2_han_vu_thanh_long_trao_tam_phap", "item.nam_viet_km2_truc_co_hong_ha_thuy_kinh", "item.nam_viet_km3_dn_moc_3x1_1", "item.nam_viet_km3_fill_l_3_bang", "item.nam_viet_km3_mau_plus_5_cp", "item.nam_viet_km3_thuy_trieu_p1", "item.nam_viet_km4_fill_i_4_am", "item.nam_viet_km4_mau_1x1_cp", "item.nam_viet_km5_bang_ngoc_p1", "item.nam_viet_km5_fill_l_3_bang", "item.nam_viet_km5_fill_l_4_vo_sac", "item.nam_viet_km5_phong_van_p1", "item.nam_viet_km5_thuy_trieu_p3", "item.nam_viet_km6_bang_phong_p_5_116", "item.nam_viet_km6_loi_bang_am_j_4_108", "item.nam_viet_km7_bach_long_hai_trieu_p1", "item.nam_viet_km7_dan_mach_thuy_t_4_158", "item.nam_viet_km7_thuy_1x1_80", "item.nam_viet_km8_bang_phong_p_5_116", "item.nam_viet_km8_huyen_minh_han_ngoc_p3", "item.nam_viet_km_f1_18", "item.nam_viet_km_f2_18", "item.nam_viet_km_f3_29", "item.nam_viet_km_f4_10", "item.nam_viet_km_f4_11", "item.nam_viet_km_f5_59", "item.nam_viet_km_r2b_42", "item.nam_viet_km_r2d_16", "item.nam_viet_km_r2d_42", "item.nam_viet_km_r2d_63", "item.nam_viet_km_r3_113", "item.nam_viet_km_r3_197", "item.nam_viet_km_r3_221", "item.nam_viet_km_r3_251"], "nv_icon_241.webp": ["item.nam_viet_dd_pk_hu_nam_hai_loi_co", "item.nam_viet_km1_fill_l_3_moc", "item.nam_viet_km2_fill_3x1_am", "item.nam_viet_km3_dn_moc_1x1_0", "item.nam_viet_km5_fill_l_5_moc", "item.nam_viet_km6_bach_long_hai_trieu_p4", "item.nam_viet_km6_moc_thuy_hoa_q_5_117", "item.nam_viet_km6_vosac_p_5", "item.nam_viet_km8_cuu_u_van_doc_p2", "item.nam_viet_tb_cam_thach_ngu_nhac"], "nv_icon_242.webp": ["item.nam_viet_hk_cp_tho_phap_cg7_a", "item.nam_viet_km0_loi_am_song_mach_ngang_loi_tam_quyet", "item.nam_viet_km1_fill_z_4_loi", "item.nam_viet_km2_fill_plus_5_loi", "item.nam_viet_km3_fill_s_4_loi", "item.nam_viet_km4_fill_p_5_loi", "item.nam_viet_km5_fill_plus_5_am", "item.nam_viet_km5_fill_s_4_loi", "item.nam_viet_km6_loi_bang_phong_3x1_96", "item.nam_viet_km7_loi_bang_am_j_4_108", "item.nam_viet_km8_loi_phong_t_5_130", "item.nam_viet_km_f3_50", "item.nam_viet_km_f4_19", "item.nam_viet_km_r2c_07", "item.nam_viet_km_r3_163", "item.nam_viet_km_r3_263"], "nv_icon_243.webp": ["item.nam_viet_km2_tieu_dao_khuc_xich_phong_hanh_luc", "item.nam_viet_km8_am_l_3_100", "item.nam_viet_km_r2c_24"], "nv_icon_244.webp": ["item.nam_viet_hk_cp_bang_phap_cg8_a", "item.nam_viet_km0_cuu_u_tam_tai_doc_da_hanh_luc", "item.nam_viet_km0_dai_dao_thanh_long_trao_vo_tuong_kinh", "item.nam_viet_km0_so_nhap_han_nguc_bang_kinh", "item.nam_viet_km1_fill_1x3_am", "item.nam_viet_km1_fill_l_5_kim", "item.nam_viet_km1_fill_t_5_kim", "item.nam_viet_km1_lanh_nguyet_khuc_xich_han_phach_quyet", "item.nam_viet_km1_ngung_suong_ban_xa_suong_tuyet_dien", "item.nam_viet_km2_cam_lo_tam_hoa_tu_dinh_tam_phap", "item.nam_viet_km2_fill_j_4_kim", "item.nam_viet_km2_huyet_nguyet_thien_tru_cuu_u_phap", "item.nam_viet_km2_truc_co_phieu_dieu_ngu_phong_kinh", "item.nam_viet_km3_dn_thuy_1x1_0", "item.nam_viet_km3_fill_l_5_thuy", "item.nam_viet_km3_mau_y_5_cp", "item.nam_viet_km3_thuy_trieu_p3", "item.nam_viet_km4_fill_j_4_bang", "item.nam_viet_km4_mau_2x2_cp", "item.nam_viet_km5_bang_ngoc_p3", "item.nam_viet_km5_fill_l_5_thuy", "item.nam_viet_km5_fill_q_5_am", "item.nam_viet_km5_song_bang_am_14", "item.nam_viet_km5_vo_cuc_p1", "item.nam_viet_km6_dan_mach_am_2x1_164", "item.nam_viet_km6_moc_thuy_hoa_1x3_92", "item.nam_viet_km7_bach_long_hai_trieu_p3", "item.nam_viet_km7_ho_phach_am_hon_p1", "item.nam_viet_km7_vosac_3x1", "item.nam_viet_km8_cuu_u_van_doc_p1", "item.nam_viet_km8_kim_moc_hoa_l_3_98", "item.nam_viet_km_f1_30", "item.nam_viet_km_f2_21", "item.nam_viet_km_f3_31", "item.nam_viet_km_f4_20", "item.nam_viet_km_f4_26", "item.nam_viet_km_f5_61", "item.nam_viet_km_r2b_60", "item.nam_viet_km_r2d_20", "item.nam_viet_km_r2d_46", "item.nam_viet_km_r2d_65", "item.nam_viet_km_r3_125", "item.nam_viet_km_r3_202", "item.nam_viet_km_r3_223", "item.nam_viet_km_r3_265"], "nv_icon_245.webp": ["item.nam_viet_km2_truc_co_huyen_dieu_hon_nguyen_quyet", "item.nam_viet_km8_bach_long_hai_trieu_p3", "item.nam_viet_km_r2c_32"], "nv_icon_246.webp": ["item.nam_viet_km2_truc_co_tich_tinh_vo_tuong_kinh", "item.nam_viet_km8_dan_mach_am_2x1_164", "item.nam_viet_km_r2c_34"], "nv_icon_247.webp": ["item.nam_viet_hk_pk_thi_cg5_a", "item.nam_viet_km0_ban_nguyen_huyen_vu_giac_vo_tuong_boi", "item.nam_viet_km4_song_moc_thuy_3", "item.nam_viet_km_r2d_66", "item.nam_viet_km_r3_092", "item.nam_viet_mr_hop_hoan_song_tinh_ngoc_boi"], "nv_icon_248.webp": ["item.nam_viet_hk_pk_thi_cg5_b", "item.nam_viet_km0_hon_nguyen_khuc_xich_linh_quy_boi", "item.nam_viet_km4_tam_moc_thuy_hoa_1", "item.nam_viet_km_r2d_77", "item.nam_viet_km_r3_096"], "nv_icon_249.webp": ["item.nam_viet_hk_pk_tho_phap_cg5_b", "item.nam_viet_km0_so_nhap_ban_nguyen_linh_quy_boi", "item.nam_viet_km4_tam_moc_thuy_hoa_9", "item.nam_viet_km_r2d_91", "item.nam_viet_km_r3_098"], "nv_icon_250.webp": ["item.nam_viet_hk_pk_dan_cg8_b", "item.nam_viet_hk_pk_phu_cg8_b", "item.nam_viet_km4_bang_ngoc_p4", "item.nam_viet_km4_fill_j_4_hoa", "item.nam_viet_km5_mau_l_5_pk", "item.nam_viet_km7_kim_moc_hoa_i_5_131", "item.nam_viet_km_r2b_19", "item.nam_viet_km_r3_200"], "nv_icon_251.webp": ["item.nam_viet_dd_pk_dong_son_thi_linh", "item.nam_viet_km3_tam_thuy_bang_am_11", "item.nam_viet_km_r2a_04", "item.nam_viet_km_r3_268"], "nv_icon_252.webp": ["item.nam_viet_km3_am_uyen_p3", "item.nam_viet_km8_dan_mach_am_t_4_146", "item.nam_viet_km_r2c_40"], "nv_icon_253.webp": [], "nv_icon_254.webp": [], "nv_icon_255.webp": ["item.nam_viet_hk_pk_phong_phap_cg7_b", "item.nam_viet_hk_pk_tran_cg7_a", "item.nam_viet_km1_fill_1x1_phong", "item.nam_viet_km4_thiet_hoang_bo_p2", "item.nam_viet_km_r3_100", "item.nam_viet_km_u_minh_huyet_ngoc_tram"], "nv_icon_256.webp": [], "nv_icon_257.webp": [], "nv_icon_258.webp": ["item.nam_viet_nl_bac_hai_van_nien_han_thiet", "item.nam_viet_tq_hang_long_kinh_hai", "item.nam_viet_tq_thap_bo_nhat_sat"], "nv_icon_259.webp": ["item.nam_viet_hk_pk_doc_cg8_b", "item.nam_viet_hk_pk_khi_cg8_b", "item.nam_viet_hk_pk_quy_cg8_b", "item.nam_viet_km4_fill_i_4_vo_sac", "item.nam_viet_km4_mau_1x1_pk", "item.nam_viet_km5_mau_q_5_pk", "item.nam_viet_km7_moc_hoa_loi_p_5_115", "item.nam_viet_km_r2c_19", "item.nam_viet_km_r3_205"], "nv_icon_260.webp": ["item.nam_viet_hk_pk_kim_phap_cg6_b", "item.nam_viet_hk_pk_tran_cg6_b", "item.nam_viet_km3_fill_z_4_kim", "item.nam_viet_km5_fill_i_5_moc", "item.nam_viet_km8_tu_tuong_bien_di_p5", "item.nam_viet_km_r2d_25", "item.nam_viet_km_r3_138", "item.nam_viet_km_r3_224", "item.nam_viet_km_r3_307"], "nv_icon_261.webp": ["item.nam_viet_dd_pk_dao_truong_son_linh_moc_truong", "item.nam_viet_km1_luyen_khi_dai_dao_thai_cuc_ban", "item.nam_viet_km4_am_uyen_p2", "item.nam_viet_km8_dan_mach_am_3x1_155", "item.nam_viet_tb_bich_ngoc_tieu_dao"], "nv_icon_262.webp": ["item.nam_viet_dd_pk_dao_vo_sac_dao_tam_ngoc", "item.nam_viet_km1_nguyen_khi_tu_tuong_phuong_dao_phu", "item.nam_viet_km4_fill_plus_5_am", "item.nam_viet_km8_hoa_tho_bang_plus_5_123", "item.nam_viet_tb_uong_duong_doan_lang"], "nv_icon_263.webp": ["item.nam_viet_mr_tru_vat_ho_lo_dong_son"], "nv_icon_264.webp": ["item.nam_viet_dd_pk_hu_hoa_dinh_thien_lu", "item.nam_viet_hk_pk_ma_huyet_cg8_a", "item.nam_viet_km0_quang_minh_song_mach_ngang_dan_lo", "item.nam_viet_km1_bich_diep_tam_tai_ngang_dang_tien", "item.nam_viet_km1_u_minh_thao_tam_hoa_tu_dinh_luc_ngoc_boi", "item.nam_viet_km2_luu_thuy_don_huyet_ti_thuy_chau", "item.nam_viet_km4_fill_t_4_moc", "item.nam_viet_km5_fill_1x2_thuy", "item.nam_viet_km5_tam_moc_thuy_hoa_1", "item.nam_viet_km7_nam_viet_tran_quoc_p4", "item.nam_viet_km_r2a_31", "item.nam_viet_km_r2d_04", "item.nam_viet_km_r3_015", "item.nam_viet_lac_hong_linh_lo"], "nv_icon_265.webp": ["item.nam_viet_tv_hon_nguyen_tien_gioi"], "nv_icon_266.webp": ["item.nam_viet_tv_hu_khong_tu_linh_dai"], "nv_icon_267.webp": ["item.nam_viet_tv_son_thuy_ngoc_gioi"], "nv_icon_268.webp": ["item.nam_viet_thien_co_bi_hap", "item.nam_viet_tv_tai_than_tien_dinh"], "nv_icon_269.webp": ["item.nam_viet_tv_van_thuong_kim_gioi"], "nv_icon_270.webp": [], "nv_icon_271.webp": [], "nv_icon_272.webp": ["item.nam_viet_hk_pk_tran_cg8_a", "item.nam_viet_km1_fill_l_4_am", "item.nam_viet_km5_dn_bang_2x1_1", "item.nam_viet_km_r3_102", "item.nam_viet_mr_bang_tuyet_son_ngoc_tram"], "nv_icon_273.webp": ["item.nam_viet_km3_tam_thuy_bang_am_3", "item.nam_viet_km_r2a_09", "item.nam_viet_km_r3_272"], "nv_icon_274.webp": ["item.nam_viet_km0_hoa_lan_huyen_vu_giac_chu_tuoc_linh", "item.nam_viet_km1_fill_s_4_am", "item.nam_viet_km5_fill_s_4_am", "item.nam_viet_km_r3_104", "item.nam_viet_nh_anh_ma_vo_hinh_nhan"], "nv_icon_275.webp": ["item.nam_viet_km4_fill_q_5_kim", "item.nam_viet_km_r2a_17", "item.nam_viet_km_r3_275"], "nv_icon_276.webp": ["item.nam_viet_km3_dn_am_1x1_0", "item.nam_viet_km8_lac_viet_hoang_co_p4", "item.nam_viet_km_r2c_45"], "nv_icon_277.webp": ["item.nam_viet_hk_pk_phong_phap_cg5_a", "item.nam_viet_km1_kinh_hong_bach_ho_trao_thanh_phong_phien", "item.nam_viet_km3_fill_3x1_phong", "item.nam_viet_km4_phong_van_p2"], "nv_icon_278.webp": ["item.nam_viet_db_hong_mong_au_lac_kinh", "item.nam_viet_dd_cp_dao_lac_hong_tam_gioi_kinh", "item.nam_viet_dd_cp_hu_linh_nam_vo_tuong_cong", "item.nam_viet_dd_cp_tinh_tam_phat_an", "item.nam_viet_hk_cp_hop_hoan_cg7_a", "item.nam_viet_km0_dong_hai_song_mach_ngang_hai_dien", "item.nam_viet_km0_kim_thach_linh_dinh_ban_thach_cong", "item.nam_viet_km0_so_nhap_hong_ha_thuy_kinh", "item.nam_viet_km1_fill_1x3_bang", "item.nam_viet_km1_fill_p_5_bang", "item.nam_viet_km1_fill_t_5_thuy", "item.nam_viet_km1_luyen_khi_bach_hac_phong_quyet", "item.nam_viet_km1_tich_diet_song_mach_doc_am_anh_dien", "item.nam_viet_km2_cuu_u_ban_xa_da_hanh_luc", "item.nam_viet_km2_fill_j_4_thuy", "item.nam_viet_km2_lac_viet_long_quan_hai_dien", "item.nam_viet_km2_truc_co_suong_hoa_han_tam_quyet", "item.nam_viet_km3_dn_vo_sac_l_3_1", "item.nam_viet_km3_fill_p_5_bang", "item.nam_viet_km3_phong_van_p3", "item.nam_viet_km4_bang_ngoc_p1", "item.nam_viet_km4_fill_l_5_moc", "item.nam_viet_km4_mau_plus_5_cp", "item.nam_viet_km5_dn_bang_1x1_0", "item.nam_viet_km5_fill_s_4_vo_sac", "item.nam_viet_km5_fill_u_5_thuy", "item.nam_viet_km5_song_kim_loi_2", "item.nam_viet_km6_am_l_5_128", "item.nam_viet_km6_dan_mach_bang_1x1_162", "item.nam_viet_km6_phong_1x1_84", "item.nam_viet_km7_bang_phong_2x1_90", "item.nam_viet_km7_huyen_minh_han_ngoc_p3", "item.nam_viet_km8_am_l_5_128", "item.nam_viet_km8_dan_mach_bang_1x1_162", "item.nam_viet_km8_ngu_hanh_dao_tong_p1", "item.nam_viet_km_f1_36", "item.nam_viet_km_f2_26", "item.nam_viet_km_f3_32", "item.nam_viet_km_f4_21", "item.nam_viet_km_f4_28", "item.nam_viet_km_f5_64", "item.nam_viet_km_r2b_62", "item.nam_viet_km_r2d_22", "item.nam_viet_km_r2d_48", "item.nam_viet_km_r2d_67", "item.nam_viet_km_r3_131", "item.nam_viet_km_r3_204", "item.nam_viet_km_r3_225", "item.nam_viet_km_r3_274", "item.nam_viet_nh_nam_phong_tan_van_quyet", "item.nam_viet_pm_phat_hoang_ban_nhuoc_kinh", "item.nam_viet_pm_u_minh_van_quy_kinh"], "nv_icon_279.webp": ["item.nam_viet_km3_dn_kim_1x1_0", "item.nam_viet_km8_nam_viet_tran_quoc_p1", "item.nam_viet_km_r2d_12"], "nv_icon_280.webp": ["item.nam_viet_km0_so_nhap_am_ty_am_anh_sa", "item.nam_viet_km1_huyen_dieu_tam_tai_ngang_linh_quy_boi", "item.nam_viet_km5_fill_t_4_am", "item.nam_viet_km_r3_106", "item.nam_viet_nh_han_thuy_ngoc_tram"], "nv_icon_281.webp": ["item.nam_viet_km3_dn_phong_1x2_1", "item.nam_viet_km8_tho_loi_1x2_86", "item.nam_viet_km_r2d_18"], "nv_icon_282.webp": ["item.nam_viet_km3_fill_1x3_thuy", "item.nam_viet_km8_tu_tuong_bien_di_p1", "item.nam_viet_km_r2e_01"], "nv_icon_283.webp": ["item.nam_viet_hk_pk_phong_phap_cg6_a", "item.nam_viet_km2_cuu_am_tu_tuong_phuong_han_ngoc_luan", "item.nam_viet_km4_dn_bang_1x2_1", "item.nam_viet_km6_kim_hoa_loi_2x2_101", "item.nam_viet_km_r2b_31"], "nv_icon_284.webp": ["item.nam_viet_km0_loi_dinh_thanh_long_trao_kinh_loi_phap", "item.nam_viet_km0_nam_minh_bach_ho_trao_viem_kinh", "item.nam_viet_km1_luyen_khi_loi_dinh_loi_quyet", "item.nam_viet_km2_fill_t_5_loi", "item.nam_viet_km3_fill_z_4_loi", "item.nam_viet_km4_fill_plus_5_loi", "item.nam_viet_km5_fill_t_4_moc", "item.nam_viet_km5_loi_tieu_p1", "item.nam_viet_km6_loi_phong_t_5_130", "item.nam_viet_km7_loi_bang_phong_3x1_96", "item.nam_viet_km8_phu_dong_loi_giap_p3", "item.nam_viet_km_f3_51", "item.nam_viet_km_f4_22", "item.nam_viet_km_r2c_09", "item.nam_viet_km_r3_171", "item.nam_viet_km_r3_280"], "nv_icon_285.webp": ["item.nam_viet_km3_fill_2x2_phong", "item.nam_viet_km_f1_03", "item.nam_viet_km_r2e_02"], "nv_icon_286.webp": ["item.nam_viet_hk_pk_am_cg8_a", "item.nam_viet_hk_pk_nho_cg5_a", "item.nam_viet_km2_fill_2x1_vo_sac", "item.nam_viet_km3_tam_moc_tho_thuy_5", "item.nam_viet_km4_tam_thuy_bang_am_3", "item.nam_viet_km_f2_22", "item.nam_viet_km_r2e_04", "item.nam_viet_km_r2e_19", "item.nam_viet_km_r3_064", "item.nam_viet_km_van_kiep_bat_quai_phu"], "nv_icon_287.webp": [], "nv_icon_288.webp": [], "nv_icon_289.webp": [], "nv_icon_290.webp": [], "nv_icon_291.webp": ["item.nam_viet_hk_cp_doc_cg8_a", "item.nam_viet_hk_cp_nho_cg7_a", "item.nam_viet_km0_so_nhap_huyet_nguyet_u_minh_kinh", "item.nam_viet_km1_fill_1x2_moc", "item.nam_viet_km2_fill_t_5_moc", "item.nam_viet_km2_u_minh_thao_huyen_vu_giac_tam_quyet", "item.nam_viet_km3_moc_linh_p3", "item.nam_viet_km4_mau_f_5_cp", "item.nam_viet_km5_fill_t_4_phong", "item.nam_viet_km5_mau_f_5_cp", "item.nam_viet_km6_cuu_u_van_doc_p3", "item.nam_viet_km7_chu_tuoc_dan_hoa_p3", "item.nam_viet_km8_dan_mach_moc_1x3_166", "item.nam_viet_km_f1_16", "item.nam_viet_km_f1_39", "item.nam_viet_km_f2_47", "item.nam_viet_km_f4_24", "item.nam_viet_km_f5_22", "item.nam_viet_km_r2a_01", "item.nam_viet_km_r2a_24", "item.nam_viet_km_r2b_66", "item.nam_viet_km_r2d_92", "item.nam_viet_km_r3_003", "item.nam_viet_km_r3_016", "item.nam_viet_km_r3_027", "item.nam_viet_km_r3_047", "item.nam_viet_km_r3_061", "item.nam_viet_km_r3_235", "item.nam_viet_km_r3_282", "item.nam_viet_km_r3_288"], "nv_icon_292.webp": ["item.nam_viet_bao_do_manh_1", "item.nam_viet_km3_kim_kiem_p1", "item.nam_viet_km_f1_12", "item.nam_viet_km_r2e_06"], "nv_icon_293.webp": ["item.nam_viet_km3_loi_tieu_p3", "item.nam_viet_km_f1_14", "item.nam_viet_km_r2e_17", "item.nam_viet_lac_hong_tang_bao_do"], "nv_icon_294.webp": ["item.nam_viet_km0_bich_ba_song_mach_doc_thuy_tinh_dang", "item.nam_viet_km1_luyen_khi_bich_ba_bich_thuy_phien", "item.nam_viet_km3_fill_f_5_phong", "item.nam_viet_km8_bach_long_hai_trieu_p4"], "nv_icon_295.webp": ["item.nam_viet_km0_so_nhap_bang_tam_bang_tam_kinh", "item.nam_viet_km1_luyen_khi_thai_duong_liet_hoa_phien", "item.nam_viet_km3_fill_i_5_hoa", "item.nam_viet_km8_tu_tuong_bien_di_p4"], "nv_icon_296.webp": ["item.nam_viet_km0_so_nhap_bich_ba_bich_thuy_phien", "item.nam_viet_km1_luyen_khi_tuyet_linh_tuyet_hoa_phien", "item.nam_viet_km3_song_hoa_loi_9", "item.nam_viet_km_hai_van_cuong_phong_phien"], "nv_icon_297.webp": ["item.nam_viet_km3_mau_1x2_cp", "item.nam_viet_km_f1_15", "item.nam_viet_km_r2e_21", "item.nam_viet_son_ha_bao_do_so"], "nv_icon_298.webp": ["item.nam_viet_dd_dung_cu_thien_cong_bao_chuy", "item.nam_viet_hk_pk_loi_phap_cg6_a", "item.nam_viet_km0_thach_bich_tam_tai_ngang_thach_chuy", "item.nam_viet_km2_fill_l_4_vo_sac", "item.nam_viet_km3_song_moc_am_5", "item.nam_viet_km4_loi_tieu_p4", "item.nam_viet_km7_lac_viet_hoang_co_p2", "item.nam_viet_km_r2b_12", "item.nam_viet_km_thien_loi_tu_kim_chu", "item.nam_viet_u_minh_thien_xa_truong"], "nv_icon_299.webp": ["item.nam_viet_km3_mau_3x1_cp", "item.nam_viet_km_f1_20", "item.nam_viet_km_r2e_25", "item.nam_viet_son_ha_bao_do_trung"], "nv_icon_300.webp": ["item.nam_viet_dd_pk_hu_van_co_moc_trung_sap", "item.nam_viet_km1_fill_l_5_moc", "item.nam_viet_km2_truc_co_ban_nguyen_linh_quy_boi", "item.nam_viet_km3_mau_1x3_pk", "item.nam_viet_km5_fill_q_5_moc", "item.nam_viet_km6_bang_am_1x2_87", "item.nam_viet_km6_tu_tuong_bien_di_p4", "item.nam_viet_km6_vosac_s_4", "item.nam_viet_km_co_loa_huyen_tran_ky", "item.nam_viet_tb_huyen_moc_co_tranh"], "nv_icon_301.webp": ["item.nam_viet_km3_mau_l_5_cp", "item.nam_viet_km_f1_26", "item.nam_viet_km_r2e_30"], "nv_icon_302.webp": ["item.nam_viet_km3_mau_t_5_cp", "item.nam_viet_km_f1_27", "item.nam_viet_km_r2e_42", "item.nam_viet_son_ha_bao_do_cao"], "nv_icon_303.webp": ["item.nam_viet_km3_mau_v_5_cp", "item.nam_viet_km_f1_43", "item.nam_viet_km_r2e_45", "item.nam_viet_son_ha_bao_do_hoan_chinh"], "nv_icon_304.webp": ["item.nam_viet_lb_hoang_sa_thuy_su_lenh"], "nv_icon_305.webp": ["item.nam_viet_hk_pk_ma_cg8_a", "item.nam_viet_km0_thai_son_huyen_vu_giac_ngoc_khue", "item.nam_viet_km2_loi_dinh_truong_long_loi_cong_chuy", "item.nam_viet_km3_song_moc_hoa_19", "item.nam_viet_km4_tam_tai_bo_p2", "item.nam_viet_km7_thanh_de_truong_sinh_p2", "item.nam_viet_km_r2b_63", "item.nam_viet_km_truong_an_linh_dan_dinh"], "nv_icon_306.webp": [], "nv_icon_307.webp": ["item.nam_viet_hk_cp_hop_hoan_cg8_a", "item.nam_viet_km0_han_vu_song_mach_ngang_tam_phap", "item.nam_viet_km0_so_nhap_phieu_dieu_ngu_phong_kinh", "item.nam_viet_km0_tat_phong_tam_tai_doc_kinh_hong_dien", "item.nam_viet_km1_fill_3x1_am", "item.nam_viet_km1_fill_p_5_thuy", "item.nam_viet_km1_fill_v_5_bang", "item.nam_viet_km1_luyen_khi_cuu_long_trieu_tich_quyet", "item.nam_viet_km1_tuyet_linh_linh_dinh_han_phach_quyet", "item.nam_viet_km2_fill_1x2_bang", "item.nam_viet_km2_fill_l_3_moc", "item.nam_viet_km2_ngoc_tuyet_khuc_xich_thai_am_phap", "item.nam_viet_km2_tuyet_linh_song_mach_doc_bang_kinh", "item.nam_viet_km3_fill_1x3_bang", "item.nam_viet_km3_fill_t_5_bang", "item.nam_viet_km3_song_bang_am_14", "item.nam_viet_km4_bang_ngoc_p3", "item.nam_viet_km4_fill_p_5_vo_sac", "item.nam_viet_km4_song_bang_am_14", "item.nam_viet_km5_fill_1x3_bang", "item.nam_viet_km5_fill_t_5_am", "item.nam_viet_km5_fill_v_5_am", "item.nam_viet_km5_song_moc_thuy_18", "item.nam_viet_km6_am_u_5_122", "item.nam_viet_km6_dan_mach_thuy_t_4_158", "item.nam_viet_km6_phong_am_v_5_126", "item.nam_viet_km7_bang_phong_am_l_4_106", "item.nam_viet_km7_nam_viet_tran_quoc_p5", "item.nam_viet_km8_am_u_5_122", "item.nam_viet_km8_dan_mach_bang_2x2_144", "item.nam_viet_km8_phong_am_v_5_126", "item.nam_viet_km_f1_46", "item.nam_viet_km_f2_38", "item.nam_viet_km_f3_33", "item.nam_viet_km_f4_30", "item.nam_viet_km_f5_28", "item.nam_viet_km_f5_71", "item.nam_viet_km_r2d_01", "item.nam_viet_km_r2d_24", "item.nam_viet_km_r2d_52", "item.nam_viet_km_r2d_69", "item.nam_viet_km_r3_137", "item.nam_viet_km_r3_208", "item.nam_viet_km_r3_229", "item.nam_viet_km_r3_290"], "nv_icon_308.webp": [], "nv_icon_309.webp": ["item.nam_viet_co_loa_bat_quai_tran_quyet", "item.nam_viet_cuu_long_thuy_trieu_quyet", "item.nam_viet_km0_so_nhap_loi_dinh_loi_quyet", "item.nam_viet_km1_am_anh_ky_lan_giac_mat_dien", "item.nam_viet_km1_luyen_khi_pha_ac_than_tieu_kinh", "item.nam_viet_km2_fill_v_5_loi", "item.nam_viet_km3_loi_tieu_p1", "item.nam_viet_km4_fill_y_5_loi", "item.nam_viet_km5_fill_z_4_loi", "item.nam_viet_km5_loi_tieu_p3", "item.nam_viet_km6_phu_dong_loi_giap_p1", "item.nam_viet_km7_phu_dong_loi_giap_p3", "item.nam_viet_km8_tho_loi_bang_q_5_118", "item.nam_viet_km_f3_52", "item.nam_viet_km_f4_32", "item.nam_viet_km_r2c_11", "item.nam_viet_km_r3_173", "item.nam_viet_km_r3_292", "item.nam_viet_lac_viet_kim_than_kinh", "item.nam_viet_mr_quy_da_xoa_trieu_hon", "item.nam_viet_mt_hang_long_kinh_hai", "item.nam_viet_mt_huyet_nguyet_tram_long", "item.nam_viet_pm_truc_lam_kim_cuong_chuong", "item.nam_viet_thien_loi_dong_dinh_kinh"], "nv_icon_310.webp": ["item.nam_viet_km1_cuu_u_tam_hoa_tu_dinh_am_anh_dien", "item.nam_viet_km5_fill_z_4_vo_sac", "item.nam_viet_km_f4_35", "item.nam_viet_km_r3_296"], "nv_icon_311.webp": [], "nv_icon_312.webp": ["item.nam_viet_hk_pk_hop_hoan_cg6_b", "item.nam_viet_km2_fill_t_5_thuy", "item.nam_viet_km3_fill_f_5_loi", "item.nam_viet_km4_dn_tho_1x3_1", "item.nam_viet_km6_tho_loi_bang_1x3_93", "item.nam_viet_km8_hoa_1x1_81", "item.nam_viet_km_f3_08", "item.nam_viet_km_r2d_95", "item.nam_viet_km_r3_166"], "nv_icon_313.webp": ["item.nam_viet_km3_mau_z_4_cp", "item.nam_viet_km_f1_56", "item.nam_viet_km_r2e_53", "item.nam_viet_tan_phien_tay_nguyen"], "nv_icon_314.webp": ["item.nam_viet_nl_cuu_thien_huyen_loi_ngoc", "item.nam_viet_tq_hanh_khat_tieu_dao", "item.nam_viet_tq_thap_dien_mai_phuc"], "nv_icon_315.webp": ["item.nam_viet_bao_do_manh_2", "item.nam_viet_km3_moc_linh_p1", "item.nam_viet_km_f2_01", "item.nam_viet_km_r3_072"], "nv_icon_316.webp": ["item.nam_viet_hk_pk_loi_phap_cg7_a", "item.nam_viet_km0_lac_dong_khuc_xich_linh_an", "item.nam_viet_km4_fill_1x2_vo_sac", "item.nam_viet_km5_fill_p_5_phong", "item.nam_viet_km_f2_25", "item.nam_viet_km_r2d_31", "item.nam_viet_km_r3_145", "item.nam_viet_km_r3_226", "item.nam_viet_km_r3_309"], "nv_icon_317.webp": ["item.nam_viet_tam_thanh_ho_tam_dan"], "nv_icon_318.webp": ["item.nam_viet_km1_fill_2x1_kim", "item.nam_viet_km1_huyen_loi_du_long_tu_dien_thoa", "item.nam_viet_km5_fill_t_4_tho", "item.nam_viet_km_r3_108", "item.nam_viet_ong_tre_doc_tram"], "nv_icon_319.webp": ["item.nam_viet_hk_pk_am_phap_cg5_b", "item.nam_viet_hk_pk_phu_cg5_a", "item.nam_viet_km2_fill_f_5_bang", "item.nam_viet_km3_tam_tai_bo_p2", "item.nam_viet_km5_mau_2x2_pk", "item.nam_viet_km_r2a_20", "item.nam_viet_km_r2e_31", "item.nam_viet_km_r2e_48", "item.nam_viet_km_r3_070", "item.nam_viet_ngu_ho_thu_hoan"], "nv_icon_320.webp": ["item.nam_viet_km4_mau_j_4_pk", "item.nam_viet_km_r2a_37", "item.nam_viet_km_r3_277"], "nv_icon_321.webp": ["item.nam_viet_km2_kim_thach_tam_tai_doc_tho_linh_chau", "item.nam_viet_km6_dan_mach_am_3x1_155"], "nv_icon_322.webp": ["item.nam_viet_hk_pk_am_sat_cg5_b", "item.nam_viet_hk_pk_phu_cg6_a", "item.nam_viet_km2_fill_i_5_bang", "item.nam_viet_km4_fill_1x3_thuy", "item.nam_viet_km5_tam_tai_bo_p2", "item.nam_viet_km_r2a_44", "item.nam_viet_km_r2e_35", "item.nam_viet_km_r2e_63", "item.nam_viet_nh_bach_thao_linh_ho"], "nv_icon_323.webp": [], "nv_icon_324.webp": ["item.nam_viet_db_co_loa_than_no_an", "item.nam_viet_dd_pk_moc_nhu_chi_tieu", "item.nam_viet_hk_pk_am_cg5_b", "item.nam_viet_hk_pk_doc_cg7_a", "item.nam_viet_hk_pk_kim_phap_cg7_a", "item.nam_viet_hk_pk_kim_phap_cg8_b", "item.nam_viet_hk_pk_the_cg8_b", "item.nam_viet_km0_luc_truc_song_mach_ngang_thanh_tieu", "item.nam_viet_km0_so_nhap_thao_duoc_thanh_tieu", "item.nam_viet_km1_cuong_phong_linh_dinh_tat_phong_ngoa", "item.nam_viet_km1_fill_i_4_bang", "item.nam_viet_km1_fill_p_5_phong", "item.nam_viet_km1_lac_nhan_linh_dinh_vo_anh_cham", "item.nam_viet_km1_luyen_khi_dia_hoa_chu_tuoc_linh", "item.nam_viet_km1_luyen_khi_than_tieu_loi_am_an", "item.nam_viet_km1_tat_phong_thien_tru_lac_nhan_tieu", "item.nam_viet_km2_bach_thao_huyen_vu_giac_thanh_tieu", "item.nam_viet_km2_huyet_nguyet_song_mach_doc_vo_thanh_tieu", "item.nam_viet_km2_truc_co_lac_nhan_lac_nhan_tieu", "item.nam_viet_km2_tu_dien_phuong_duc_loi_am_an", "item.nam_viet_km3_fill_p_5_phong", "item.nam_viet_km3_loi_tieu_p2", "item.nam_viet_km3_song_loi_phong_13", "item.nam_viet_km4_mau_i_5_pk", "item.nam_viet_km4_song_hoa_phong_11", "item.nam_viet_km5_am_uyen_p2", "item.nam_viet_km5_fill_l_4_bang", "item.nam_viet_km5_loi_tieu_p4", "item.nam_viet_km6_cuu_tieu_than_loi_p2", "item.nam_viet_km6_thuy_tho_loi_l_4_105", "item.nam_viet_km7_dan_mach_kim_l_3_165", "item.nam_viet_km8_am_3x1_97", "item.nam_viet_km8_kim_thuy_hoa_f_5_133", "item.nam_viet_km_f2_13", "item.nam_viet_km_r2a_28", "item.nam_viet_km_r2c_21", "item.nam_viet_km_r2e_23", "item.nam_viet_km_r2e_40", "item.nam_viet_km_r2e_56", "item.nam_viet_nh_hac_ngoc_am_cham", "item.nam_viet_pm_xa_loi_kim_lien_dai"], "nv_icon_325.webp": ["item.nam_viet_km0_bach_hac_khuc_xich_bach_hac_vu", "item.nam_viet_km2_fill_i_4_vo_sac", "item.nam_viet_km4_fill_j_4_phong", "item.nam_viet_km6_kim_hoa_tho_j_4_107", "item.nam_viet_km_r2c_50"], "nv_icon_326.webp": ["item.nam_viet_dd_cp_huyet_sat_doan_quyet", "item.nam_viet_dd_cp_tien_bach_viet_than_moc_kinh", "item.nam_viet_dd_cp_tien_tan_vien_son_than_kinh", "item.nam_viet_dm_mt_truong_son_loi_dao", "item.nam_viet_dong_son_dong_co_quyet", "item.nam_viet_hk_cp_khi_cg5_a", "item.nam_viet_hk_cp_ma_huyet_cg8_a", "item.nam_viet_hk_cp_quy_cg8_a", "item.nam_viet_hk_cp_tran_cg8_a", "item.nam_viet_km0_thien_phong_song_mach_ngang_phong_quyet", "item.nam_viet_km1_fill_1x1_am", "item.nam_viet_km1_fill_1x1_tho", "item.nam_viet_km1_luyen_khi_huyet_nguyet_u_minh_kinh", "item.nam_viet_km1_tan_vien_truong_long_tam_quyet", "item.nam_viet_km2_fill_s_4_am", "item.nam_viet_km2_kim_thach_du_long_tho_kinh", "item.nam_viet_km3_fill_j_4_phong", "item.nam_viet_km3_fill_z_4_vo_sac", "item.nam_viet_km3_tho_nhac_p1", "item.nam_viet_km4_fill_j_4_kim", "item.nam_viet_km4_mau_q_5_cp", "item.nam_viet_km5_dn_kim_1x1_0", "item.nam_viet_km5_fill_l_5_tho", "item.nam_viet_km5_mau_p_5_cp", "item.nam_viet_km5_tam_kim_phong_loi_2", "item.nam_viet_km6_kim_moc_hoa_l_3_98", "item.nam_viet_km7_dan_mach_am_2x1_164", "item.nam_viet_km7_hon_nguyen_vo_sac_p3", "item.nam_viet_km7_tho_loi_s_4_112", "item.nam_viet_km8_cuu_u_van_doc_p3", "item.nam_viet_km8_ngu_hanh_dao_tong_p5", "item.nam_viet_km8_vosac_l_4", "item.nam_viet_km_f1_08", "item.nam_viet_km_f2_02", "item.nam_viet_km_f3_11", "item.nam_viet_km_f3_46", "item.nam_viet_km_f4_36", "item.nam_viet_km_f4_44", "item.nam_viet_km_f5_38", "item.nam_viet_km_f5_62", "item.nam_viet_km_r2b_05", "item.nam_viet_km_r2b_56", "item.nam_viet_km_r2e_09", "item.nam_viet_km_r2e_54", "item.nam_viet_km_r3_115", "item.nam_viet_km_r3_242", "item.nam_viet_km_r3_299", "item.nam_viet_u_minh_doc_chuong_quyet"], "nv_icon_327.webp": ["item.nam_viet_hk_cp_khi_cg6_a", "item.nam_viet_hk_cp_ngu_thu_cg5_a", "item.nam_viet_hk_cp_the_cg6_a", "item.nam_viet_km0_cuong_phong_don_huyet_ngu_phong_kinh", "item.nam_viet_km0_tich_tinh_song_mach_doc_thai_so_quyet", "item.nam_viet_km1_fill_1x2_vo_sac", "item.nam_viet_km1_fill_1x3_tho", "item.nam_viet_km1_luyen_khi_son_nhac_tho_kinh", "item.nam_viet_km1_thuong_hai_tam_tai_doc_thuy_dao", "item.nam_viet_km2_fill_t_4_am", "item.nam_viet_km2_son_nhac_truong_long_tam_quyet", "item.nam_viet_km3_fill_l_4_vo_sac", "item.nam_viet_km3_kim_kiem_p3", "item.nam_viet_km3_tho_nhac_p3", "item.nam_viet_km4_fill_l_3_vo_sac", "item.nam_viet_km4_song_tho_am_12", "item.nam_viet_km5_dn_phong_l_3_1", "item.nam_viet_km5_fill_y_5_tho", "item.nam_viet_km5_mau_t_5_cp", "item.nam_viet_km5_tam_kim_tho_hoa_8", "item.nam_viet_km6_lac_viet_hoang_co_p1", "item.nam_viet_km7_dan_mach_am_t_4_146", "item.nam_viet_km7_kim_moc_hoa_l_3_98", "item.nam_viet_km7_tho_phong_am_z_4_114", "item.nam_viet_km8_dan_mach_tho_1x3_142", "item.nam_viet_km8_phong_1x1_84", "item.nam_viet_km8_vosac_l_5", "item.nam_viet_km_f1_13", "item.nam_viet_km_f2_03", "item.nam_viet_km_f3_12", "item.nam_viet_km_f4_06", "item.nam_viet_km_f5_01", "item.nam_viet_km_f5_10", "item.nam_viet_km_f5_40", "item.nam_viet_km_f5_68", "item.nam_viet_km_r2b_07", "item.nam_viet_km_r2b_64", "item.nam_viet_km_r2e_10", "item.nam_viet_km_r2e_58", "item.nam_viet_km_r3_139", "item.nam_viet_km_r3_248", "item.nam_viet_km_r3_304"], "nv_icon_328.webp": ["item.nam_viet_km0_so_nhap_pha_ac_than_tieu_kinh", "item.nam_viet_km1_fill_2x1_vo_sac", "item.nam_viet_km2_chan_thien_ngu_hanh_nghich_ky_chan_loi_luc", "item.nam_viet_km2_fill_y_5_loi", "item.nam_viet_km3_mau_l_3_cp", "item.nam_viet_km4_mau_l_3_cp", "item.nam_viet_km5_mau_l_3_cp", "item.nam_viet_km5_thiet_hoang_bo_p5", "item.nam_viet_km6_phu_dong_loi_giap_p3", "item.nam_viet_km7_tu_tuong_bien_di_p1", "item.nam_viet_km8_tu_tuong_bien_di_p3", "item.nam_viet_km_f4_42", "item.nam_viet_km_f5_03", "item.nam_viet_km_r2c_15", "item.nam_viet_km_r3_179", "item.nam_viet_km_r3_310"], "nv_icon_329.webp": ["item.nam_viet_km0_thien_loi_don_huyet_dao_phap", "item.nam_viet_km1_fill_2x2_phong", "item.nam_viet_km2_fill_1x1_loi", "item.nam_viet_km2_truc_co_loi_dinh_loi_quyet", "item.nam_viet_km3_mau_u_5_cp", "item.nam_viet_km5_fill_2x1_loi", "item.nam_viet_km5_mau_u_5_cp", "item.nam_viet_km5_vo_cuc_p5", "item.nam_viet_km6_tho_loi_bang_q_5_118", "item.nam_viet_km8_dan_mach_thuy_2x1_140", "item.nam_viet_km_f1_35", "item.nam_viet_km_f4_43", "item.nam_viet_km_f5_04", "item.nam_viet_km_r2c_16", "item.nam_viet_km_r3_181", "item.nam_viet_km_r3_312"], "nv_icon_330.webp": ["item.nam_viet_hk_pk_hoa_phap_cg8_b", "item.nam_viet_hk_pk_thi_cg8_b", "item.nam_viet_km4_fill_i_5_thuy", "item.nam_viet_km4_song_loi_phong_13", "item.nam_viet_km5_song_hoa_loi_9", "item.nam_viet_km7_tho_bang_phong_l_3_99", "item.nam_viet_km_r2d_13", "item.nam_viet_km_r3_207"], "nv_icon_331.webp": ["item.nam_viet_dc_ngoc_cuoc_linh_dien_6", "item.nam_viet_dd_pk_tien_hoa_phung_thien_lu", "item.nam_viet_hk_pk_moc_phap_cg8_a", "item.nam_viet_km0_quy_nhat_song_mach_ngang_chan_nguyen_dinh", "item.nam_viet_km1_doc_dang_ngu_mach_lien_chau_huong_lu", "item.nam_viet_km1_xich_viem_tam_tai_doc_hoa_ho_lo", "item.nam_viet_km2_sinh_co_tam_hoa_tu_dinh_luc_ngoc_boi", "item.nam_viet_km4_fill_z_4_moc", "item.nam_viet_km5_fill_1x3_moc", "item.nam_viet_km5_tam_moc_thuy_hoa_9", "item.nam_viet_km8_dan_mach_moc_l_4_157", "item.nam_viet_km_r2a_40", "item.nam_viet_km_r2d_21", "item.nam_viet_km_r3_017", "item.nam_viet_nh_dong_son_dia_mau_dinh"], "nv_icon_332.webp": ["item.nam_viet_hk_cp_khi_cg8_a", "item.nam_viet_hk_cp_ngu_thu_cg6_a", "item.nam_viet_hk_cp_thi_cg5_a", "item.nam_viet_km0_da_hanh_song_mach_ngang_an_tuc_quyet", "item.nam_viet_km0_van_lang_cuu_le_dia_mach_dien", "item.nam_viet_km1_fill_f_5_am", "item.nam_viet_km1_fill_u_5_tho", "item.nam_viet_km1_luyen_khi_tich_diet_an_tuc_quyet", "item.nam_viet_km1_tran_nhac_du_long_tho_kinh", "item.nam_viet_km2_fill_t_4_tho", "item.nam_viet_km2_tan_vien_tam_tai_doc_tran_nhac_quyet", "item.nam_viet_km3_fill_l_5_tho", "item.nam_viet_km3_mau_1x1_cp", "item.nam_viet_km3_vo_cuc_p3", "item.nam_viet_km4_fill_t_4_am", "item.nam_viet_km4_song_thuy_am_8", "item.nam_viet_km5_dn_tho_1x1_0", "item.nam_viet_km5_mau_i_5_cp", "item.nam_viet_km5_tho_nhac_p1", "item.nam_viet_km6_am_l_3_100", "item.nam_viet_km6_ngu_hanh_dao_tong_p1", "item.nam_viet_km7_dan_mach_hoa_2x2_168", "item.nam_viet_km7_kim_moc_thuy_u_5_120", "item.nam_viet_km7_vosac_i_5", "item.nam_viet_km8_dan_mach_tho_v_5_160", "item.nam_viet_km8_phong_am_plus_5_124", "item.nam_viet_km8_vosac_q_5", "item.nam_viet_km_f1_22", "item.nam_viet_km_f2_15", "item.nam_viet_km_f3_13", "item.nam_viet_km_f4_08", "item.nam_viet_km_f5_05", "item.nam_viet_km_f5_13", "item.nam_viet_km_f5_41", "item.nam_viet_km_f5_70", "item.nam_viet_km_r2b_08", "item.nam_viet_km_r2b_68", "item.nam_viet_km_r2e_14", "item.nam_viet_km_r3_078", "item.nam_viet_km_r3_142", "item.nam_viet_km_r3_255", "item.nam_viet_km_r3_314"], "nv_icon_333.webp": ["item.nam_viet_hk_pk_quy_cg8_a", "item.nam_viet_km2_fill_i_4_phong", "item.nam_viet_km4_mau_p_5_pk", "item.nam_viet_km6_dan_mach_phong_l_4_145", "item.nam_viet_km7_vosac_1x2", "item.nam_viet_km_r2b_10", "item.nam_viet_km_r2b_65"], "nv_icon_334.webp": ["item.nam_viet_hk_pk_loi_phap_cg7_b", "item.nam_viet_km0_van_lang_cuu_le_hoa_ngoc_an", "item.nam_viet_km4_fill_1x3_bang", "item.nam_viet_km5_mau_1x2_pk", "item.nam_viet_km_f3_07", "item.nam_viet_km_r2d_33", "item.nam_viet_km_r3_151", "item.nam_viet_km_r3_232", "item.nam_viet_km_r3_311"], "nv_icon_335.webp": ["item.nam_viet_km2_cuong_phong_ky_lan_giac_tat_phong_ngoa"], "nv_icon_336.webp": [], "nv_icon_337.webp": ["item.nam_viet_dd_cp_dao_truong_sinh_moc_dao_kinh", "item.nam_viet_hk_cp_hop_hoan_cg5_a", "item.nam_viet_hoan_vu_linh_tran_dao_kinh", "item.nam_viet_km0_bich_diep_thanh_long_trao_tam_quyet", "item.nam_viet_km1_fill_i_4_phong", "item.nam_viet_km1_fill_z_4_moc", "item.nam_viet_km2_luc_truc_tam_tai_ngang_linh_quyen", "item.nam_viet_km3_fill_2x1_moc", "item.nam_viet_km3_song_moc_hoa_4", "item.nam_viet_km4_mau_s_4_cp", "item.nam_viet_km5_mau_s_4_cp", "item.nam_viet_km6_am_t_4_110", "item.nam_viet_km6_dan_mach_moc_v_5_148", "item.nam_viet_km7_cuu_u_van_doc_p3", "item.nam_viet_km8_dan_mach_moc_v_5_148", "item.nam_viet_km_bach_viet_han_bang_dao_kinh", "item.nam_viet_km_f1_17", "item.nam_viet_km_f1_47", "item.nam_viet_km_f3_23", "item.nam_viet_km_f5_06", "item.nam_viet_km_f5_25", "item.nam_viet_km_r2a_05", "item.nam_viet_km_r2a_32", "item.nam_viet_km_r2d_72", "item.nam_viet_km_r2e_05", "item.nam_viet_km_r3_005", "item.nam_viet_km_r3_018", "item.nam_viet_km_r3_029", "item.nam_viet_km_r3_049", "item.nam_viet_km_r3_063", "item.nam_viet_km_r3_240", "item.nam_viet_km_r3_283", "item.nam_viet_km_r3_316", "item.nam_viet_km_thien_dia_ngu_linh_tam_quyet", "item.nam_viet_nh_da_hanh_am_quyet", "item.nam_viet_nh_truong_son_co_thu_kinh", "item.nam_viet_pm_diem_la_phan_quan_dao_kinh"], "nv_icon_338.webp": ["item.nam_viet_km1_fill_u_5_vo_sac", "item.nam_viet_km2_fill_2x1_hoa", "item.nam_viet_km5_fill_z_4_am", "item.nam_viet_km_r3_110", "item.nam_viet_pm_ho_ly_ngoc_tram"], "nv_icon_339.webp": ["item.nam_viet_hk_cp_moc_phap_cg5_a", "item.nam_viet_km0_co_thu_don_huyet_moc_dien", "item.nam_viet_km1_fill_i_5_am", "item.nam_viet_km1_luyen_khi_truong_xuan_truong_sinh_quyet", "item.nam_viet_km2_phieu_dieu_song_mach_ngang_ngu_phong_kinh", "item.nam_viet_km3_fill_i_4_moc", "item.nam_viet_km3_song_moc_thuy_18", "item.nam_viet_km4_moc_linh_p1", "item.nam_viet_km5_song_moc_hoa_4", "item.nam_viet_km6_cuu_u_van_doc_p1", "item.nam_viet_km6_dan_mach_phong_1x3_154", "item.nam_viet_km7_dan_mach_moc_1x3_166", "item.nam_viet_km8_moc_thuy_hoa_1x3_92", "item.nam_viet_km_f1_23", "item.nam_viet_km_f1_49", "item.nam_viet_km_f3_24", "item.nam_viet_km_f5_09", "item.nam_viet_km_f5_26", "item.nam_viet_km_r2a_07", "item.nam_viet_km_r2a_41", "item.nam_viet_km_r2d_76", "item.nam_viet_km_r2e_22", "item.nam_viet_km_r3_007", "item.nam_viet_km_r3_020", "item.nam_viet_km_r3_031", "item.nam_viet_km_r3_053", "item.nam_viet_km_r3_065", "item.nam_viet_km_r3_246", "item.nam_viet_km_r3_286", "item.nam_viet_km_r3_317"], "nv_icon_340.webp": ["item.nam_viet_hai_do_nam_hai", "item.nam_viet_km3_phong_van_p1", "item.nam_viet_km_f2_07", "item.nam_viet_km_r3_074"], "nv_icon_341.webp": ["item.nam_viet_km1_fill_v_5_vo_sac", "item.nam_viet_km2_fill_2x2_hoa", "item.nam_viet_km5_mau_f_5_pk", "item.nam_viet_km_r3_112", "item.nam_viet_tb_ngan_ti_xa_anh"], "nv_icon_342.webp": ["item.nam_viet_hk_pk_moc_phap_cg5_a", "item.nam_viet_km0_thanh_moc_huyen_vu_giac_moc_truong", "item.nam_viet_km2_thao_duoc_ngu_hanh_ky_moc_truong", "item.nam_viet_km3_song_moc_thuy_3", "item.nam_viet_km5_fill_z_4_tho", "item.nam_viet_km7_thanh_de_truong_sinh_p3", "item.nam_viet_km_r2c_12", "item.nam_viet_nh_con_lon_bat_dong_ban"], "nv_icon_343.webp": ["item.nam_viet_km3_vo_cuc_p1", "item.nam_viet_km_f2_08", "item.nam_viet_km_r3_076", "item.nam_viet_thuong_co_bi_do"], "nv_icon_344.webp": [], "nv_icon_345.webp": ["item.nam_viet_tv_lac_viet_tu_bao_nang"], "nv_icon_346.webp": ["item.nam_viet_dd_cp_hu_bach_viet_vo_anh_quyet", "item.nam_viet_dd_cp_xuan_phong_hop_hoan_khuc", "item.nam_viet_hk_cp_moc_phap_cg6_a", "item.nam_viet_km0_doc_dang_song_mach_doc_duong_sinh_phap", "item.nam_viet_km1_fill_i_5_tho", "item.nam_viet_km2_fill_f_5_moc", "item.nam_viet_km2_truc_co_bach_hac_phong_quyet", "item.nam_viet_km3_fill_j_4_moc", "item.nam_viet_km3_tam_tai_bo_p3", "item.nam_viet_km4_tam_tai_bo_p3", "item.nam_viet_km5_tam_tai_bo_p1", "item.nam_viet_km6_dan_mach_am_t_4_146", "item.nam_viet_km6_kim_moc_2x1_88", "item.nam_viet_km7_moc_thuy_hoa_1x3_92", "item.nam_viet_km8_thanh_de_truong_sinh_p1", "item.nam_viet_km_f1_31", "item.nam_viet_km_f1_50", "item.nam_viet_km_f3_28", "item.nam_viet_km_f5_11", "item.nam_viet_km_f5_51", "item.nam_viet_km_r2a_08", "item.nam_viet_km_r2a_43", "item.nam_viet_km_r2d_80", "item.nam_viet_km_r2e_26", "item.nam_viet_km_r3_008", "item.nam_viet_km_r3_022", "item.nam_viet_km_r3_037", "item.nam_viet_km_r3_055", "item.nam_viet_km_r3_067", "item.nam_viet_km_r3_259", "item.nam_viet_km_r3_306", "item.nam_viet_km_r3_319", "item.nam_viet_nh_cuong_phong_pha_lang_kinh", "item.nam_viet_nh_tuyet_son_ngung_bang_kinh", "item.nam_viet_pm_hong_tran_nhu_mong_tien_kinh", "item.nam_viet_pm_quy_mon_dan_hon_quyet"], "nv_icon_347.webp": [], "nv_icon_348.webp": ["item.nam_viet_km3_vo_cuc_p5", "item.nam_viet_km_f2_11", "item.nam_viet_km_r3_083"], "nv_icon_349.webp": ["item.nam_viet_hk_pk_ma_cg6_b", "item.nam_viet_km1_dan_hoa_tam_tai_doc_hoa_ngoc_an", "item.nam_viet_km4_fill_2x1_hoa", "item.nam_viet_km5_mau_v_5_pk", "item.nam_viet_km_f5_08", "item.nam_viet_km_r2d_68", "item.nam_viet_km_r3_157", "item.nam_viet_km_r3_243", "item.nam_viet_km_r3_313"], "nv_icon_350.webp": ["item.nam_viet_km4_dn_am_1x1_0", "item.nam_viet_km_f2_30", "item.nam_viet_km_r3_087"], "nv_icon_351.webp": ["item.nam_viet_hong_linh_co_do", "item.nam_viet_km4_dn_phong_2x1_1", "item.nam_viet_km_f2_32", "item.nam_viet_km_r3_089"], "nv_icon_352.webp": [], "nv_icon_353.webp": ["item.nam_viet_hk_pk_hop_hoan_cg8_b", "item.nam_viet_hk_pk_tho_phap_cg7_b", "item.nam_viet_km4_fill_l_4_vo_sac", "item.nam_viet_km4_thuy_trieu_p2", "item.nam_viet_km5_song_hoa_phong_11", "item.nam_viet_km7_vosac_s_4", "item.nam_viet_km_r2d_19", "item.nam_viet_km_r3_212"], "nv_icon_354.webp": ["item.nam_viet_km0_lanh_nguyet_song_mach_doc_han_ngoc_luan", "item.nam_viet_km2_lac_nhan_song_mach_doc_phi_hoang_luan", "item.nam_viet_km5_fill_q_5_hoa", "item.nam_viet_km6_kim_thuy_hoa_s_4_111", "item.nam_viet_km_r2e_43"], "nv_icon_355.webp": [], "nv_icon_356.webp": ["item.nam_viet_hk_pk_phat_cg6_a", "item.nam_viet_km0_tran_nhac_bach_ho_trao_huyen_vu_thuan", "item.nam_viet_km2_truc_co_cuu_dinh_dia_hoang_dinh", "item.nam_viet_km3_tam_moc_thuy_hoa_1", "item.nam_viet_km5_mau_j_4_pk", "item.nam_viet_km7_tho_loi_2x1_89", "item.nam_viet_km_r2c_53", "item.nam_viet_nh_than_moc_truong_sinh_an"], "nv_icon_357.webp": ["item.nam_viet_dd_pk_hu_thanh_khong_vo_anh_dao", "item.nam_viet_km2_dai_dao_tam_tai_ngang_linh_quy_boi", "item.nam_viet_km4_fill_q_5_am", "item.nam_viet_km8_ngu_hanh_dao_tong_p2", "item.nam_viet_tb_xich_huyet_nghich_lan"], "nv_icon_358.webp": ["item.nam_viet_km1_hoi_phong_ban_xa_phong_linh_doi", "item.nam_viet_km2_fill_i_4_loi", "item.nam_viet_km5_moc_linh_p2", "item.nam_viet_km_r3_116"], "nv_icon_359.webp": ["item.nam_viet_km1_luyen_khi_thien_phong_phong_linh_doi", "item.nam_viet_km2_fill_j_4_loi", "item.nam_viet_km5_moc_linh_p4", "item.nam_viet_km_r3_118"], "nv_icon_360.webp": ["item.nam_viet_km2_fill_l_5_thuy", "item.nam_viet_km2_fill_s_4_phong", "item.nam_viet_km6_cuu_u_van_doc_p4", "item.nam_viet_km_r3_122"], "nv_icon_361.webp": ["item.nam_viet_km4_fill_2x1_am", "item.nam_viet_km_f2_33", "item.nam_viet_km_r3_091"], "nv_icon_362.webp": ["item.nam_viet_km2_fill_p_5_bang", "item.nam_viet_km2_fill_t_4_phong", "item.nam_viet_km6_dan_mach_loi_3x1_143", "item.nam_viet_km_r3_124"], "nv_icon_363.webp": ["item.nam_viet_tv_dong_hai_long_cung_thap"], "nv_icon_364.webp": ["item.nam_viet_km2_fill_plus_5_bang", "item.nam_viet_km2_fill_z_4_vo_sac", "item.nam_viet_km6_huyen_minh_han_ngoc_p2", "item.nam_viet_km_r3_128"], "nv_icon_365.webp": ["item.nam_viet_hk_pk_khoi_loi_cg8_b", "item.nam_viet_km0_bang_ha_tam_tai_doc_bang_tam_kinh", "item.nam_viet_km4_fill_l_5_thuy", "item.nam_viet_km5_fill_1x2_tho", "item.nam_viet_km6_cuu_u_van_doc_p2", "item.nam_viet_km7_vosac_t_5", "item.nam_viet_km_r2d_45", "item.nam_viet_km_r3_228"], "nv_icon_366.webp": [], "nv_icon_367.webp": ["item.nam_viet_km2_lac_viet_long_quan_tat_phong_ngoa"], "nv_icon_368.webp": [], "nv_icon_369.webp": ["item.nam_viet_hk_pk_loi_phap_cg8_b", "item.nam_viet_km1_fill_p_5_loi", "item.nam_viet_km4_mau_f_5_pk", "item.nam_viet_km5_bang_ngoc_p2", "item.nam_viet_km5_phong_van_p2", "item.nam_viet_km6_dan_mach_moc_l_4_157", "item.nam_viet_km8_bang_1x1_83", "item.nam_viet_km_r2b_51", "item.nam_viet_km_r2d_51", "item.nam_viet_km_r3_021", "item.nam_viet_km_r3_147", "item.nam_viet_km_r3_236"], "nv_icon_370.webp": ["item.nam_viet_dd_pk_tien_van_duoc_than_nong_dinh", "item.nam_viet_hk_pk_phat_cg5_a", "item.nam_viet_km0_hu_khong_song_mach_ngang_hu_khong_kinh", "item.nam_viet_km0_so_nhap_cuu_dinh_dia_hoang_dinh", "item.nam_viet_km1_fill_i_5_loi", "item.nam_viet_km2_doc_dang_thong_thien_truc_duoc_dinh", "item.nam_viet_km2_thanh_moc_tam_tai_ngang_dang_tien", "item.nam_viet_km2_tich_tinh_thien_tru_chan_nguyen_dinh", "item.nam_viet_km4_hoa_diem_p4", "item.nam_viet_km5_fill_i_4_am", "item.nam_viet_km6_bach_long_hai_trieu_p2", "item.nam_viet_km8_hon_nguyen_vo_sac_p2", "item.nam_viet_km_r2b_14", "item.nam_viet_km_r2d_27", "item.nam_viet_km_r3_024", "item.nam_viet_nt_trong_dong_ngoc_lu"], "nv_icon_371.webp": ["item.nam_viet_hk_pk_the_cg5_a", "item.nam_viet_km0_truong_xuan_khuc_xich_linh_ho_lo", "item.nam_viet_km0_tu_dien_song_mach_ngang_loi_cong_chuy", "item.nam_viet_km1_truong_xuan_don_huyet_linh_ho_lo", "item.nam_viet_km2_truc_co_thach_bich_ngoc_khue", "item.nam_viet_km3_tam_moc_thuy_hoa_9", "item.nam_viet_km5_mau_t_5_pk", "item.nam_viet_km7_tho_loi_bang_1x3_93", "item.nam_viet_km_r2d_81", "item.nam_viet_km_r2e_03", "item.nam_viet_nh_tram_huong_moc_truong"], "nv_icon_372.webp": ["item.nam_viet_km0_huyen_bang_thanh_long_trao_ngung_bang_luc", "item.nam_viet_km0_so_nhap_huyen_dieu_hon_nguyen_quyet", "item.nam_viet_km1_fill_t_4_hoa", "item.nam_viet_km1_kim_cuong_huyen_vu_giac_bi_luc", "item.nam_viet_km2_fill_1x1_vo_sac", "item.nam_viet_km2_fill_t_4_bang", "item.nam_viet_km3_fill_1x2_vo_sac", "item.nam_viet_km3_fill_l_5_bang", "item.nam_viet_km3_fill_z_4_moc", "item.nam_viet_km3_mau_l_4_cp", "item.nam_viet_km4_am_uyen_p1", "item.nam_viet_km4_fill_i_4_tho", "item.nam_viet_km4_fill_p_5_phong", "item.nam_viet_km4_kiem_cot_bo_p1", "item.nam_viet_km4_song_thuy_bang_6", "item.nam_viet_km5_dn_am_1x1_0", "item.nam_viet_km6_bang_phong_am_2x2_102", "item.nam_viet_km6_dan_mach_thuy_2x1_140", "item.nam_viet_km6_tho_loi_bang_f_5_134", "item.nam_viet_km_f1_10", "item.nam_viet_km_f1_52", "item.nam_viet_km_f2_37", "item.nam_viet_km_f2_40", "item.nam_viet_km_f3_30", "item.nam_viet_km_f4_14", "item.nam_viet_km_f5_12", "item.nam_viet_km_f5_54", "item.nam_viet_km_r2a_19", "item.nam_viet_km_r2b_54", "item.nam_viet_km_r2c_28", "item.nam_viet_km_r2d_59", "item.nam_viet_km_r2e_46", "item.nam_viet_km_r3_095", "item.nam_viet_km_r3_150", "item.nam_viet_km_r3_276", "item.nam_viet_tan_do_pham_pham"], "nv_icon_373.webp": ["item.nam_viet_hk_pk_kiem_cg5_a", "item.nam_viet_km0_so_nhap_thai_bach_chien_qua", "item.nam_viet_km2_fill_f_5_kim", "item.nam_viet_km3_kim_kiem_p2", "item.nam_viet_km4_fill_l_4_loi", "item.nam_viet_km4_kiem_cot_bo_p2", "item.nam_viet_km5_fill_f_5_phong", "item.nam_viet_km5_kiem_cot_bo_p4", "item.nam_viet_km6_dan_mach_thuy_3x1_167", "item.nam_viet_km7_dan_mach_kim_l_5_147", "item.nam_viet_km8_dan_mach_kim_l_5_147", "item.nam_viet_km_r2d_64"], "nv_icon_374.webp": [], "nv_icon_375.webp": [], "nv_icon_376.webp": ["item.nam_viet_hk_pk_am_cg6_a", "item.nam_viet_km1_fill_l_5_vo_sac", "item.nam_viet_km2_truc_co_bang_tam_bang_tam_kinh", "item.nam_viet_km3_moc_linh_p2", "item.nam_viet_km5_fill_u_5_phong", "item.nam_viet_km6_lac_viet_hoang_co_p3", "item.nam_viet_km6_vosac_1x2", "item.nam_viet_km6_vosac_t_5", "item.nam_viet_km_r2b_41", "item.nam_viet_trong_dong_loi_co"], "nv_icon_377.webp": [], "nv_icon_378.webp": ["item.nam_viet_hk_pk_am_sat_cg8_a", "item.nam_viet_hk_pk_phu_cg8_a", "item.nam_viet_km2_fill_1x2_vo_sac", "item.nam_viet_km2_fill_t_4_hoa", "item.nam_viet_km4_fill_i_4_moc", "item.nam_viet_km5_thuy_trieu_p2", "item.nam_viet_km_r2a_25", "item.nam_viet_km_r2a_47", "item.nam_viet_km_r2d_23", "item.nam_viet_km_r2e_36", "item.nam_viet_km_r3_036", "item.nam_viet_km_r3_198", "item.nam_viet_nh_da_nui_ho_than_thach"], "nv_icon_379.webp": ["item.nam_viet_dd_tran_ban_cuu_dinh_hong_bang"], "nv_u_tp_trung_giao_long_ha_long.webp": ["item.nam_viet_tp_trung_giao_long_ha_long"], "nv_u_tp_trung_ho_ly_ho_tay.webp": ["item.nam_viet_tp_trung_ho_ly_ho_tay"], "nv_u_tt_trung_bach_tuoc_hoang_sa.webp": ["item.nam_viet_tt_trung_bach_tuoc_hoang_sa"], "nv_u_tt_trung_co_trung_vuong.webp": ["item.nam_viet_tt_trung_co_trung_vuong"], "nv_u_tt_trung_giao_long_ha_long.webp": ["item.nam_viet_tt_trung_giao_long_ha_long"], "nv_u_tt_trung_hoa_long_chu_dang_ya.webp": ["item.nam_viet_tt_trung_hoa_long_chu_dang_ya"], "nv_u_tt_trung_phuong_hoang_lac_viet.webp": ["item.nam_viet_tt_trung_phuong_hoang_lac_viet"], "nv_u_tp_trung_thuong_luong_song_hong.webp": ["item.nam_viet_tp_trung_thuong_luong_song_hong"], "nv_u_tt_trung_bach_ma_chin_hong_mao.webp": ["item.nam_viet_tt_trung_bach_ma_chin_hong_mao"], "nv_u_tt_trung_hoa_xa_that_son.webp": ["item.nam_viet_tt_trung_hoa_xa_that_son"], "nv_u_tt_trung_mang_xa_u_minh.webp": ["item.nam_viet_tt_trung_mang_xa_u_minh"], "nv_u_tt_trung_da_nhan_ngoc_linh.webp": ["item.nam_viet_tt_trung_da_nhan_ngoc_linh"], "nv_u_tt_trung_ga_chin_cua.webp": ["item.nam_viet_tt_trung_ga_chin_cua"], "nv_u_mr_trung_hai_long_vuong.webp": ["item.nam_viet_mr_trung_hai_long_vuong"], "nv_u_mr_trung_mang_xa_u_minh.webp": ["item.nam_viet_mr_trung_mang_xa_u_minh"], "nv_u_mr_trung_moc_tinh_truong_son.webp": ["item.nam_viet_mr_trung_moc_tinh_truong_son"], "nv_u_mr_trung_voi_chin_nga.webp": ["item.nam_viet_mr_trung_voi_chin_nga"], "nv_u_tp_trung_cop_xam_u_minh.webp": ["item.nam_viet_tp_trung_cop_xam_u_minh"], "nv_u_tt_trung_moc_tinh_thai_co.webp": ["item.nam_viet_tt_trung_moc_tinh_thai_co"], "nv_u_tt_trung_te_giac_mot_sung.webp": ["item.nam_viet_tt_trung_te_giac_mot_sung"], "nv_u_tt_trung_thanh_quy_ho_kiem.webp": ["item.nam_viet_tt_trung_thanh_quy_ho_kiem"], "nv_u_tt_trung_thien_hoa_long.webp": ["item.nam_viet_tt_trung_thien_hoa_long"], "nv_u_tt_trung_voi_chin_nga.webp": ["item.nam_viet_tt_trung_voi_chin_nga"], "nv_u_hk_lenh_cg8.webp": ["item.nam_viet_hk_lenh_cg8"], "nv_u_lb_ai_nam_quan_thong_hanh.webp": ["item.nam_viet_lb_ai_nam_quan_thong_hanh"], "nv_u_lb_lac_viet_tien_su_lenh.webp": ["item.nam_viet_lb_lac_viet_tien_su_lenh"], "nv_u_lb_nam_hai_thuong_lenh.webp": ["item.nam_viet_lb_nam_hai_thuong_lenh"], "nv_u_dd_xe_cuu_long_tien_chu.webp": ["item.nam_viet_dd_xe_cuu_long_tien_chu"], "nv_u_pt_bach_ma_than_xa.webp": ["item.nam_viet_pt_bach_ma_than_xa"], "nv_u_pt_cuu_cung_ban_dao_xa.webp": ["item.nam_viet_pt_cuu_cung_ban_dao_xa"], "nv_u_pt_khai_thien_na_di_chu.webp": ["item.nam_viet_pt_khai_thien_na_di_chu"], "nv_u_pt_phuong_hoang_tien_lien.webp": ["item.nam_viet_pt_phuong_hoang_tien_lien"], "nv_u_pt_than_quy_thuong_khung_xa.webp": ["item.nam_viet_pt_than_quy_thuong_khung_xa"], "nv_u_tp_xe_kim_quy_linh_chu.webp": ["item.nam_viet_tp_xe_kim_quy_linh_chu"], "nv_u_tp_xe_tan_vien_van_xa.webp": ["item.nam_viet_tp_xe_tan_vien_van_xa"], "nv_u_tv_thai_co_son_ha_do.webp": ["item.nam_viet_tv_thai_co_son_ha_do"], "nv_u_dc_hon_nguyen_tien_dinh.webp": ["item.nam_viet_dc_hon_nguyen_tien_dinh"], "nv_u_dc_khai_thien_than_lo.webp": ["item.nam_viet_dc_khai_thien_than_lo"], "nv_u_dc_loi_truc_phu_but.webp": ["item.nam_viet_dc_loi_truc_phu_but"], "nv_u_dc_long_tu_than_but.webp": ["item.nam_viet_dc_long_tu_than_but"], "nv_u_dc_phuong_vu_tien_but.webp": ["item.nam_viet_dc_phuong_vu_tien_but"], "nv_u_dc_than_moc_binh_tuoi_7.webp": ["item.nam_viet_dc_than_moc_binh_tuoi_7"], "nv_u_dc_van_linh_luyen_bao_lo.webp": ["item.nam_viet_dc_van_linh_luyen_bao_lo"], "nv_u_dd_dung_cu_lac_thu_tran_ban_thuoc.webp": ["item.nam_viet_dd_dung_cu_lac_thu_tran_ban_thuoc"], "nv_u_tp_xe_canh_chim_lac.webp": ["item.nam_viet_tp_xe_canh_chim_lac"], "nv_u_ds_banh_gai_tu_tru.webp": ["item.nam_viet_ds_banh_gai_tu_tru"], "nv_u_ds_ca_phe_co_thu_tay_nguyen.webp": ["item.nam_viet_ds_ca_phe_co_thu_tay_nguyen"], "nv_u_ds_chau_sa_hong_linh.webp": ["item.nam_viet_ds_chau_sa_hong_linh"], "nv_u_ds_com_lang_vong.webp": ["item.nam_viet_ds_com_lang_vong"], "nv_u_ds_da_non_nuoc_ngu_hanh.webp": ["item.nam_viet_ds_da_non_nuoc_ngu_hanh"], "nv_u_ds_da_thach_anh_da_lat.webp": ["item.nam_viet_ds_da_thach_anh_da_lat"], "nv_u_ds_dua_sap_cau_ke.webp": ["item.nam_viet_ds_dua_sap_cau_ke"], "nv_u_ds_gao_nang_huong_cho_dao.webp": ["item.nam_viet_ds_gao_nang_huong_cho_dao"], "nv_u_ds_hai_sam_con_lon.webp": ["item.nam_viet_ds_hai_sam_con_lon"], "nv_u_ds_hoang_ngoc_phu_sa_cuu_long.webp": ["item.nam_viet_ds_hoang_ngoc_phu_sa_cuu_long"], "nv_u_ds_hong_hoang_tien_tuy.webp": ["item.nam_viet_ds_hong_hoang_tien_tuy"], "nv_u_ds_huyen_moc_tra_tay_nguyen.webp": ["item.nam_viet_ds_huyen_moc_tra_tay_nguyen"], "nv_u_ds_huyet_ngoc_truong_sa.webp": ["item.nam_viet_ds_huyet_ngoc_truong_sa"], "nv_u_ds_keo_cu_do_ha_tinh.webp": ["item.nam_viet_ds_keo_cu_do_ha_tinh"], "nv_u_ds_ky_nam_khanh_hoa_6.webp": ["item.nam_viet_ds_ky_nam_khanh_hoa_6"], "nv_u_ds_linh_can_u_minh_co.webp": ["item.nam_viet_ds_linh_can_u_minh_co"], "nv_u_ds_long_chau_bach_long_vi.webp": ["item.nam_viet_ds_long_chau_bach_long_vi"], "nv_u_ds_long_dien_huong_truong_sa.webp": ["item.nam_viet_ds_long_dien_huong_truong_sa"], "nv_u_ds_long_dien_tien_huong_8.webp": ["item.nam_viet_ds_long_dien_tien_huong_8"], "nv_u_ds_mang_rung_kon_tum.webp": ["item.nam_viet_ds_mang_rung_kon_tum"], "nv_u_ds_mat_ong_ngan_nam_u_minh.webp": ["item.nam_viet_ds_mat_ong_ngan_nam_u_minh"], "nv_u_ds_mat_ong_rung_tram.webp": ["item.nam_viet_ds_mat_ong_rung_tram"], "nv_u_ds_muoi_bien_sa_huynh.webp": ["item.nam_viet_ds_muoi_bien_sa_huynh"], "nv_u_ds_ngoc_trai_co_to.webp": ["item.nam_viet_ds_ngoc_trai_co_to"], "nv_u_ds_ngoc_trai_ha_long_6.webp": ["item.nam_viet_ds_ngoc_trai_ha_long_6"], "nv_u_ds_ngoc_trai_phu_quoc.webp": ["item.nam_viet_ds_ngoc_trai_phu_quoc"], "nv_u_ds_ngoc_tuy_con_lon.webp": ["item.nam_viet_ds_ngoc_tuy_con_lon"], "nv_u_ds_nhua_thong_lang_biang.webp": ["item.nam_viet_ds_nhua_thong_lang_biang"], "nv_u_ds_nuoc_che_xanh_nghe_an.webp": ["item.nam_viet_ds_nuoc_che_xanh_nghe_an"], "nv_u_ds_nuoc_mam_nhi_phu_quoc.webp": ["item.nam_viet_ds_nuoc_mam_nhi_phu_quoc"], "nv_u_ds_que_tra_my.webp": ["item.nam_viet_ds_que_tra_my"], "nv_u_ds_ruou_bau_da.webp": ["item.nam_viet_ds_ruou_bau_da"], "nv_u_ds_ruou_can_buon_don.webp": ["item.nam_viet_ds_ruou_can_buon_don"], "nv_u_ds_ruou_nep_cai_hoa_vang.webp": ["item.nam_viet_ds_ruou_nep_cai_hoa_vang"], "nv_u_ds_ruou_sim_phu_quoc_6.webp": ["item.nam_viet_ds_ruou_sim_phu_quoc_6"], "nv_u_ds_sam_ngoc_linh_ngan_nam.webp": ["item.nam_viet_ds_sam_ngoc_linh_ngan_nam"], "nv_u_ds_san_ho_huyet_hoang_sa.webp": ["item.nam_viet_ds_san_ho_huyet_hoang_sa"], "nv_u_ds_thach_nhu_tam_coc.webp": ["item.nam_viet_ds_thach_nhu_tam_coc"], "nv_u_ds_thach_tinh_hoang_sa.webp": ["item.nam_viet_ds_thach_tinh_hoang_sa"], "nv_u_ds_thien_tuu_kinh_ky_8.webp": ["item.nam_viet_ds_thien_tuu_kinh_ky_8"], "nv_u_ds_tien_tram_ngoc_linh.webp": ["item.nam_viet_ds_tien_tram_ngoc_linh"], "nv_u_ds_to_sa_hoang_sa.webp": ["item.nam_viet_ds_to_sa_hoang_sa"], "nv_u_ds_tra_cung_dinh_phu_xuan.webp": ["item.nam_viet_ds_tra_cung_dinh_phu_xuan"], "nv_u_ds_tra_la_voi_ben_do.webp": ["item.nam_viet_ds_tra_la_voi_ben_do"], "nv_u_ds_tra_sen_ho_luc_thuy_7.webp": ["item.nam_viet_ds_tra_sen_ho_luc_thuy_7"], "nv_u_ds_tra_shantuyet_hoang_lien.webp": ["item.nam_viet_ds_tra_shantuyet_hoang_lien"], "nv_u_ds_tram_huong_khanh_hoa.webp": ["item.nam_viet_ds_tram_huong_khanh_hoa"], "nv_u_ds_tram_huong_thien_an.webp": ["item.nam_viet_ds_tram_huong_thien_an"], "nv_u_ds_vai_thieu_luc_ngan.webp": ["item.nam_viet_ds_vai_thieu_luc_ngan"], "nv_u_ds_vo_cam_van_don_7.webp": ["item.nam_viet_ds_vo_cam_van_don_7"], "nv_u_ds_yen_sao_cu_lao_cham_7.webp": ["item.nam_viet_ds_yen_sao_cu_lao_cham_7"], "nv_u_bang_tam_tien_linh_dan.webp": ["item.nam_viet_bang_tam_tien_linh_dan"], "nv_u_bich_lan_hoa_doc_dan.webp": ["item.nam_viet_bich_lan_hoa_doc_dan"], "nv_u_bo_huyet_linh_cao.webp": ["item.nam_viet_bo_huyet_linh_cao"], "nv_u_chan_long_chien_thien_dan.webp": ["item.nam_viet_chan_long_chien_thien_dan"], "nv_u_chu_dang_ya_duong_viem_dan.webp": ["item.nam_viet_chu_dang_ya_duong_viem_dan"], "nv_u_con_lon_khi_van_dan.webp": ["item.nam_viet_con_lon_khi_van_dan"], "nv_u_cuu_chuyen_bat_tu_dan.webp": ["item.nam_viet_cuu_chuyen_bat_tu_dan"], "nv_u_cuu_chuyen_tien_dan.webp": ["item.nam_viet_cuu_chuyen_tien_dan"], "nv_u_cuu_long_duong_mach_dan.webp": ["item.nam_viet_cuu_long_duong_mach_dan"], "nv_u_cuu_tho_bat_lao_dan.webp": ["item.nam_viet_cuu_tho_bat_lao_dan"], "nv_u_dai_thua_tien_ngoc_dan.webp": ["item.nam_viet_dai_thua_tien_ngoc_dan"], "nv_u_dai_thua_van_co_dan.webp": ["item.nam_viet_dai_thua_van_co_dan"], "nv_u_dai_thua_vo_thuong_dan.webp": ["item.nam_viet_dai_thua_vo_thuong_dan"], "nv_u_dinh_than_an_phach_dan.webp": ["item.nam_viet_dinh_than_an_phach_dan"], "nv_u_dp_boi_nguyen_dan.webp": ["item.nam_viet_dp_boi_nguyen_dan"], "nv_u_dp_dai_thua_tien_dan.webp": ["item.nam_viet_dp_dai_thua_tien_dan"], "nv_u_dp_giai_doc_u_minh.webp": ["item.nam_viet_dp_giai_doc_u_minh"], "nv_u_dp_hoi_xuan_thang_hai_thuong.webp": ["item.nam_viet_dp_hoi_xuan_thang_hai_thuong"], "nv_u_dp_hop_the_bao_dan.webp": ["item.nam_viet_dp_hop_the_bao_dan"], "nv_u_dp_hu_linh_dan.webp": ["item.nam_viet_dp_hu_linh_dan"], "nv_u_dp_thanh_tam_ngo_dao_dan.webp": ["item.nam_viet_dp_thanh_tam_ngo_dao_dan"], "nv_u_dp_tinh_hon_tram_dan.webp": ["item.nam_viet_dp_tinh_hon_tram_dan"], "nv_u_dp_truong_sinh_thao_dan.webp": ["item.nam_viet_dp_truong_sinh_thao_dan"], "nv_u_dp_tu_linh_pha_quan_dan.webp": ["item.nam_viet_dp_tu_linh_pha_quan_dan"], "nv_u_hai_long_tai_sinh_dan.webp": ["item.nam_viet_hai_long_tai_sinh_dan"], "nv_u_ho_tam_tieu_hoan.webp": ["item.nam_viet_ho_tam_tieu_hoan"], "nv_u_hoa_hu_dan.webp": ["item.nam_viet_hoa_hu_dan"], "nv_u_hoa_long_diet_the_dan.webp": ["item.nam_viet_hoa_long_diet_the_dan"], "nv_u_hoa_xa_cuong_huyet_dan.webp": ["item.nam_viet_hoa_xa_cuong_huyet_dan"], "nv_u_hon_don_ma_than_dan.webp": ["item.nam_viet_hon_don_ma_than_dan"], "nv_u_hong_ha_long_mach_dan.webp": ["item.nam_viet_hong_ha_long_mach_dan"], "nv_u_hong_linh_kiem_y_dan.webp": ["item.nam_viet_hong_linh_kiem_y_dan"], "nv_u_hop_dao_linh_dan.webp": ["item.nam_viet_hop_dao_linh_dan"], "nv_u_hop_the_an_than_hoan.webp": ["item.nam_viet_hop_the_an_than_hoan"], "nv_u_hop_the_ngu_dao_dan.webp": ["item.nam_viet_hop_the_ngu_dao_dan"], "nv_u_hop_the_pha_gioi_than_dan.webp": ["item.nam_viet_hop_the_pha_gioi_than_dan"], "nv_u_hop_the_vien_man_dan.webp": ["item.nam_viet_hop_the_vien_man_dan"], "nv_u_huyet_lien_tay_tuy_dan.webp": ["item.nam_viet_huyet_lien_tay_tuy_dan"], "nv_u_khi_van_phuc_duyen_dan.webp": ["item.nam_viet_khi_van_phuc_duyen_dan"], "nv_u_kim_than_ho_the_dan.webp": ["item.nam_viet_kim_than_ho_the_dan"], "nv_u_kim_tu_bat_hoai_dan.webp": ["item.nam_viet_kim_tu_bat_hoai_dan"], "nv_u_luu_van_vo_anh_dan.webp": ["item.nam_viet_luu_van_vo_anh_dan"], "nv_u_luyen_hu_cuu_chuyen_hoi_huyet_dan.webp": ["item.nam_viet_luyen_hu_cuu_chuyen_hoi_huyet_dan"], "nv_u_luyen_hu_cuu_khi_dan.webp": ["item.nam_viet_luyen_hu_cuu_khi_dan"], "nv_u_ky_lan_thuy_duyen_dan.webp": ["item.nam_viet_ky_lan_thuy_duyen_dan"], "nv_u_luyen_hu_pha_gioi_dan.webp": ["item.nam_viet_luyen_hu_pha_gioi_dan"], "nv_u_nam_hai_tinh_than_dan.webp": ["item.nam_viet_nam_hai_tinh_than_dan"], "nv_u_ngo_dao_thanh_tam_tra.webp": ["item.nam_viet_ngo_dao_thanh_tam_tra"], "nv_u_ngu_co_giai_chuong_hoan.webp": ["item.nam_viet_ngu_co_giai_chuong_hoan"], "nv_u_nguyen_anh_tu_tinh_dan.webp": ["item.nam_viet_nguyen_anh_tu_tinh_dan"], "nv_u_nt_bach_viet_can_khon_dan.webp": ["item.nam_viet_nt_bach_viet_can_khon_dan"], "nv_u_pha_khong_dot_pha_dan.webp": ["item.nam_viet_pha_khong_dot_pha_dan"], "nv_u_tan_vien_bo_khi_hoan.webp": ["item.nam_viet_tan_vien_bo_khi_hoan"], "nv_u_thai_duong_chan_duong_dan.webp": ["item.nam_viet_thai_duong_chan_duong_dan"], "nv_u_thai_hu_tu_vi_dan.webp": ["item.nam_viet_thai_hu_tu_vi_dan"], "nv_u_thai_thuong_vo_cuc_dan.webp": ["item.nam_viet_thai_thuong_vo_cuc_dan"], "nv_u_thanh_van_than_phap_dan.webp": ["item.nam_viet_thanh_van_than_phap_dan"], "nv_u_that_son_hoa_pham_hoan.webp": ["item.nam_viet_that_son_hoa_pham_hoan"], "nv_u_thien_bang_phien_than_dan.webp": ["item.nam_viet_thien_bang_phien_than_dan"], "nv_u_that_son_than_thuc_dan.webp": ["item.nam_viet_that_son_than_thuc_dan"], "nv_u_thien_dao_ngo_chan_dan.webp": ["item.nam_viet_thien_dao_ngo_chan_dan"], "nv_u_thien_kiep_thanh_tien_dan.webp": ["item.nam_viet_thien_kiep_thanh_tien_dan"], "nv_u_thien_tinh_khai_tri_dan.webp": ["item.nam_viet_thien_tinh_khai_tri_dan"], "nv_u_thuong_luong_thuy_ngoc_dan.webp": ["item.nam_viet_thuong_luong_thuy_ngoc_dan"], "nv_u_tinh_tam_tru_ma_dao_dan.webp": ["item.nam_viet_tinh_tam_tru_ma_dao_dan"], "nv_u_truong_sinh_van_co_dan.webp": ["item.nam_viet_truong_sinh_van_co_dan"], "nv_u_truong_son_than_moc_dan.webp": ["item.nam_viet_truong_son_than_moc_dan"], "nv_u_tu_khi_an_than_dan.webp": ["item.nam_viet_tu_khi_an_than_dan"], "nv_u_tu_nguyen_hoa_than_dan.webp": ["item.nam_viet_tu_nguyen_hoa_than_dan"], "nv_u_ty_chuong_giai_doc_hoan.webp": ["item.nam_viet_ty_chuong_giai_doc_hoan"], "nv_u_u_minh_tien_de_than_dan.webp": ["item.nam_viet_u_minh_tien_de_than_dan"], "nv_u_van_tho_truc_cot_dan.webp": ["item.nam_viet_van_tho_truc_cot_dan"], "nv_u_yen_tu_trieu_suong_dan.webp": ["item.nam_viet_yen_tu_trieu_suong_dan"], "nv_u_u_minh_giai_doc_than_dan.webp": ["item.nam_viet_u_minh_giai_doc_than_dan"], "nv_u_dd_phu_van_linh_ho_menh.webp": ["item.nam_viet_dd_phu_van_linh_ho_menh"], "nv_u_mr_phu_am_binh_truyen_lenh.webp": ["item.nam_viet_mr_phu_am_binh_truyen_lenh"], "nv_u_mr_phu_bang_phong_fan_si_pan.webp": ["item.nam_viet_mr_phu_bang_phong_fan_si_pan"], "nv_u_mr_phu_cuong_phong_hoai_pho.webp": ["item.nam_viet_mr_phu_cuong_phong_hoai_pho"], "nv_u_mr_phu_ho_tam_phat_tich.webp": ["item.nam_viet_mr_phu_ho_tam_phat_tich"], "nv_u_mr_phu_huyet_du_truong_son.webp": ["item.nam_viet_mr_phu_huyet_du_truong_son"], "nv_u_phu_bach_dang_tran_thuy.webp": ["item.nam_viet_phu_bach_dang_tran_thuy"], "nv_u_phu_bat_quai_dinh_than.webp": ["item.nam_viet_phu_bat_quai_dinh_than"], "nv_u_phu_chuoc_hoa_pha_chuong.webp": ["item.nam_viet_phu_chuoc_hoa_pha_chuong"], "nv_u_phu_cuu_long_pha_song.webp": ["item.nam_viet_phu_cuu_long_pha_song"], "nv_u_phu_dao_van_pha_khong.webp": ["item.nam_viet_phu_dao_van_pha_khong"], "nv_u_phu_hai_van_phong_an.webp": ["item.nam_viet_phu_hai_van_phong_an"], "nv_u_phu_hong_linh_kiem_khi.webp": ["item.nam_viet_phu_hong_linh_kiem_khi"], "nv_u_phu_huyen_thien_diet_ma.webp": ["item.nam_viet_phu_huyen_thien_diet_ma"], "nv_u_phu_huyen_thiet_pha_tran.webp": ["item.nam_viet_phu_huyen_thiet_pha_tran"], "nv_u_phu_lac_hong_ho_than.webp": ["item.nam_viet_phu_lac_hong_ho_than"], "nv_u_phu_ngu_co_ti_doc.webp": ["item.nam_viet_phu_ngu_co_ti_doc"], "nv_u_phu_nguyen_anh_ho_menh.webp": ["item.nam_viet_phu_nguyen_anh_ho_menh"], "nv_u_phu_tam_thanh_tru_ta.webp": ["item.nam_viet_phu_tam_thanh_tru_ta"], "nv_u_phu_thai_co_kim_cang.webp": ["item.nam_viet_phu_thai_co_kim_cang"], "nv_u_phu_than_hanh_do_thuy.webp": ["item.nam_viet_phu_than_hanh_do_thuy"], "nv_u_phu_tien_gioi_van_ly_don.webp": ["item.nam_viet_phu_tien_gioi_van_ly_don"], "nv_u_phu_tran_hai_bao_ho.webp": ["item.nam_viet_phu_tran_hai_bao_ho"], "nv_u_phu_truong_son_dan_loi.webp": ["item.nam_viet_phu_truong_son_dan_loi"], "nv_u_phu_tu_phuong_tranh_hiem.webp": ["item.nam_viet_phu_tu_phuong_tranh_hiem"], "nv_u_pl_bat_diet_tien_thuan_phu.webp": ["item.nam_viet_pl_bat_diet_tien_thuan_phu"], "nv_u_pl_bat_hoai_kim_cang_phu.webp": ["item.nam_viet_pl_bat_hoai_kim_cang_phu"], "nv_u_pl_chu_dang_ya_tinh_hoa_phu.webp": ["item.nam_viet_pl_chu_dang_ya_tinh_hoa_phu"], "nv_u_pl_cuu_tieu_than_loi_phu.webp": ["item.nam_viet_pl_cuu_tieu_than_loi_phu"], "nv_u_pl_cuu_u_hoang_tuyen_phu.webp": ["item.nam_viet_pl_cuu_u_hoang_tuyen_phu"], "nv_u_pl_dao_van_kiem_trieu_phu.webp": ["item.nam_viet_pl_dao_van_kiem_trieu_phu"], "nv_u_pl_hai_trieu_phan_thien_phu.webp": ["item.nam_viet_pl_hai_trieu_phan_thien_phu"], "nv_u_pl_han_bang_tinh_vuc_phu.webp": ["item.nam_viet_pl_han_bang_tinh_vuc_phu"], "nv_u_pl_hoa_nguc_phong_an_phu.webp": ["item.nam_viet_pl_hoa_nguc_phong_an_phu"], "nv_u_pl_hon_don_phong_thien_phu.webp": ["item.nam_viet_pl_hon_don_phong_thien_phu"], "nv_u_pl_hu_khong_don_hanh_phu.webp": ["item.nam_viet_pl_hu_khong_don_hanh_phu"], "nv_u_pl_hu_khong_tram_phu.webp": ["item.nam_viet_pl_hu_khong_tram_phu"], "nv_u_pl_huyen_vu_ho_giap_phu.webp": ["item.nam_viet_pl_huyen_vu_ho_giap_phu"], "nv_u_pl_khai_thien_nhat_kich_phu.webp": ["item.nam_viet_pl_khai_thien_nhat_kich_phu"], "nv_u_pl_long_than_ho_the_phu.webp": ["item.nam_viet_pl_long_than_ho_the_phu"], "nv_u_pl_moc_de_hoi_xuan_phu.webp": ["item.nam_viet_pl_moc_de_hoi_xuan_phu"], "nv_u_pl_pha_gioi_than_quang_phu.webp": ["item.nam_viet_pl_pha_gioi_than_quang_phu"], "nv_u_pl_pha_tran_kim_cham_phu.webp": ["item.nam_viet_pl_pha_tran_kim_cham_phu"], "nv_u_pl_phuong_hoang_tai_tao_phu.webp": ["item.nam_viet_pl_phuong_hoang_tai_tao_phu"], "nv_u_pl_thai_at_phong_yeu_phu.webp": ["item.nam_viet_pl_thai_at_phong_yeu_phu"], "nv_u_pl_thai_co_tien_menh_phu.webp": ["item.nam_viet_pl_thai_co_tien_menh_phu"], "nv_u_pl_thanh_long_trieu_hoi_phu.webp": ["item.nam_viet_pl_thanh_long_trieu_hoi_phu"], "nv_u_pl_that_son_trieu_than_phu.webp": ["item.nam_viet_pl_that_son_trieu_than_phu"], "nv_u_pl_thien_loi_giang_phu.webp": ["item.nam_viet_pl_thien_loi_giang_phu"], "nv_u_pl_tien_quang_pha_ma_phu.webp": ["item.nam_viet_pl_tien_quang_pha_ma_phu"], "nv_u_pl_van_hai_trieu_long_phu.webp": ["item.nam_viet_pl_van_hai_trieu_long_phu"], "nv_u_pl_van_ly_na_di_phu.webp": ["item.nam_viet_pl_van_ly_na_di_phu"], "nv_u_pl_xe_rach_hu_khong_phu.webp": ["item.nam_viet_pl_xe_rach_hu_khong_phu"], "nv_u_tp_phu_do_duong_nam_quan.webp": ["item.nam_viet_tp_phu_do_duong_nam_quan"], "nv_u_tp_phu_ho_than_den_hung.webp": ["item.nam_viet_tp_phu_ho_than_den_hung"], "nv_u_tp_phu_ngu_loi_dinh_lang.webp": ["item.nam_viet_tp_phu_ngu_loi_dinh_lang"], "nv_u_tp_phu_tang_hinh_ho_tay.webp": ["item.nam_viet_tp_phu_tang_hinh_ho_tay"], "nv_u_tp_phu_tran_ma_van_kiep.webp": ["item.nam_viet_tp_phu_tran_ma_van_kiep"], "nv_u_dd_tran_ban_thai_hu_duc_linh.webp": ["item.nam_viet_dd_tran_ban_thai_hu_duc_linh"], "nv_u_mr_tran_ban_phong_ho_co_loa.webp": ["item.nam_viet_mr_tran_ban_phong_ho_co_loa"], "nv_u_mr_tran_ban_tam_tai_dong_son.webp": ["item.nam_viet_mr_tran_ban_tam_tai_dong_son"], "nv_u_mr_tran_ban_tu_linh_van_chay.webp": ["item.nam_viet_mr_tran_ban_tu_linh_van_chay"], "nv_u_mr_tran_ban_tuyet_sinh_nam_hai.webp": ["item.nam_viet_mr_tran_ban_tuyet_sinh_nam_hai"], "nv_u_tb_bach_dang_thuy_sat_tran.webp": ["item.nam_viet_tb_bach_dang_thuy_sat_tran"], "nv_u_tb_bat_hoai_tien_cuong_tran.webp": ["item.nam_viet_tb_bat_hoai_tien_cuong_tran"], "nv_u_tb_dan_linh_van_hai_tran.webp": ["item.nam_viet_tb_dan_linh_van_hai_tran"], "nv_u_tb_duc_linh_tam_duoc_tran.webp": ["item.nam_viet_tb_duc_linh_tam_duoc_tran"], "nv_u_tb_duc_linh_tien_vien_tran.webp": ["item.nam_viet_tb_duc_linh_tien_vien_tran"], "nv_u_tb_hoang_lien_van_nhac_tran.webp": ["item.nam_viet_tb_hoang_lien_van_nhac_tran"], "nv_u_tb_hop_the_thai_cuc_tu_linh.webp": ["item.nam_viet_tb_hop_the_thai_cuc_tu_linh"], "nv_u_tb_khai_thien_tru_ma_sat_tran.webp": ["item.nam_viet_tb_khai_thien_tru_ma_sat_tran"], "nv_u_tb_khon_thien_toa_dao_tran.webp": ["item.nam_viet_tb_khon_thien_toa_dao_tran"], "nv_u_tb_nam_hai_khon_long_tran.webp": ["item.nam_viet_tb_nam_hai_khon_long_tran"], "nv_u_tb_ngu_hanh_dao_van_tran.webp": ["item.nam_viet_tb_ngu_hanh_dao_van_tran"], "nv_u_tb_ngu_hanh_lac_viet_tran.webp": ["item.nam_viet_tb_ngu_hanh_lac_viet_tran"], "nv_u_tb_ngu_hanh_tien_thien_tran.webp": ["item.nam_viet_tb_ngu_hanh_tien_thien_tran"], "nv_u_tb_pha_thuan_kim_quang_tran.webp": ["item.nam_viet_tb_pha_thuan_kim_quang_tran"], "nv_u_tb_tan_vien_phong_ho_tran.webp": ["item.nam_viet_tb_tan_vien_phong_ho_tran"], "nv_u_tb_thai_co_cau_hon_tran.webp": ["item.nam_viet_tb_thai_co_cau_hon_tran"], "nv_u_tb_toa_linh_thien_la_tran.webp": ["item.nam_viet_tb_toa_linh_thien_la_tran"], "nv_u_tb_truong_sa_cuu_cung_sat_tran.webp": ["item.nam_viet_tb_truong_sa_cuu_cung_sat_tran"], "nv_u_tb_tuyet_sinh_huyet_sat_tran.webp": ["item.nam_viet_tb_tuyet_sinh_huyet_sat_tran"], "nv_u_tb_u_minh_me_tung_tran.webp": ["item.nam_viet_tb_u_minh_me_tung_tran"], "nv_u_tp_tran_bach_dang_thuy.webp": ["item.nam_viet_tp_tran_bach_dang_thuy"], "nv_u_tp_tran_linh_nam_tu_linh.webp": ["item.nam_viet_tp_tran_linh_nam_tu_linh"], "nv_u_tp_tran_ngu_hanh_son.webp": ["item.nam_viet_tp_tran_ngu_hanh_son"], "nv_u_tp_tran_van_kiep_sat.webp": ["item.nam_viet_tp_tran_van_kiep_sat"], "nv_u_dd_tran_van_bat_diet_lac_hong.webp": ["item.nam_viet_dd_tran_van_bat_diet_lac_hong"], "nv_u_dd_tran_van_tat_phuong_hoa_vu.webp": ["item.nam_viet_dd_tran_van_tat_phuong_hoa_vu"], "nv_u_mr_tran_van_giap_da_truong_son.webp": ["item.nam_viet_mr_tran_van_giap_da_truong_son"], "nv_u_mr_tran_van_ho_chu_dong_son.webp": ["item.nam_viet_mr_tran_van_ho_chu_dong_son"], "nv_u_mr_tran_van_liet_diem_chi_linh.webp": ["item.nam_viet_mr_tran_van_liet_diem_chi_linh"], "nv_u_mr_tran_van_loi_giac_ba_vi.webp": ["item.nam_viet_mr_tran_van_loi_giac_ba_vi"], "nv_u_mr_tran_van_phan_chan_kim_quy.webp": ["item.nam_viet_mr_tran_van_phan_chan_kim_quy"], "nv_u_tv_bach_dang_thuy_van.webp": ["item.nam_viet_tv_bach_dang_thuy_van"], "nv_u_tv_bay_dan_co_van.webp": ["item.nam_viet_tv_bay_dan_co_van"], "nv_u_tv_chiem_thanh_hoa_van.webp": ["item.nam_viet_tv_chiem_thanh_hoa_van"], "nv_u_tv_cuong_bao_tien_van.webp": ["item.nam_viet_tv_cuong_bao_tien_van"], "nv_u_tv_dai_ngan_moc_van.webp": ["item.nam_viet_tv_dai_ngan_moc_van"], "nv_u_tv_dong_tam_ket_tran_van.webp": ["item.nam_viet_tv_dong_tam_ket_tran_van"], "nv_u_tv_giap_da_huyen_van.webp": ["item.nam_viet_tv_giap_da_huyen_van"], "nv_u_tv_ho_chu_trung_van.webp": ["item.nam_viet_tv_ho_chu_trung_van"], "nv_u_tv_hoang_sa_hai_trieu_van.webp": ["item.nam_viet_tv_hoang_sa_hai_trieu_van"], "nv_u_tv_hoanh_son_phong_van.webp": ["item.nam_viet_tv_hoanh_son_phong_van"], "nv_u_tv_hu_anh_kiem_van.webp": ["item.nam_viet_tv_hu_anh_kiem_van"], "nv_u_tv_hut_huyet_ma_van.webp": ["item.nam_viet_tv_hut_huyet_ma_van"], "nv_u_tv_kiem_y_vo_thuong_van.webp": ["item.nam_viet_tv_kiem_y_vo_thuong_van"], "nv_u_tv_nam_quoc_son_ha_van.webp": ["item.nam_viet_tv_nam_quoc_son_ha_van"], "nv_u_tv_phan_chan_dong_van.webp": ["item.nam_viet_tv_phan_chan_dong_van"], "nv_u_tv_tan_vien_thuan_van.webp": ["item.nam_viet_tv_tan_vien_thuan_van"], "nv_u_tv_tat_phuong_lieu_nguyen_van.webp": ["item.nam_viet_tv_tat_phuong_lieu_nguyen_van"], "nv_u_dd_duoc_sam_ngoc_linh_ngan_nam.webp": ["item.nam_viet_dd_duoc_sam_ngoc_linh_ngan_nam"], "nv_u_dd_duoc_thien_lien_hoang_lien.webp": ["item.nam_viet_dd_duoc_thien_lien_hoang_lien"], "nv_u_dd_duoc_tram_huong_thuy_ngoc.webp": ["item.nam_viet_dd_duoc_tram_huong_thuy_ngoc"], "nv_u_ld_ba_vi_van_linh_chi.webp": ["item.nam_viet_ld_ba_vi_van_linh_chi"], "nv_u_ld_bach_ma_cuu_diep_thao.webp": ["item.nam_viet_ld_bach_ma_cuu_diep_thao"], "nv_u_ld_chu_dang_ya_phuong_hoa.webp": ["item.nam_viet_ld_chu_dang_ya_phuong_hoa"], "nv_u_ld_con_lon_huyen_hai_qua.webp": ["item.nam_viet_ld_con_lon_huyen_hai_qua"], "nv_u_ld_cuu_long_thuy_thao.webp": ["item.nam_viet_ld_cuu_long_thuy_thao"], "nv_u_ld_dao_nguyen_phan_dao.webp": ["item.nam_viet_ld_dao_nguyen_phan_dao"], "nv_u_ld_dong_hai_tien_san_ho_chi.webp": ["item.nam_viet_ld_dong_hai_tien_san_ho_chi"], "nv_u_ld_dong_nai_kim_tu_qua.webp": ["item.nam_viet_ld_dong_nai_kim_tu_qua"], "nv_u_ld_hoang_lien_ngoc_chi.webp": ["item.nam_viet_ld_hoang_lien_ngoc_chi"], "nv_u_ld_hoang_sa_thien_nham_sam.webp": ["item.nam_viet_ld_hoang_sa_thien_nham_sam"], "nv_u_ld_hong_ha_long_tu_thao.webp": ["item.nam_viet_ld_hong_ha_long_tu_thao"], "nv_u_ld_hong_hoang_bat_tu_thao.webp": ["item.nam_viet_ld_hong_hoang_bat_tu_thao"], "nv_u_ld_huyen_bang_tien_tinh_thao.webp": ["item.nam_viet_ld_huyen_bang_tien_tinh_thao"], "nv_u_ld_huyen_linh_hoa_lien.webp": ["item.nam_viet_ld_huyen_linh_hoa_lien"], "nv_u_ld_huyet_ngoc_linh_chi.webp": ["item.nam_viet_ld_huyet_ngoc_linh_chi"], "nv_u_ld_lac_viet_thai_tue.webp": ["item.nam_viet_ld_lac_viet_thai_tue"], "nv_u_ld_nam_viet_long_mach_sam.webp": ["item.nam_viet_ld_nam_viet_long_mach_sam"], "nv_u_ld_ngoc_linh_thien_sam.webp": ["item.nam_viet_ld_ngoc_linh_thien_sam"], "nv_u_ld_tay_nguyen_co_thu_tam.webp": ["item.nam_viet_ld_tay_nguyen_co_thu_tam"], "nv_u_ld_thai_co_niet_ban_qua.webp": ["item.nam_viet_ld_thai_co_niet_ban_qua"], "nv_u_ld_thien_dao_ngo_dao_tra.webp": ["item.nam_viet_ld_thien_dao_ngo_dao_tra"], "nv_u_ld_thien_nam_linh_sam.webp": ["item.nam_viet_ld_thien_nam_linh_sam"], "nv_u_ld_thien_son_tuyet_ngoc_lien.webp": ["item.nam_viet_ld_thien_son_tuyet_ngoc_lien"], "nv_u_ld_truong_sa_hai_lien.webp": ["item.nam_viet_ld_truong_sa_hai_lien"], "nv_u_ld_tu_sam_ngan_nam.webp": ["item.nam_viet_ld_tu_sam_ngan_nam"], "nv_u_ld_u_minh_huyet_tram.webp": ["item.nam_viet_ld_u_minh_huyet_tram"], "nv_u_ld_u_minh_tien_de_linh_chi.webp": ["item.nam_viet_ld_u_minh_tien_de_linh_chi"], "nv_u_ds_thien_loi_thach_truong_son.webp": ["item.nam_viet_ds_thien_loi_thach_truong_son"], "nv_u_nl_bat_quai_huyen_hoang_thach.webp": ["item.nam_viet_nl_bat_quai_huyen_hoang_thach"], "nv_u_nl_bien_dong_han_ngoc.webp": ["item.nam_viet_nl_bien_dong_han_ngoc"], "nv_u_nl_chiem_thanh_huyet_kim.webp": ["item.nam_viet_nl_chiem_thanh_huyet_kim"], "nv_u_nl_cuu_long_thuy_tinh_khoang.webp": ["item.nam_viet_nl_cuu_long_thuy_tinh_khoang"], "nv_u_nl_cuu_u_tien_bang_tinh.webp": ["item.nam_viet_nl_cuu_u_tien_bang_tinh"], "nv_u_nl_dia_tam_duong_viem_tinh.webp": ["item.nam_viet_nl_dia_tam_duong_viem_tinh"], "nv_u_nl_dong_son_than_dong.webp": ["item.nam_viet_nl_dong_son_than_dong"], "nv_u_nl_hoang_sa_long_cot_thach.webp": ["item.nam_viet_nl_hoang_sa_long_cot_thach"], "nv_u_nl_hon_nguyen_tien_ngoc.webp": ["item.nam_viet_nl_hon_nguyen_tien_ngoc"], "nv_u_nl_hu_khong_huyen_thiet.webp": ["item.nam_viet_nl_hu_khong_huyen_thiet"], "nv_u_nl_khai_thien_than_thiet.webp": ["item.nam_viet_nl_khai_thien_than_thiet"], "nv_u_nl_loi_am_dong_moc.webp": ["item.nam_viet_nl_loi_am_dong_moc"], "nv_u_nl_ngoc_son_linh_luu_ly.webp": ["item.nam_viet_nl_ngoc_son_linh_luu_ly"], "nv_u_nl_phong_bao_chi_tinh.webp": ["item.nam_viet_nl_phong_bao_chi_tinh"], "nv_u_nl_phong_linh_thanh_sa.webp": ["item.nam_viet_nl_phong_linh_thanh_sa"], "nv_u_ld_kim_tuyen_huyet_thao.webp": ["item.nam_viet_ld_kim_tuyen_huyet_thao"], "nv_u_nl_phuong_hoang_kim_tinh_sa.webp": ["item.nam_viet_nl_phuong_hoang_kim_tinh_sa"], "nv_u_nl_tay_nguyen_xich_dong.webp": ["item.nam_viet_nl_tay_nguyen_xich_dong"], "nv_u_nl_thai_at_tinh_kim.webp": ["item.nam_viet_nl_thai_at_tinh_kim"], "nv_u_nl_thien_dao_van_thach.webp": ["item.nam_viet_nl_thien_dao_van_thach"], "nv_u_nl_thien_ha_ngan_ty.webp": ["item.nam_viet_nl_thien_ha_ngan_ty"], "nv_u_nl_thien_kiep_than_loi_thach.webp": ["item.nam_viet_nl_thien_kiep_than_loi_thach"], "nv_u_nl_thien_moc_than_tam.webp": ["item.nam_viet_nl_thien_moc_than_tam"], "nv_u_nl_thien_tinh_ngan_sa.webp": ["item.nam_viet_nl_thien_tinh_ngan_sa"], "nv_u_nl_tinh_khong_van_van_sa.webp": ["item.nam_viet_nl_tinh_khong_van_van_sa"], "nv_u_nl_truong_sa_ngoc_trai_co.webp": ["item.nam_viet_nl_truong_sa_ngoc_trai_co"], "nv_u_nl_truong_sinh_tien_moc.webp": ["item.nam_viet_nl_truong_sinh_tien_moc"], "nv_u_nl_u_minh_huyen_am_thach.webp": ["item.nam_viet_nl_u_minh_huyen_am_thach"], "nv_u_nl_van_ly_thanh_van_ngoc.webp": ["item.nam_viet_nl_van_ly_thanh_van_ngoc"], "nv_u_yeu_dan_6.webp": ["item.nam_viet_yeu_dan_6"], "nv_u_yeu_dan_7.webp": ["item.nam_viet_yeu_dan_7"], "nv_u_yeu_dan_8.webp": ["item.nam_viet_yeu_dan_8"], "nv_u_yt_bach_ma_hong_mao.webp": ["item.nam_viet_yt_bach_ma_hong_mao"], "nv_u_yt_bach_trach_linh_giac.webp": ["item.nam_viet_yt_bach_trach_linh_giac"], "nv_u_yt_bich_lan_mang_dam.webp": ["item.nam_viet_yt_bich_lan_mang_dam"], "nv_u_yt_chan_long_nghich_lan.webp": ["item.nam_viet_yt_chan_long_nghich_lan"], "nv_u_yt_chu_dang_ya_hoa_long_lan.webp": ["item.nam_viet_yt_chu_dang_ya_hoa_long_lan"], "nv_u_yt_cu_kinh_long_tu.webp": ["item.nam_viet_yt_cu_kinh_long_tu"], "nv_u_yt_cu_kinh_than_cot.webp": ["item.nam_viet_yt_cu_kinh_than_cot"], "nv_u_yt_cuu_vi_thien_ho_vinh_mao.webp": ["item.nam_viet_yt_cuu_vi_thien_ho_vinh_mao"], "nv_u_yt_ga_chin_cua_kim_cua.webp": ["item.nam_viet_yt_ga_chin_cua_kim_cua"], "nv_u_yt_hai_long_vuong_long_can.webp": ["item.nam_viet_yt_hai_long_vuong_long_can"], "nv_u_yt_hai_long_vuong_ngoc_chau.webp": ["item.nam_viet_yt_hai_long_vuong_ngoc_chau"], "nv_u_yt_hoa_long_nham_tinh.webp": ["item.nam_viet_yt_hoa_long_nham_tinh"], "nv_u_yt_hoa_xa_xich_lan.webp": ["item.nam_viet_yt_hoa_xa_xich_lan"], "nv_u_yt_hoang_sa_cu_tuoc_tuc.webp": ["item.nam_viet_yt_hoang_sa_cu_tuoc_tuc"], "nv_u_yt_hon_don_ma_nguu_giac.webp": ["item.nam_viet_yt_hon_don_ma_nguu_giac"], "nv_u_yt_kim_o_tan_vu.webp": ["item.nam_viet_yt_kim_o_tan_vu"], "nv_u_yt_ky_lan_thuy_ngoc_tinh.webp": ["item.nam_viet_yt_ky_lan_thuy_ngoc_tinh"], "nv_u_yt_liet_khong_ung_trao.webp": ["item.nam_viet_yt_liet_khong_ung_trao"], "nv_u_yt_mang_xa_doc_nang.webp": ["item.nam_viet_yt_mang_xa_doc_nang"], "nv_u_yt_moc_tinh_chi_le.webp": ["item.nam_viet_yt_moc_tinh_chi_le"], "nv_u_yt_ngoc_linh_da_nhan_cot.webp": ["item.nam_viet_yt_ngoc_linh_da_nhan_cot"], "nv_u_yt_ngu_doc_co_vuong_chau.webp": ["item.nam_viet_yt_ngu_doc_co_vuong_chau"], "nv_u_yt_phan_son_ho_vuong_cot.webp": ["item.nam_viet_yt_phan_son_ho_vuong_cot"], "nv_u_yt_phuong_hoang_lac_viet_chan_vu.webp": ["item.nam_viet_yt_phuong_hoang_lac_viet_chan_vu"], "nv_u_yt_phuong_hoang_niet_ban_huyet.webp": ["item.nam_viet_yt_phuong_hoang_niet_ban_huyet"], "nv_u_yt_thai_co_bang_tam_ti.webp": ["item.nam_viet_yt_thai_co_bang_tam_ti"], "nv_u_yt_than_quy_luc_thuy_giap.webp": ["item.nam_viet_yt_than_quy_luc_thuy_giap"], "nv_u_yt_thien_bang_vuong_tuc.webp": ["item.nam_viet_yt_thien_bang_vuong_tuc"], "nv_u_yt_thien_yeu_hoang_cot.webp": ["item.nam_viet_yt_thien_yeu_hoang_cot"], "nv_u_yt_than_quy_nguyen_linh_tinh.webp": ["item.nam_viet_yt_than_quy_nguyen_linh_tinh"], "nv_u_yt_thiet_giap_te_giac_giac.webp": ["item.nam_viet_yt_thiet_giap_te_giac_giac"], "nv_u_yt_thuong_luong_thuy_giac.webp": ["item.nam_viet_yt_thuong_luong_thuy_giac"], "nv_u_yt_truong_son_moc_tinh_hach.webp": ["item.nam_viet_yt_truong_son_moc_tinh_hach"], "nv_u_yt_u_minh_co_trung_xac.webp": ["item.nam_viet_yt_u_minh_co_trung_xac"], "nv_u_yt_voi_chin_nga_bach_ngoc.webp": ["item.nam_viet_yt_voi_chin_nga_bach_ngoc"], "nv_u_bm_cuu_long_dinh_thuy_chau_phuong.webp": ["item.nam_viet_bm_cuu_long_dinh_thuy_chau_phuong"], "nv_u_bm_dong_son_loi_co_phuong.webp": ["item.nam_viet_bm_dong_son_loi_co_phuong"], "nv_u_bm_hoa_lu_chinh_khi_kiem_phuong.webp": ["item.nam_viet_bm_hoa_lu_chinh_khi_kiem_phuong"], "nv_u_bm_hong_bang_than_dinh_phuong.webp": ["item.nam_viet_bm_hong_bang_than_dinh_phuong"], "nv_u_bm_hung_vuong_bat_quai_an_phuong.webp": ["item.nam_viet_bm_hung_vuong_bat_quai_an_phuong"], "nv_u_bm_lac_long_giao_kinh_phuong.webp": ["item.nam_viet_bm_lac_long_giao_kinh_phuong"], "nv_u_bm_lac_viet_cuu_chau_kiem_phuong.webp": ["item.nam_viet_bm_lac_viet_cuu_chau_kiem_phuong"], "nv_u_bm_linh_quy_tran_hai_an_phuong.webp": ["item.nam_viet_bm_linh_quy_tran_hai_an_phuong"], "nv_u_bm_phoi_huyet_ngoc_kiem_thai_phuong.webp": ["item.nam_viet_bm_phoi_huyet_ngoc_kiem_thai_phuong"], "nv_u_bm_phu_dong_thiet_tien_phuong.webp": ["item.nam_viet_bm_phu_dong_thiet_tien_phuong"], "nv_u_bm_tan_vien_bach_ngoc_but_phuong.webp": ["item.nam_viet_bm_tan_vien_bach_ngoc_but_phuong"], "nv_u_bm_thang_long_ngu_nhac_dinh_phuong.webp": ["item.nam_viet_bm_thang_long_ngu_nhac_dinh_phuong"], "nv_u_bm_thanh_long_truc_kiem_phuong.webp": ["item.nam_viet_bm_thanh_long_truc_kiem_phuong"], "nv_u_bm_van_xuan_huyen_bang_kiem_phuong.webp": ["item.nam_viet_bm_van_xuan_huyen_bang_kiem_phuong"], "nv_u_co_co_dan_phuong.webp": ["item.nam_viet_co_co_dan_phuong"], "nv_u_cuu_chuyen_tien_dan_phuong.webp": ["item.nam_viet_cuu_chuyen_tien_dan_phuong"], "nv_u_cuu_long_duong_mach_dan_phuong.webp": ["item.nam_viet_cuu_long_duong_mach_dan_phuong"], "nv_u_dp_bang_tam_tien_linh_dan.webp": ["item.nam_viet_dp_bang_tam_tien_linh_dan"], "nv_u_dp_bich_lan_hoa_doc_dan.webp": ["item.nam_viet_dp_bich_lan_hoa_doc_dan"], "nv_u_dp_boi_nguyen_dan_phuong.webp": ["item.nam_viet_dp_boi_nguyen_dan_phuong"], "nv_u_dp_chan_long_chien_thien_dan.webp": ["item.nam_viet_dp_chan_long_chien_thien_dan"], "nv_u_dp_chu_dang_ya_duong_viem_dan.webp": ["item.nam_viet_dp_chu_dang_ya_duong_viem_dan"], "nv_u_dp_con_lon_khi_van_dan.webp": ["item.nam_viet_dp_con_lon_khi_van_dan"], "nv_u_dp_cuu_chuyen_bat_tu_dan.webp": ["item.nam_viet_dp_cuu_chuyen_bat_tu_dan"], "nv_u_dp_cuu_tho_bat_lao_dan.webp": ["item.nam_viet_dp_cuu_tho_bat_lao_dan"], "nv_u_dp_dai_thua_tien_dan_phuong.webp": ["item.nam_viet_dp_dai_thua_tien_dan_phuong"], "nv_u_dp_dai_thua_tien_ngoc_dan.webp": ["item.nam_viet_dp_dai_thua_tien_ngoc_dan"], "nv_u_dp_dai_thua_vo_thuong_dan.webp": ["item.nam_viet_dp_dai_thua_vo_thuong_dan"], "nv_u_dp_hai_long_tai_sinh_dan.webp": ["item.nam_viet_dp_hai_long_tai_sinh_dan"], "nv_u_dp_hoa_long_diet_the_dan.webp": ["item.nam_viet_dp_hoa_long_diet_the_dan"], "nv_u_dp_hoa_xa_cuong_huyet_dan.webp": ["item.nam_viet_dp_hoa_xa_cuong_huyet_dan"], "nv_u_dp_hoan_hon_phuc_mach_dan.webp": ["item.nam_viet_dp_hoan_hon_phuc_mach_dan"], "nv_u_dp_hon_don_ma_than_dan.webp": ["item.nam_viet_dp_hon_don_ma_than_dan"], "nv_u_dp_hong_ha_long_mach_dan.webp": ["item.nam_viet_dp_hong_ha_long_mach_dan"], "nv_u_dp_hop_the_bao_dan_phuong.webp": ["item.nam_viet_dp_hop_the_bao_dan_phuong"], "nv_u_dp_hop_the_ngu_dao_dan.webp": ["item.nam_viet_dp_hop_the_ngu_dao_dan"], "nv_u_dp_hop_the_pha_gioi_than_dan.webp": ["item.nam_viet_dp_hop_the_pha_gioi_than_dan"], "nv_u_dp_hop_the_vien_man_dan.webp": ["item.nam_viet_dp_hop_the_vien_man_dan"], "nv_u_dp_hu_linh_dan_phuong.webp": ["item.nam_viet_dp_hu_linh_dan_phuong"], "nv_u_dp_khi_van_phuc_duyen_dan.webp": ["item.nam_viet_dp_khi_van_phuc_duyen_dan"], "nv_u_dp_kim_than_ho_the_dan.webp": ["item.nam_viet_dp_kim_than_ho_the_dan"], "nv_u_dp_kim_tu_bat_hoai_dan.webp": ["item.nam_viet_dp_kim_tu_bat_hoai_dan"], "nv_u_dp_ky_lan_thuy_duyen_dan.webp": ["item.nam_viet_dp_ky_lan_thuy_duyen_dan"], "nv_u_dp_loi_quang_chien_dan.webp": ["item.nam_viet_dp_loi_quang_chien_dan"], "nv_u_dp_luu_van_vo_anh_dan.webp": ["item.nam_viet_dp_luu_van_vo_anh_dan"], "nv_u_dp_luyen_hu_cuu_chuyen_hoi_huyet_dan.webp": ["item.nam_viet_dp_luyen_hu_cuu_chuyen_hoi_huyet_dan"], "nv_u_dp_luyen_hu_cuu_khi_dan.webp": ["item.nam_viet_dp_luyen_hu_cuu_khi_dan"], "nv_u_dp_pha_khong_dot_pha_dan.webp": ["item.nam_viet_dp_pha_khong_dot_pha_dan"], "nv_u_dp_tam_thanh_ho_tam_dan.webp": ["item.nam_viet_dp_tam_thanh_ho_tam_dan"], "nv_u_dp_thai_duong_chan_duong_dan.webp": ["item.nam_viet_dp_thai_duong_chan_duong_dan"], "nv_u_dp_thai_hu_tu_vi_dan.webp": ["item.nam_viet_dp_thai_hu_tu_vi_dan"], "nv_u_dp_thai_thuong_vo_cuc_dan.webp": ["item.nam_viet_dp_thai_thuong_vo_cuc_dan"], "nv_u_dp_thanh_tam_ngo_dao_dan_phuong.webp": ["item.nam_viet_dp_thanh_tam_ngo_dao_dan_phuong"], "nv_u_dp_thanh_van_than_phap_dan.webp": ["item.nam_viet_dp_thanh_van_than_phap_dan"], "nv_u_dp_that_son_than_thuc_dan.webp": ["item.nam_viet_dp_that_son_than_thuc_dan"], "nv_u_dp_thien_bang_phien_than_dan.webp": ["item.nam_viet_dp_thien_bang_phien_than_dan"], "nv_u_dp_thien_dao_ngo_chan_dan.webp": ["item.nam_viet_dp_thien_dao_ngo_chan_dan"], "nv_u_dp_thien_kiep_thanh_tien_dan.webp": ["item.nam_viet_dp_thien_kiep_thanh_tien_dan"], "nv_u_dp_thien_tinh_khai_tri_dan.webp": ["item.nam_viet_dp_thien_tinh_khai_tri_dan"], "nv_u_dp_thuong_luong_thuy_ngoc_dan.webp": ["item.nam_viet_dp_thuong_luong_thuy_ngoc_dan"], "nv_u_dp_tinh_hon_tram_dan_phuong.webp": ["item.nam_viet_dp_tinh_hon_tram_dan_phuong"], "nv_u_dp_tinh_tam_tru_ma_dao_dan.webp": ["item.nam_viet_dp_tinh_tam_tru_ma_dao_dan"], "nv_u_dp_truong_sinh_thao_dan_phuong.webp": ["item.nam_viet_dp_truong_sinh_thao_dan_phuong"], "nv_u_dp_truong_sinh_van_co_dan.webp": ["item.nam_viet_dp_truong_sinh_van_co_dan"], "nv_u_dp_truong_son_than_moc_dan.webp": ["item.nam_viet_dp_truong_son_than_moc_dan"], "nv_u_dp_tu_khi_an_than_dan.webp": ["item.nam_viet_dp_tu_khi_an_than_dan"], "nv_u_dp_tu_linh_pha_quan_dan_phuong.webp": ["item.nam_viet_dp_tu_linh_pha_quan_dan_phuong"], "nv_u_dp_u_minh_giai_doc_than_dan.webp": ["item.nam_viet_dp_u_minh_giai_doc_than_dan"], "nv_u_dp_u_minh_tien_de_than_dan.webp": ["item.nam_viet_dp_u_minh_tien_de_than_dan"], "nv_u_dp_van_tho_truc_cot_dan.webp": ["item.nam_viet_dp_van_tho_truc_cot_dan"], "nv_u_hoa_hu_dan_phuong.webp": ["item.nam_viet_hoa_hu_dan_phuong"], "nv_u_hoi_nguyen_tan_phuong.webp": ["item.nam_viet_hoi_nguyen_tan_phuong"], "nv_u_hong_linh_kiem_y_dan_phuong.webp": ["item.nam_viet_hong_linh_kiem_y_dan_phuong"], "nv_u_hop_dao_linh_dan_phuong.webp": ["item.nam_viet_hop_dao_linh_dan_phuong"], "nv_u_huyen_giap_cao_phuong.webp": ["item.nam_viet_huyen_giap_cao_phuong"], "nv_u_huyet_lien_tay_tuy_dan_phuong.webp": ["item.nam_viet_huyet_lien_tay_tuy_dan_phuong"], "nv_u_nam_hai_tinh_than_dan_phuong.webp": ["item.nam_viet_nam_hai_tinh_than_dan_phuong"], "nv_u_nghich_menh_dan_phuong.webp": ["item.nam_viet_nghich_menh_dan_phuong"], "nv_u_ngo_dao_thanh_tam_tra_phuong.webp": ["item.nam_viet_ngo_dao_thanh_tam_tra_phuong"], "nv_u_ngu_co_giai_chuong_hoan_phuong.webp": ["item.nam_viet_ngu_co_giai_chuong_hoan_phuong"], "nv_u_quan_luong_dan_phuong.webp": ["item.nam_viet_quan_luong_dan_phuong"], "nv_u_song_bo_hoan_phuong.webp": ["item.nam_viet_song_bo_hoan_phuong"], "nv_u_tan_vien_bo_khi_hoan_phuong.webp": ["item.nam_viet_tan_vien_bo_khi_hoan_phuong"], "nv_u_that_son_hoa_pham_hoan_phuong.webp": ["item.nam_viet_that_son_hoa_pham_hoan_phuong"], "nv_u_thiet_huyet_tan_phuong.webp": ["item.nam_viet_thiet_huyet_tan_phuong"], "nv_u_xa_dam_hoan_phuong.webp": ["item.nam_viet_xa_dam_hoan_phuong"], "nv_u_yen_tu_trieu_suong_dan_phuong.webp": ["item.nam_viet_yen_tu_trieu_suong_dan_phuong"], "nv_u_hu_khong_linh_chau.webp": ["item.nam_viet_hu_khong_linh_chau"]};
      const itemIconUrls = (tt.__nvItemIconUrls ??= Object.create(null));
      for (const [fn, ids] of Object.entries(ITEM_ICON_GROUPS)) {
        const url = typeof mod.assetUrl === 'function' ? mod.assetUrl(`img/vat/${fn}`) : '';
        if (!url) continue;
        for (const id of ids) {
          tt.assets.set('item', id, url);
          itemIconUrls[id] = url;
        }
      }
    }
    // end ITEM_ICON_GROUPS

    // 1c. Tích hợp icon vật phẩm Boss Hoàng Kim (item.nam_viet_hk_*)
    if (tt.assets?.set) {
      const hkIconUrls = (tt.__nvItemIconUrls ??= Object.create(null));
      const registerItemIconGroups = (groups) => {
        if (!groups || typeof groups !== 'object') return;
        for (const [fn, ids] of Object.entries(groups)) {
          if (!Array.isArray(ids)) continue;
          const url = typeof mod.assetUrl === 'function' ? mod.assetUrl(`img/vat/${fn}`) : '';
          if (!url) continue;
          for (const id of ids) {
            if (typeof id === 'string' && id.startsWith('item.nam_viet_hk_')) {
              tt.assets.set('item', id, url);
              hkIconUrls[id] = url;
            }
          }
        }
      };
      const HK_ITEM_ICON_GROUPS = {"nv_icon_005.webp": ["item.nam_viet_hk_pk_khi_cg5_b"], "nv_icon_004.webp": ["item.nam_viet_hk_pk_loi_phap_cg5_a"], "nv_icon_374.webp": ["item.nam_viet_hk_pk_loi_phap_cg6_a"], "nv_icon_130.webp": ["item.nam_viet_hk_cp_loi_phap_cg5_a", "item.nam_viet_hk_cp_loi_phap_cg6_a", "item.nam_viet_hk_cp_loi_phap_cg7_a", "item.nam_viet_hk_cp_loi_phap_cg8_a"], "nv_icon_090.webp": ["item.nam_viet_hk_cp_phu_cg5_a", "item.nam_viet_hk_cp_phu_cg6_a", "item.nam_viet_hk_cp_phu_cg7_a", "item.nam_viet_hk_cp_phu_cg8_a"], "nv_icon_000.webp": ["item.nam_viet_hk_pk_am_cg5_b"], "nv_icon_068.webp": ["item.nam_viet_hk_pk_am_cg6_b"]};
      registerItemIconGroups(HK_ITEM_ICON_GROUPS);
      const hkIconsUrl = typeof mod.assetUrl === 'function' ? mod.assetUrl('specs/hk_item_icons.json') : '';
      if (!Object.keys(HK_ITEM_ICON_GROUPS).length && typeof fetch === 'function' && hkIconsUrl) {
        fetch(hkIconsUrl)
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data) registerItemIconGroups(data);
          })
          .catch(() => {});
      }
    }


    // 2. Painters riêng cho 6 bí cảnh Nam Việt
    if (tt.mapgen?.setPainter) {
      // 2.1 Tản Viên Linh Động: đom đóm linh khí & mây trắng đỉnh núi
      tt.mapgen.setPainter('nam_viet_tan_vien', {
        ground(g, map) {
          g.fillStyle = 'rgba(72, 118, 84, 0.16)';
          for (const p of map.points(48)) {
            if (map.moisture(p.x, p.y) > 0.45) {
              g.beginPath();
              g.arc(p.x, p.y, 1.4 + p.r * 2.2, 0, Math.PI * 2);
              g.fill();
            }
          }
        },
        air(g, map) {
          g.save();
          for (const p of map.points(140)) {
            const pulse = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(map.time * 2.1 + p.r * 12.56));
            g.globalAlpha = pulse;
            g.fillStyle = p.r > 0.5 ? '#c6f68d' : '#f4e89c';
            g.beginPath();
            g.arc(p.x, p.y, 1.6 + p.r * 1.4, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = 'rgba(255, 252, 240, 0.22)';
          for (const f of map.fly(7, { speed: 12, angle: 12, sway: 8 })) {
            g.globalAlpha = 0.14 + f.r * 0.12;
            g.beginPath();
            g.ellipse(f.x, f.y, 26 + f.r * 24, 9 + f.r * 6, 0, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        },
      });

      // 2.2 Nam Hải Long Cung: san hô phát sáng & gợn sóng long cung
      tt.mapgen.setPainter('nam_viet_nam_hai', {
        ground(g, map) {
          for (const p of map.points(55)) {
            g.fillStyle = p.r > 0.65 ? 'rgba(220, 110, 128, 0.22)' : 'rgba(64, 178, 196, 0.20)';
            g.beginPath();
            g.arc(p.x, p.y, 1.5 + p.r * 2.5, 0, Math.PI * 2);
            g.fill();
          }
        },
        air(g, map) {
          g.save();
          g.strokeStyle = '#9ce4f0';
          g.lineWidth = 1.1;
          for (const p of map.points(180)) {
            const phase = (map.time * 0.8 + p.r * 4) % 1;
            g.globalAlpha = (1 - phase) * 0.35;
            g.beginPath();
            g.ellipse(p.x, p.y, 6 + phase * 18, 3 + phase * 8, 0, 0, Math.PI * 2);
            g.stroke();
          }
          g.fillStyle = '#d8f7ff';
          for (const f of map.fly(12, { speed: 18, angle: -88, sway: 10 })) {
            g.globalAlpha = 0.25 + f.r * 0.25;
            g.beginPath();
            g.arc(f.x, f.y, 1.5 + f.r * 2.0, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        },
      });

      // 2.3 Phong Nha Huyền Động: thạch nhũ khoáng mạch & linh quang hang động
      tt.mapgen.setPainter('nam_viet_phong_nha', {
        ground(g, map) {
          for (const p of map.points(60)) {
            g.fillStyle = p.r > 0.5 ? 'rgba(110, 185, 178, 0.20)' : 'rgba(72, 64, 54, 0.16)';
            g.beginPath();
            g.arc(p.x, p.y, 1.6 + p.r * 2.4, 0, Math.PI * 2);
            g.fill();
          }
        },
        air(g, map) {
          g.save();
          for (const p of map.points(160)) {
            const glow = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(map.time * 1.4 + p.r * 9.4));
            g.globalAlpha = glow;
            g.fillStyle = '#8de0d6';
            g.beginPath();
            g.arc(p.x, p.y, 1.5 + p.r * 1.8, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        },
      });

      // 2.4 Cổ Loa Mê Trận: phù văn Cổ Loa & trận nhãn linh quang
      tt.mapgen.setPainter('nam_viet_co_loa', {
        ground(g, map) {
          g.strokeStyle = 'rgba(122, 88, 44, 0.22)';
          g.lineWidth = 1;
          for (const p of map.points(85)) {
            const sz = 6 + p.r * 6;
            g.strokeRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
            if (p.r > 0.55) {
              g.beginPath();
              g.arc(p.x, p.y, sz * 0.72, 0, Math.PI * 2);
              g.stroke();
            }
          }
        },
        air(g, map) {
          g.save();
          g.strokeStyle = '#e2b154';
          g.lineWidth = 1.1;
          for (const p of map.points(190)) {
            const pulse = 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(map.time * 1.8 + p.r * 6.28));
            g.globalAlpha = pulse;
            const r = 5 + p.r * 5;
            g.beginPath();
            g.moveTo(p.x - r, p.y);
            g.lineTo(p.x, p.y - r);
            g.lineTo(p.x + r, p.y);
            g.lineTo(p.x, p.y + r);
            g.closePath();
            g.stroke();
          }
          g.restore();
        },
      });

      // 2.5 U Minh Độc Lâm: đầm lầy chướng khí & sương độc U Minh
      tt.mapgen.setPainter('nam_viet_u_minh', {
        ground(g, map) {
          for (const p of map.points(52)) {
            const n = map.noise(p.x / 220, p.y / 220);
            g.fillStyle = n > 0.52 ? 'rgba(112, 68, 132, 0.18)' : 'rgba(64, 96, 62, 0.18)';
            g.beginPath();
            g.arc(p.x, p.y, 2.5 + p.r * 4.5, 0, Math.PI * 2);
            g.fill();
          }
        },
        air(g, map) {
          g.save();
          for (const f of map.fly(11, { speed: 10, angle: 22, sway: 12 })) {
            g.globalAlpha = 0.14 + f.r * 0.12;
            g.fillStyle = f.r > 0.5 ? '#8d5ca8' : '#6fa874';
            g.beginPath();
            g.ellipse(f.x, f.y, 22 + f.r * 20, 10 + f.r * 8, 0, 0, Math.PI * 2);
            g.fill();
          }
          for (const p of map.points(180)) {
            g.globalAlpha = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(map.time * 2.4 + p.r * 10));
            g.fillStyle = p.r > 0.5 ? '#b37ee0' : '#8fd488';
            g.fillRect(p.x, p.y, 2.5, 2.5);
          }
          g.restore();
        },
      });

      // 2.6 Côn Lôn Hải Ngục: vết nứt cấm địa & lôi hải khí
      tt.mapgen.setPainter('nam_viet_con_lon', {
        ground(g, map) {
          g.strokeStyle = 'rgba(128, 46, 42, 0.22)';
          g.lineWidth = 1.2;
          for (const p of map.points(75)) {
            g.beginPath();
            g.moveTo(p.x - 5, p.y - 3);
            g.lineTo(p.x + p.r * 8, p.y + 4);
            g.stroke();
          }
        },
        air(g, map) {
          g.save();
          for (const f of map.fly(12, { speed: 24, angle: 16, sway: 14 })) {
            g.globalAlpha = 0.22 + f.r * 0.22;
            g.fillStyle = f.r > 0.6 ? '#e87a5a' : '#8ab6d6';
            g.beginPath();
            g.arc(f.x, f.y, 1.4 + f.r * 1.8, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        },
      });
      // 2.7 Ngọc Linh Linh Cung: bào tử sâm cổ phát sáng & sương núi Tây Nguyên
      tt.mapgen.setPainter('nam_viet_ngoc_linh', {
        ground(g, map) {
          for (const p of map.points(54)) {
            const n = map.noise(p.x / 190, p.y / 190);
            g.fillStyle = n > 0.5 ? 'rgba(64, 148, 96, 0.18)' : 'rgba(136, 178, 122, 0.16)';
            g.beginPath();
            g.arc(p.x, p.y, 1.8 + p.r * 3.0, 0, Math.PI * 2);
            g.fill();
          }
        },
        air(g, map) {
          g.save();
          for (const p of map.points(150)) {
            const glow = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(map.time * 1.9 + p.r * 11.2));
            g.globalAlpha = glow;
            g.fillStyle = p.r > 0.55 ? '#9cf2a8' : '#e2f59b';
            g.beginPath();
            g.arc(p.x, p.y, 1.4 + p.r * 1.5, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = 'rgba(226, 244, 232, 0.20)';
          for (const f of map.fly(8, { speed: 10, angle: 18, sway: 10 })) {
            g.globalAlpha = 0.14 + f.r * 0.12;
            g.beginPath();
            g.ellipse(f.x, f.y, 24 + f.r * 22, 9 + f.r * 7, 0, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        },
      });

      // 2.8 Thất Sơn Cổ Mộ: trận văn thất tinh cổ mộ & u linh quang
      tt.mapgen.setPainter('nam_viet_that_son', {
        ground(g, map) {
          g.strokeStyle = 'rgba(134, 114, 72, 0.22)';
          g.lineWidth = 1.1;
          for (const p of map.points(70)) {
            const r = 4 + p.r * 6;
            g.beginPath();
            g.arc(p.x, p.y, r, 0, Math.PI * 2);
            g.stroke();
          }
        },
        air(g, map) {
          g.save();
          for (const p of map.points(160)) {
            const pulse = 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(map.time * 1.5 + p.r * 8.4));
            g.globalAlpha = pulse;
            g.fillStyle = p.r > 0.6 ? '#e6c875' : '#9cb8c9';
            g.beginPath();
            g.arc(p.x, p.y, 1.4 + p.r * 1.6, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        },
      });
    }

    // 3. Chặn đột phá lên cảnh giới mở rộng (chỉ áp dụng cho người chơi, không chặn NPC)
    mod.modify('breakthroughBlock', ({ realmFrom, npc, value }) => {
      if (value) return value;
      if (npc || realmFrom < 5) return value;

      const nv = safeState(tt)?.run?.nhanVat;
      if (!nv) return value;

      const intent = tt.core['progress/intent']?.activeIntent?.(nv);
      const intentFull = Boolean(intent && intent.tier >= 4);

      if (realmFrom === 5) {
        const hasPearl = (nv.tuiDo?.['item.nam_viet_hu_khong_linh_chau'] ?? 0) > 0;
        return intentFull || hasPearl
          ? value
          : 'Cần Ý cảnh viên mãn hoặc Hư Không Linh Châu (tìm tại Phiên chợ Hoàng Sa, Nam Hải Long Cung hoặc Vấn Đạo Tam Kiếp) để bước vào Luyện Hư';
      }

      if (realmFrom === 6) {
        return intentFull
          ? value
          : 'Cần Ý cảnh viên mãn để dung hợp thiên địa vào Hợp Thể';
      }

      if (realmFrom === 7) {
        return intentFull
          ? value
          : 'Cần Ý cảnh viên mãn để cảm ngộ Đại Đạo bước vào Đại Thừa';
      }

      return value;
    });



    if (typeof mod.addAction === 'function') {
      mod.addAction('deduct_sea_fare', (ctx, args) => {
        const nv = ctx?.run?.nhanVat;
        const cost = Number(args?.ltCost ?? 0);
        if (nv && Number.isFinite(cost) && cost > 0) {
          nv.linhThach = Math.max(0, (nv.linhThach ?? 0) - cost);
        }
        return 'khong_tick';
      });
      mod.addAction('mark_realm_zone_done', (ctx, args) => {
        const rt = ctx?.run?.realmTrip;
        if (rt && Array.isArray(rt.zones)) {
          const z = rt.zones.find((x) => x && x.id === (args?.zoneId ?? rt.at));
          if (z) {
            z.done = true;
            if (rt.task && rt.task.zone === z.id && rt.task.kind === 'main') {
              rt.task.keep = false;
            }
          }
        }
        return 'khong_tick';
      });

      // =====================================================================
      // World Boss (Boss Hoàng Kim) - State & Actions
      // =====================================================================
      const MAX_ACTIVE_BOSSES = 3;

      const ensureWorldBossState = (run) => {
        if (!run) return null;
        run.modData ??= {};
        run.modData.nam_viet ??= {};
        if (!run.modData.nam_viet.worldBoss || typeof run.modData.nam_viet.worldBoss !== 'object') {
          run.modData.nam_viet.worldBoss = {
            
            activeBosses: [],
            bossCooldowns: {},
            nextSpawnYear: 0,
            nextRespawnYear: 0,
            defeatedCount: 0,
            lastAuraHit: -999,
          };
        }
        const wb = run.modData.nam_viet.worldBoss;
        if (!Array.isArray(wb.activeBosses)) {
          wb.activeBosses = wb.activeBoss ? [wb.activeBoss] : [];
        }
        if (!wb.bossCooldowns || typeof wb.bossCooldowns !== 'object') {
          wb.bossCooldowns = {};
        }
        if (typeof wb.nextSpawnYear !== 'number') {
          wb.nextSpawnYear = Number(wb.nextRespawnYear ?? 0);
        }
        return wb;
      };

      const syncPrimaryBoss = (wb) => {
        if (!wb) return;
        if (wb.activeBosses?.[0]) wb.activeBoss = wb.activeBosses[0]; else delete wb.activeBoss;
      };

      const pickWorldBossSpawn = (ctx, wb) => {
        const run = ctx?.run;
        const nv = run?.nhanVat;
        const world = getWorld(tt, ctx);
        const content = ctx?.content ?? tt.content;
        if (!run || !nv || !world?.slots || !content?.enemies || !content?.encounters) return null;

        const playerRealm = Math.max(0, Math.floor(nv.canhGioi ?? 0));
        const hasNamQuanPass = (nv.tuiDo?.['item.nam_viet_lenh_bai_nam_quan'] ?? 0) > 0;
        const minSeaRealm = Math.min(...SEA_ROUTE_RULES.map((r) => r.minRealm ?? 0));
        const canEnterNamHai = playerRealm >= minSeaRealm;

        const bossEnemies = [];
        for (const en of iterMap(content.enemies)) {
          if (!en || typeof en.id !== 'string') continue;
          const m = en.id.match(/^enemy\.nam_viet_hk_([a-z0-9_]+)_cg([5-8])$/);
          if (!m) continue;
          const pathKey = m[1];
          const cg = Number(en.canh_gioi ?? m[2]);
          const encId = content.encounters.has(`ev.nam_viet_hk_${pathKey}_cg${cg}`)
            ? `ev.nam_viet_hk_${pathKey}_cg${cg}`
            : (content.encounters.has(`ev.nam_viet_hk_${pathKey}`) ? `ev.nam_viet_hk_${pathKey}` : null);
          if (!encId) continue;
          const nowYear = Number(ctx.run?.nam ?? 0);
          const activeList = getActiveBosses(wb);
          if (activeList.some((b) => b.enemyId === en.id)) continue;
          if (Number(wb?.bossCooldowns?.[en.id] ?? 0) > nowYear) continue;
          bossEnemies.push({
            enemyId: en.id,
            encounterId: encId,
            ten: en.ten ?? en.id,
            canhGioi: cg,
            phai: pathKey,
            he: Array.isArray(en.he) ? en.he : (en.he ? [en.he] : ['vo_sac']),
          });
        }
        if (!bossEnemies.length) return null;

        const occupiedSlots = new Set(getActiveBosses(wb).map((b) => b.slotId));
        const validSlots = [];
        for (const sl of iterMap(world.slots)) {
          if (!sl || !sl.id || occupiedSlots.has(sl.id)) continue;
          const { dd } = getSlotAndPlace(world, sl.id, sl.dia_danh ?? sl.diaDanh);
          const cap = Number(dd?.cap_nen ?? sl.cap_nen ?? 0);
          if (!Number.isFinite(cap) || cap < 5.0) continue;

          const loai = dd?.loai ?? sl.loai;
          if (loai === 'gia_toc' || loai === 'kinh_do' || loai === 'tong_mon') continue;
          if (sl.id === 'slot.0007' && !hasNamQuanPass) continue;

          const theLuc = dd?.the_luc ?? sl.the_luc ?? '';
          const tho = dd?.tho ?? sl.tho ?? '';
          if ((theLuc === 'nam_hai' || tho === 'dong') && !canEnterNamHai) continue;

          const slotRealm = Math.max(5, Math.min(8, Math.round(cap)));
          const matchingBosses = bossEnemies.filter((b) => b.canhGioi === slotRealm);
          if (!matchingBosses.length) continue;

          validSlots.push({
            sl,
            dd,
            slotRealm,
            matchingBosses,
          });
        }
        if (!validSlots.length) return null;

        const prefMin = Math.max(5, playerRealm - 1);
        const prefMax = Math.min(8, playerRealm + 1);
        const weighted = validSlots.map((entry) => ({
          entry,
          weight: (entry.slotRealm >= prefMin && entry.slotRealm <= prefMax) ? 4 : 1,
        }));
        const totalWeight = weighted.reduce((acc, x) => acc + x.weight, 0);
        let roll = Math.random() * totalWeight;
        let chosen = weighted[0].entry;
        for (const item of weighted) {
          roll -= item.weight;
          if (roll <= 0) {
            chosen = item.entry;
            break;
          }
        }
        const boss = chosen.matchingBosses[Math.floor(Math.random() * chosen.matchingBosses.length)];
        const theLuc = chosen.dd?.the_luc ?? chosen.sl.the_luc ?? '';
        const vungTen = REGION_NAMES[theLuc]
          ?? world.quocGia?.get?.(theLuc)?.ten
          ?? '';
        return {
          ...boss,
          slotId: chosen.sl.id,
          diaDanhId: chosen.dd?.id ?? chosen.sl.dia_danh ?? chosen.sl.diaDanh ?? '',
          diaDanhTen: chosen.dd?.ten ?? chosen.sl.ten ?? chosen.sl.id,
          vungTen,
        };
      };

      const REGION_NAMES = {
        dai_viet: 'Đại Việt Cổ Quốc',
        hoan_thuan: 'Hoan Châu Thuận Hóa',
        tay_nguyen: 'Đại Ngàn Tây Nguyên',
        gia_dinh: 'Gia Định Cửu Long',
        nam_hai: 'Nam Hải Hải Đảo',
      };

      const BOSS_SPAWN_LORES = {
        "enemy.nam_viet_hk_kiem_cg5": "Kiếm khí rít gào xé toạc tầng mây — {ten} đã hiện thân tại {noi}.",
        "enemy.nam_viet_hk_kiem_cg6": "Một đạo kiếm ý cô tịch vắt ngang trời cao, {ten} vừa đặt chân tới {noi}.",
        "enemy.nam_viet_hk_kiem_cg7": "Muôn kiếm rung chuông đồng loạt hướng về {noi}, nơi {ten} vừa xuất thế.",
        "enemy.nam_viet_hk_kiem_cg8": "Ánh kiếm trảm long rạch ngang thiên địa! {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_the_cg5": "Mặt đất rung chuyển theo từng bước chân nặng tựa sơn nhạc — {ten} xuất hiện ở {noi}.",
        "enemy.nam_viet_hk_the_cg6": "Khí huyết cuồn cuộn như hồng thủy vỡ bờ, {ten} đang sừng sững tại {noi}.",
        "enemy.nam_viet_hk_the_cg7": "Cương khí phá không vang dội chín tầng mây, {ten} đã hiện thân tại {noi}.",
        "enemy.nam_viet_hk_the_cg8": "Thần uy thái cổ chấn động bát phương! {ten} vừa giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_phat_cg5": "Tiếng chuông cổ ngân vang giữa hư không, {ten} khoác kim thân hiện ra tại {noi}.",
        "enemy.nam_viet_hk_phat_cg6": "Bạch liên nở rộ giữa tầng mây, {ten} vừa hiển linh tại {noi}.",
        "enemy.nam_viet_hk_phat_cg7": "Phật quang phổ chiếu vạn dặm sơn hà, {ten} đang dừng bước nơi {noi}.",
        "enemy.nam_viet_hk_phat_cg8": "Phạm âm trầm hùng vang vọng thiên địa, {ten} đã hiện thân tại {noi}.",
        "enemy.nam_viet_hk_am_cg5": "Một khúc cầm tiêu thanh thoát làm dịu sóng dữ — {ten} vừa lộ diện tại {noi}.",
        "enemy.nam_viet_hk_am_cg6": "Tiếng địch sắt réo rắt xuyên thấu mây mù, {ten} đã hiện thân ở {noi}.",
        "enemy.nam_viet_hk_am_cg7": "Hồi cồng chiêng cổ vang lên làm rung chuyển linh mạch, {ten} xuất thế tại {noi}.",
        "enemy.nam_viet_hk_am_cg8": "Nguyệt huyền thanh âm cuốn lấy gió mây, {ten} vừa giáng lâm nơi {noi}.",
        "enemy.nam_viet_hk_nho_cg5": "Hạo nhiên chính khí ngưng tụ thành văn tự trên không, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_nho_cg6": "Mực thánh hóa rồng bay lượn giữa trời xanh, {ten} vừa xuất thế tại {noi}.",
        "enemy.nam_viet_hk_nho_cg7": "Thanh âm ngâm vịnh làm kinh động sơn linh thủy quái — {ten} đã tới {noi}.",
        "enemy.nam_viet_hk_nho_cg8": "Chính khí trường tồn rọi sáng non sông, {ten} vừa giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_am_sat_cg5": "Bóng tối bỗng đặc quánh lạnh lẽo sống lưng — {ten} đang ẩn hiện tại {noi}.",
        "enemy.nam_viet_hk_am_sat_cg6": "Một luồng hàn mang lặng lẽ lướt qua gió đêm, {ten} đã lần theo dấu vết tới {noi}.",
        "enemy.nam_viet_hk_am_sat_cg7": "Huyết ảnh thoáng hiện rồi tan vào hư vô, {ten} đang rình rập ở {noi}.",
        "enemy.nam_viet_hk_am_sat_cg8": "Không gian khẽ rạn nứt không một tiếng động — {ten} vừa giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_hoa_phap_cg5": "Ráng đỏ rực cháy cả một góc trời, {ten} mang theo liệt hỏa hiện thân tại {noi}.",
        "enemy.nam_viet_hk_hoa_phap_cg6": "Tiếng phượng minh vang vọng giữa biển lửa, {ten} vừa đáp xuống {noi}.",
        "enemy.nam_viet_hk_hoa_phap_cg7": "Dung nham cuồn cuộn như đánh thức địa mạch, {ten} đang hiện diện tại {noi}.",
        "enemy.nam_viet_hk_hoa_phap_cg8": "Vầng thái dương chân hỏa bừng sáng giữa ban ngày — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_loi_phap_cg5": "Sấm rền vang dội dù trời quang mây tạnh, {ten} đã xuất thế tại {noi}.",
        "enemy.nam_viet_hk_loi_phap_cg6": "Tử tiêu thần lôi giáng xuống mặt đất, {ten} vừa hiện thân ở {noi}.",
        "enemy.nam_viet_hk_loi_phap_cg7": "Thiên lôi cuồng nộ chấn động chín tầng mây, {ten} đang ngự tại {noi}.",
        "enemy.nam_viet_hk_loi_phap_cg8": "Lưới điện huyền sát phủ kín bầu trời — {ten} vừa giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_bang_phap_cg5": "Tuyết trắng bất ngờ rơi lất phất giữa tiết trời ấm áp, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_bang_phap_cg6": "Hàn khí thấu xương đông cứng cả dòng suối, {ten} vừa xuất thế nơi {noi}.",
        "enemy.nam_viet_hk_bang_phap_cg7": "Băng tinh kết thành hoa sen giữa không trung, {ten} đã giá lâm tới {noi}.",
        "enemy.nam_viet_hk_bang_phap_cg8": "Hơi lạnh thái cổ khiến vạn vật ngừng trệ — {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_kim_phap_cg5": "Tiếng trống đồng vang dội như hiệu lệnh xuất chinh, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_kim_phap_cg6": "Canh kim sát khí hóa thành bạch hổ gầm vang, {ten} vừa tới {noi}.",
        "enemy.nam_viet_hk_kim_phap_cg7": "Ánh kim loại lạnh lẽo phản chiếu giữa tầng mây, {ten} đã xuất thế tại {noi}.",
        "enemy.nam_viet_hk_kim_phap_cg8": "Vạn binh trong thiên hạ khẽ rung lên bần bật — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_moc_phap_cg5": "Cổ thụ nghìn năm đồng loạt đâm chồi nảy lộc, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_moc_phap_cg6": "Hương linh mộc thanh khiết lan tỏa khắp núi rừng, {ten} vừa lộ diện ở {noi}.",
        "enemy.nam_viet_hk_moc_phap_cg7": "Dây leo cổ xưa vươn mình quấn lấy mây mù, {ten} đã xuất thế tại {noi}.",
        "enemy.nam_viet_hk_moc_phap_cg8": "Sinh khí thái sơ cuồn cuộn tuôn trào — {ten} vừa giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_tho_phap_cg5": "Đá núi rúng động như có cự nhân xoay mình, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_tho_phap_cg6": "Địa mạch trầm ổn bỗng dâng trào linh khí, {ten} vừa đặt chân tới {noi}.",
        "enemy.nam_viet_hk_tho_phap_cg7": "Ngũ sắc thạch quang tỏa sáng từ lòng đất, {ten} đã xuất thế tại {noi}.",
        "enemy.nam_viet_hk_tho_phap_cg8": "Hoàng long khôn nguyên chấn động sơn hà — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_phong_phap_cg5": "Cuồng phong nổi lên cuốn phăng mây mù, {ten} đã hiện thân tại {noi}.",
        "enemy.nam_viet_hk_phong_phap_cg6": "Thanh vũ lướt gió nhẹ tựa lông hồng, {ten} vừa lộ diện nơi {noi}.",
        "enemy.nam_viet_hk_phong_phap_cg7": "Bát phương gió lớn tụ về một điểm, {ten} đang ngự tại {noi}.",
        "enemy.nam_viet_hk_phong_phap_cg8": "Cửu tiêu phong bạo gào thét giữa thiên địa — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_am_phap_cg5": "Sương đen lặng lẽ phủ xuống giữa ban ngày, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_am_phap_cg6": "Ánh trăng lạnh lẽo bỗng hóa thành màn đêm u tịch, {ten} vừa tới {noi}.",
        "enemy.nam_viet_hk_am_phap_cg7": "Nước sông Hoàng Tuyền như vọng tiếng rì rầm — {ten} đã xuất thế tại {noi}.",
        "enemy.nam_viet_hk_am_phap_cg8": "Hư vô nuốt chửng mọi ánh sáng xung quanh, {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_dan_cg5": "Dược hương nồng nàn tỏa khắp trăm dặm, {ten} mang lò đan hiện thân tại {noi}.",
        "enemy.nam_viet_hk_dan_cg6": "Ngàn thứ linh thảo cùng rung rinh hướng về {noi}, nơi {ten} vừa xuất thế.",
        "enemy.nam_viet_hk_dan_cg7": "Đan vân ngũ sắc kết tụ trên bầu trời — {ten} đang luyện đan tại {noi}.",
        "enemy.nam_viet_hk_dan_cg8": "Mùi tiên đan thoang thoảng làm người phàm ngộ đạo, {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_khi_cg5": "Tiếng búa rèn vang vọng từ nơi xa xăm, {ten} đã hiện thân tại {noi}.",
        "enemy.nam_viet_hk_khi_cg6": "Lửa lò bùng lên nhuộm đỏ chân trời, {ten} vừa xuất thế ở {noi}.",
        "enemy.nam_viet_hk_khi_cg7": "Bảo khí quang mang chói lòa xé rách mây mù, {ten} đang ngự tại {noi}.",
        "enemy.nam_viet_hk_khi_cg8": "Thần binh cổ đại cất tiếng ngân dài — {ten} vừa giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_phu_cg5": "Kim phù lơ lửng vẽ nên đạo văn trên không trung, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_phu_cg6": "Ánh chu sa rực sáng xua tan chướng khí, {ten} vừa đặt chân tới {noi}.",
        "enemy.nam_viet_hk_phu_cg7": "Muôn đạo linh phù xoay tròn hộ thể — {ten} đã xuất thế tại {noi}.",
        "enemy.nam_viet_hk_phu_cg8": "Thần phù huyền thiên trấn áp một phương trời, {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_tran_cg5": "Linh khí thiên địa bỗng xoay chuyển theo cửu cung, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_tran_cg6": "Bát quái hư ảnh hiện ra trên nền trời, {ten} vừa bố trận tại {noi}.",
        "enemy.nam_viet_hk_tran_cg7": "Sát trận cổ xưa lặng lẽ khởi động quanh {noi}, nơi {ten} vừa xuất thế.",
        "enemy.nam_viet_hk_tran_cg8": "Đồ trận âm dương bao trùm cả vạn dặm sơn hà — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_ngu_thu_cg5": "Muôn thú trong rừng sâu đồng loạt gầm vang bái phục — {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_ngu_thu_cg6": "Tiếng bạch tượng rống rung chuyển núi rừng, {ten} vừa xuất thế ở {noi}.",
        "enemy.nam_viet_hk_ngu_thu_cg7": "Huyền giao rẽ nước nổi sóng bạc đầu, {ten} đã dẫn bầy tới {noi}.",
        "enemy.nam_viet_hk_ngu_thu_cg8": "Vạn yêu hồng hoang tụ hội dưới một ngọn cờ — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_khoi_loi_cg5": "Tiếng bánh răng đồng xoay chuyển rợn người vang lên ở {noi} — {ten} đã tới.",
        "enemy.nam_viet_hk_khoi_loi_cg6": "Bóng dáng mộc ngẫu vô hồn lặng lẽ bước ra từ sương mù, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_khoi_loi_cg7": "Đạo binh đồng nhân rầm rập hành quân — {ten} vừa xuất thế tại {noi}.",
        "enemy.nam_viet_hk_khoi_loi_cg8": "Chiến khôi thượng cổ thức tỉnh sau giấc ngủ vạn năm, {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_ma_cg5": "Ma khí cuồn cuộn nhuộm đen chân trời, {ten} đã hiện thân tại {noi}.",
        "enemy.nam_viet_hk_ma_cg6": "Huyết sát ma phong thổi qua làm héo úa cỏ cây, {ten} vừa xuất thế ở {noi}.",
        "enemy.nam_viet_hk_ma_cg7": "Tiếng cười ngạo nghễ làm rúng động cả ma đạo — {ten} đang ngự tại {noi}.",
        "enemy.nam_viet_hk_ma_cg8": "Cửu u ma vân che kín nhật nguyệt! {ten} vừa giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_thi_cg5": "Mùi tử khí cổ mộ bốc lên nồng nặc, {ten} vừa trỗi dậy tại {noi}.",
        "enemy.nam_viet_hk_thi_cg6": "Bạch cốt lạnh lẽo va vào nhau lách cách trong gió đêm — {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_thi_cg7": "Thiết giáp cương thi bước ra từ lòng đất, {ten} đã xuất thế nơi {noi}.",
        "enemy.nam_viet_hk_thi_cg8": "Huyền âm thi khí phủ kín cả một vùng trời — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_quy_cg5": "Tiếng khóc than ai oán vọng lại từ cõi âm, {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_quy_cg6": "Quỷ hỏa lập lòe dẫn lối cho bóng trắng — {ten} vừa xuất thế ở {noi}.",
        "enemy.nam_viet_hk_quy_cg7": "Sổ sinh tử như khẽ rung lên báo hiệu hung tin, {ten} đã tới {noi}.",
        "enemy.nam_viet_hk_quy_cg8": "Bách quỷ dạ hành mở đường cho đế vương — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_doc_cg5": "Sương độc tím ngắt lặng lẽ lan tràn khắp {noi} — {ten} đã hiện thân.",
        "enemy.nam_viet_hk_doc_cg6": "Tiếng cổ trùng rít lên ghê rợn giữa rừng sâu, {ten} vừa xuất thế tại {noi}.",
        "enemy.nam_viet_hk_doc_cg7": "Chướng khí tụ thành hình hắc mãng khổng lồ, {ten} đang ẩn mình tại {noi}.",
        "enemy.nam_viet_hk_doc_cg8": "Vạn độc quy tông khiến chim bay không dám bén mảng — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_hop_hoan_cg5": "Cánh hoa đào rực rỡ bất ngờ rơi lả tả trong gió — {ten} hiện thân tại {noi}.",
        "enemy.nam_viet_hk_hop_hoan_cg6": "Hương phấn mê hoặc thoang thoảng làm say lòng người, {ten} vừa tới {noi}.",
        "enemy.nam_viet_hk_hop_hoan_cg7": "Ảo mộng hồng trần phủ xuống giữa ban ngày, {ten} đã xuất thế ở {noi}.",
        "enemy.nam_viet_hk_hop_hoan_cg8": "Cửu vĩ huyễn ảnh thấp thoáng giữa tầng mây — {ten} giáng lâm tại {noi}.",
        "enemy.nam_viet_hk_ma_huyet_cg5": "Mùi máu tanh nồng theo gió thổi tới, {ten} vừa hiện thân tại {noi}.",
        "enemy.nam_viet_hk_ma_huyet_cg6": "Huyết vụ đỏ thẫm cuộn trào như sóng biển, {ten} đã xuất thế ở {noi}.",
        "enemy.nam_viet_hk_ma_huyet_cg7": "Huyết trì sôi sục vang tiếng gào thét, {ten} đang ngự tại {noi}.",
        "enemy.nam_viet_hk_ma_huyet_cg8": "Ánh trăng hóa thành sắc máu rợn người — {ten} vừa giáng lâm tại {noi}."
};

      function formatBossSpawnText(picked) {
        const placeLabel = picked.vungTen
          ? `${picked.diaDanhTen} (vùng ${picked.vungTen})`
          : picked.diaDanhTen;
        const tpl = BOSS_SPAWN_LORES[picked.enemyId]
          || 'Thiên địa biến sắc, {ten} vừa hiện thân tại {noi}.';
        return tpl.replace(/\{ten\}/g, picked.ten).replace(/\{noi\}/g, placeLabel);
      }

      function appendPlayerJournal(run, text) {
        if (!run || !text) return;
        if (!Array.isArray(run.log)) run.log = [];
        const nam = Math.round(Number(run.nam ?? 0) * 10) / 10;
        const last = run.log[run.log.length - 1];
        if (last && last.nam === nam && last.text === text) return;
        run.log.push({ nam, text });
        if (run.log.length > 200) run.log.splice(0, run.log.length - 200);
      }

      const BOSS_TOAST_QUEUE = [];
      let bossToastActive = false;
      let bossToastTimer = null;

      function ensureBossToastStyle() {
        if (typeof document === 'undefined' || document.getElementById('nv-boss-toast-style')) return;
        const st = document.createElement('style');
        st.id = 'nv-boss-toast-style';
        st.textContent = `
          .nv-boss-toast {
            position: fixed;
            left: 50%;
            top: max(88px, calc(env(safe-area-inset-top, 0px) + 84px));
            transform: translateX(-50%);
            z-index: 940;
            width: max-content;
            max-width: min(440px, calc(100vw - 28px));
            padding: 9px 16px 10px;
            pointer-events: auto;
            cursor: pointer;
            box-shadow: 0 6px 20px rgba(40, 24, 10, 0.22);
            animation: nv-boss-toast-in 0.22s ease-out;
            text-align: center;
          }
          .nv-boss-toast-title {
            font-size: calc(11.5px * var(--co-chu, 1));
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            margin-bottom: 4px;
            padding-bottom: 3px;
            color: var(--vang-kim, #9a7322);
            background: linear-gradient(90deg, transparent, var(--vang-kim, #9a7322) 25%, var(--vang-kim, #9a7322) 75%, transparent) bottom center / 85% 1px no-repeat;
          }
          .nv-boss-toast.is-danger .nv-boss-toast-title {
            color: var(--chu-do, #7a1f1a);
            background: linear-gradient(90deg, transparent, var(--chu-do, #7a1f1a) 25%, var(--chu-do, #7a1f1a) 75%, transparent) bottom center / 85% 1px no-repeat;
          }
          .nv-boss-toast-body {
            font-size: calc(13px * var(--co-chu, 1));
            line-height: 1.45;
            color: var(--muc, #2b2b2b);
          }
          .hud-man-xac-nhan button {
            min-height: 36px;
          }
          @keyframes nv-boss-toast-in {
            from { opacity: 0; transform: translate(-50%, -8px); }
            to { opacity: 1; transform: translate(-50%, 0); }
          }
        `;
        document.head.appendChild(st);
      }

      function showNextBossToast() {
        if (typeof document === 'undefined' || !document.body) {
          bossToastActive = false;
          return;
        }
        const prev = document.getElementById('nv-boss-toast-box');
        if (prev) prev.remove();
        if (bossToastTimer) {
          clearTimeout(bossToastTimer);
          bossToastTimer = null;
        }
        const next = BOSS_TOAST_QUEUE.shift();
        if (!next) {
          bossToastActive = false;
          return;
        }
        bossToastActive = true;
        ensureBossToastStyle();
        const box = document.createElement('div');
        box.id = 'nv-boss-toast-box';
        box.className = 'hud-khung nv-boss-toast' + (next.tone === 'danger' ? ' is-danger' : '');
        box.setAttribute('role', 'status');

        const titleEl = document.createElement('div');
        titleEl.className = 'nv-boss-toast-title';
        titleEl.textContent = next.title || 'Hoàng Kim Thế Giới';
        const bodyEl = document.createElement('div');
        bodyEl.className = 'nv-boss-toast-body';
        bodyEl.textContent = next.body || '';

        box.appendChild(titleEl);
        box.appendChild(bodyEl);
        box.addEventListener('click', () => {
          showNextBossToast();
        });
        document.body.appendChild(box);
        bossToastTimer = setTimeout(() => {
          showNextBossToast();
        }, next.duration || 4500);
      }

      function showBossToast(title, body, tone = 'gold', duration = 4500) {
        if (typeof document === 'undefined') return;
        if (BOSS_TOAST_QUEUE.length >= 6) BOSS_TOAST_QUEUE.shift();
        BOSS_TOAST_QUEUE.push({ title, body, tone, duration });
        if (!bossToastActive) showNextBossToast();
      }

      mod.addAction('world_boss_tick', (ctx) => {
        const wb = ensureWorldBossState(ctx?.run);
        if (!wb) return 'khong_tick';
        const now = Number(ctx.run?.nam ?? 0);

        const kept = [];
        for (const b of getActiveBosses(wb)) {
          if (!b.inCombat && now >= Number(b.expiresAtYear ?? 0)) {
            const cd = now + 100 + Math.random() * 100;
            wb.bossCooldowns[b.enemyId] = cd;
            wb.nextRespawnYear = cd;
          } else {
            kept.push(b);
          }
        }
        wb.activeBosses = kept;

        if (wb.activeBosses.length < MAX_ACTIVE_BOSSES && now >= Number(wb.nextSpawnYear ?? 0)) {
          const picked = pickWorldBossSpawn(ctx, wb);
          if (picked) {
            const entry = {
              enemyId: picked.enemyId,
              encounterId: picked.encounterId,
              ten: picked.ten,
              canhGioi: picked.canhGioi,
              phai: picked.phai,
              he: picked.he,
              slotId: picked.slotId,
              diaDanhId: picked.diaDanhId,
              diaDanhTen: picked.diaDanhTen,
              vungTen: picked.vungTen || '',
              spawnYear: now,
              expiresAtYear: now + 2,
              notifiedPhase: 1,
              inCombat: false,
            };
            wb.activeBosses.push(entry);
            wb.nextSpawnYear = now + 2 + Math.random() * 3;
            const spawnMsg = formatBossSpawnText(picked);
            showBossToast('Hoàng Kim Xuất Thế', spawnMsg, 'gold', 5200);
            appendPlayerJournal(ctx.run, `[Hoàng Kim Xuất Thế] ${spawnMsg}`);
          }
        }
        syncPrimaryBoss(wb);
        return 'khong_tick';
      });

      mod.addAction('challenge_world_boss', (ctx, _args, helper) => {
        const wb = ensureWorldBossState(ctx?.run);
        const boss = getActiveBosses(wb).find((b) => b.slotId === ctx.run.viTri);
        if (!boss) return 'khong_tick';
        if (ctx.run.active || ctx.run.tran) return 'khong_tick';
        boss.inCombat = true;
        syncPrimaryBoss(wb);
        helper.openEncounter(boss.encounterId);
        return 'khong_tick';
      });

      mod.addAction('world_boss_combat_state', (ctx, args) => {
        const wb = ensureWorldBossState(ctx?.run);
        const list = getActiveBosses(wb);
        const boss = (args?.encounterId && list.find((b) => b.encounterId === args.encounterId))
          || list.find((b) => b.slotId === ctx?.run?.viTri)
          || list[0];
        if (!boss) return 'khong_tick';
        if (typeof args?.inCombat === 'boolean') {
          boss.inCombat = args.inCombat;
        }
        if (args?.victory) {
          const defeatedName = boss.ten;
          const defeatedId = boss.enemyId;
          const now = Number(ctx.run?.nam ?? 0);
          wb.activeBosses = list.filter((b) => b !== boss);
          wb.defeatedCount = (wb.defeatedCount ?? 0) + 1;
          const cd = now + 100 + Math.random() * 100;
          wb.bossCooldowns[defeatedId] = cd;
          wb.nextRespawnYear = cd;
          const winMsg = `Đã hạ gục ${defeatedName}!`;
          showBossToast('Trảm Sát Hoàng Kim', winMsg, 'gold', 4500);
          appendPlayerJournal(ctx.run, `[Trảm Sát Hoàng Kim] ${winMsg}`);
        }
        syncPrimaryBoss(wb);
        return 'khong_tick';
      });

      mod.addAction('world_boss_outer_warn', (ctx, args) => {
        const wb = ensureWorldBossState(ctx?.run);
        const list = getActiveBosses(wb);
        const boss = (args?.slotId && list.find((b) => b.slotId === args.slotId)) || list[0];
        if (!boss || (boss.notifiedPhase ?? 0) >= 2) return 'khong_tick';
        boss.notifiedPhase = 2;
        const warnPlace = boss.vungTen ? `${boss.diaDanhTen} (vùng ${boss.vungTen})` : boss.diaDanhTen;
        const warnMsg = `Sát khí của ${boss.ten} đang bao trùm quanh ${warnPlace}.`;
        showBossToast('Uy Áp Lân Cận', warnMsg, 'danger', 4500);
        appendPlayerJournal(ctx.run, `[Uy Áp Lân Cận] ${warnMsg}`);
        return 'khong_tick';
      });

      mod.addAction('world_boss_aura_hit', (ctx, args) => {
        const wb = ensureWorldBossState(ctx?.run);
        const list = getActiveBosses(wb);
        const boss = (args?.to && list.find((b) => b.slotId === args.to)) || list[0];
        const nv = ctx?.run?.nhanVat;
        if (!boss || !nv) return 'khong_tick';
        const now = Number(ctx.run?.nam ?? 0);
        if (Math.floor(now) === Math.floor(Number(wb.lastAuraHit ?? -999))) return 'khong_tick';

        wb.lastAuraHit = now;
        nv.thuongThe = Math.min(3, Math.max(nv.thuongThe ?? 0, 2));
        if (typeof nv.sinhLuc === 'number' && nv.sinhLuc > 0) {
          const maxHp = Number(nv.sinhLucToiDa ?? nv.sinhLuc);
          nv.sinhLuc = Math.max(Math.ceil(maxHp * 0.1), Math.floor(nv.sinhLuc * 0.5));
        } else if (typeof nv.khiHuyet === 'number' && nv.khiHuyet > 0) {
          const maxHp = Number(nv.khiHuyetToiDa ?? nv.khiHuyet);
          nv.khiHuyet = Math.max(Math.ceil(maxHp * 0.1), Math.floor(nv.khiHuyet * 0.5));
        }
        if (args?.from && args.from !== ctx.run.viTri) {
          ctx.run.viTri = args.from;
        }
        const phaiFlavor = boss.phai === 'ma'
          ? 'ma uy cuồng bạo'
          : (boss.phai === 'yeu' ? 'yêu khí ngút trời' : 'uy áp chí tôn');
        const msg = `Hừ Lạnh Uy Áp! ${boss.ten} phóng ra ${phaiFlavor}, đánh bật ngươi khỏi ${boss.diaDanhTen} (Trọng thương)!`;
        ctx.run.thongBao = msg;
        showBossToast('Hừ Lạnh Uy Áp', msg, 'danger', 5000);
        appendPlayerJournal(ctx.run, `[Hừ Lạnh Uy Áp] ${msg}`);
        return 'khong_tick';
      });
    }

    trackC.registerActions(mod);

    // Scale chỉ số Huyền Tháp Vô Tận theo tầng & archetype
    mod.modify('enemySheet', ({ enemy, value }) => {
      if (enemy !== 'enemy.nam_viet_huyen_thap_endless' || !value) return value;
      const st = safeState(tt);
      const ht = st?.run?.modData?.nam_viet?.huyenThap;
      if (!ht?.pendingFloor) return value;
      const fDef = generateTowerFloor(ht.pendingFloor);
      const scaleHp = fDef.arch.roleHp;
      const scaleSp = fDef.arch.roleSp;
      const scaleTd = fDef.arch.roleTd * fDef.tierMult.td * fDef.endlessTdThu;
      const scaleThu = fDef.arch.roleThu * fDef.tierMult.thu * fDef.endlessTdThu * fDef.cgGuardMult;
      const next = {
        ...value,
        maxHp: Math.max(1, Math.round((value.maxHp ?? 30) * scaleHp)),
        spellPower: Math.max(1, Math.round((value.spellPower ?? 4) * scaleSp)),
        speed: Math.max(1, Math.round((value.speed ?? 10) * scaleTd)),
        guard: Math.min(0.18, Math.max(0.05, Number(((value.guard ?? 0.15) * scaleThu).toFixed(4)))),
      };
      if (value.bodyPower !== undefined) {
        next.bodyPower = Math.max(1, Math.round(value.bodyPower * scaleSp));
      }
      return next;
    });

    // Chặn qua Ải Nam Quan (slot.0007) & kiểm tra điều kiện vượt biển (thuần khiết, không side-effect)
    mod.modify('travelBlock', ({ from, to, kind, value }) => {
      if (value) return value;
      const st = safeState(tt);
      const nv = st?.run?.nhanVat;
      if (!nv) return value;

      if (to === 'slot.0007' && (nv?.tuiDo?.['item.nam_viet_lenh_bai_nam_quan'] ?? 0) <= 0) {
        return kind === 'walk'
          ? { encounter: 'ev.nam_viet_linh_gac_nam_quan' }
          : 'Trận pháp không thể truyền tống thẳng qua Ải Nam Quan; cần có Lệnh Bài Nam Quan (hãy đi bộ tới cửa ải để đánh bại Thủ Vệ Ải Nam Quan nhận lệnh bài)';
      }

      const route = matchSeaRouteWith(tt, st, from, to);
      if (route) {
        if ((nv.canhGioi ?? 0) < route.minRealm) {
          const tenCg = getRealmName(tt, route.minRealm);
          return `Hải trình này cần đạt tối thiểu ${tenCg} mới vượt biển được.`;
        }
        if ((nv.linhThach ?? 0) < route.ltCost) {
          return `Không đủ ${route.ltCost} linh thạch để thuê thuyền vượt biển.`;
        }
      }
      return value;
    });

    // 4b. Hook placeActivities chuẩn 0.3.3 (dùng thuộc tính kind, không chặn ev.quy_thi / ev.di_hoa / co_tu_dong_phu)
    const NAM_VIET_GATES = [
      { id: 'ev.nam_viet_phong_nha_cua', theLuc: 'hoan_thuan', keys: ['phong_nha', 'ke_bang'], cap: 2, minCg: 1 },
      { id: 'ev.nam_viet_co_loa_cua', theLuc: 'dai_viet', keys: ['co_loa', 'thang_long', 'thien_long', 'ba_be', 'tam_dao', 'yen_tu'], cap: 3, minCg: 2 },
      { id: 'ev.nam_viet_tan_vien_cua', theLuc: 'dai_viet', keys: ['tan_vien', 'ba_vi', 'fansipan', 'hoang_lien', 'mu_cang'], cap: 3.5, minCg: 2 },
      { id: 'ev.nam_viet_u_minh_cua', theLuc: 'gia_dinh', keys: ['u_minh', 'tram_chim', 'ca_mau', 'dong_thap', 'can_gio'], cap: 4, minCg: 3 },
      { id: 'ev.nam_viet_ngoc_linh_cua', theLuc: 'tay_nguyen', keys: ['ngoc_linh', 'tay_nguyen', 'kon_tum', 'lang_biang', 'chu_yang'], cap: 5.5, minCg: 4 },
      { id: 'ev.nam_viet_ngu_hanh_son_cua', theLuc: 'hoan_thuan', keys: ['ngu_hanh_son', 'non_nuoc', 'hai_van', 'hoi_an'], cap: 6, minCg: 5 },
      { id: 'ev.nam_viet_that_son_cua', theLuc: 'gia_dinh', keys: ['that_son', 'bay_nui', 'nui_cam', 'an_giang', 'ha_tien'], cap: 6.5, minCg: 5 },
      { id: 'ev.nam_viet_nam_hai_cua', theLuc: 'nam_hai', keys: ['nam_hai', 'bien_dong', 'vinh_ha_long', 'cat_ba', 'phu_quoc', 'tho_chu'], cap: 6.5, minCg: 5 },
      { id: 'ev.nam_viet_bach_ma_cua', theLuc: 'hoan_thuan', keys: ['bach_ma', 'thua_thien', 'phu_xuan', 'hue'], cap: 7, minCg: 6 },
      { id: 'ev.nam_viet_con_lon_cua', theLuc: 'nam_hai', keys: ['con_lon', 'con_dao', 'dam_tre'], cap: 7, minCg: 6 },
      { id: 'ev.nam_viet_hoang_sa_cua', theLuc: 'nam_hai', keys: ['hoang_sa', 'ly_son'], cap: 6.8, minCg: 6 },
      { id: 'ev.nam_viet_truong_sa_cua', theLuc: 'nam_hai', keys: ['truong_sa', 'nam_yet', 'song_tu'], cap: 7.8, minCg: 7 },
      { id: 'ev.nam_viet_hoa_lu_co_mo_cua', theLuc: 'dai_viet', keys: ['hoa_lu'], cap: 3.5, minCg: 3 },
      { id: 'ev.nam_viet_rung_sac_u_minh_cua', theLuc: 'gia_dinh', keys: ['rung_sac'], cap: 4.5, minCg: 3 },
      { id: 'ev.nam_viet_lang_biang_tuyet_linh_cua', theLuc: 'tay_nguyen', keys: ['lang_biang'], cap: 6.5, minCg: 5 },
      { id: 'ev.nam_viet_hoang_sa_co_tran_cua', theLuc: 'nam_hai', keys: ['hoang_sa'], cap: 7.2, minCg: 6 },
    ];
    let nvGateByDiaDanh = null;
    const ensureGateByDiaDanh = (content) => {
      if (nvGateByDiaDanh) return nvGateByDiaDanh;
      const m = new Map();
      for (const g of NAM_VIET_GATES) {
        const enc = content?.encounters?.get?.(g.id);
        const reqDd = enc?.requires?.dia_danh;
        if (reqDd) m.set(reqDd, g);
      }
      nvGateByDiaDanh = m;
      return m;
    };
    const nvTooltipCache = new Map();
    let nvTooltipCacheSeed = null;

    mod.modify('itemUseBlock', ({ id, value }) => {
      if (value) return value;
      const tm = TRACK_C_CONFIG.treasureMap;
      const isTreasureItem = (tm.fragmentItemIds || []).includes(id)
        || (tm.regionalFragmentItemIds || []).includes(id)
        || (tm.validMapItemIds || []).includes(id);
      if (!isTreasureItem) return value;
      const run = safeState(tt)?.run;
      if (run?.active || run?.tran) {
        return 'Đang trong sự kiện hoặc giao chiến, không thể xem/khai quật bản đồ.';
      }
      return value;
    });

    mod.modify('placeActivities', ({ slot, list, value }) => {
      const arr = Array.isArray(value ?? list) ? [...(value ?? list)] : [];
      const content = tt.content;
      const st = safeState(tt);
      const world = getWorld(tt, st);
      if (!world || !content?.encounters || !slot) return arr;

      const info = typeof world.info === 'function' ? world.info(slot) : null;
      const { sl, dd } = getSlotAndPlace(world, slot, typeof info?.diaDanh === 'string' ? info.diaDanh : info?.diaDanh?.id);
      const ddId = sl?.dia_danh ?? sl?.diaDanh ?? dd?.id;
      const loai = dd?.loai ?? sl?.loai;

      const SETTLEMENT_KINDS = new Set(['kinh_do', 'thanh', 'tran', 'thon', 'phuong_thi']);
      if (loai && SETTLEMENT_KINDS.has(loai) && content.encounters.has('ev.nam_viet_muc_da_lao_nhan')) {
        const encMd = content.encounters.get('ev.nam_viet_muc_da_lao_nhan');
        if (encMd && encMd.nhom !== 'su_vu') encMd.nhom = 'su_vu';
        const filtered = arr.filter((a) => a?.id !== 'ev.nam_viet_muc_da_lao_nhan');
        arr.length = 0;
        arr.push({ id: 'ev.nam_viet_muc_da_lao_nhan', kind: 'tien_ich', group: 'su_vu' }, ...filtered);
      }
      if (
        (ddId === 'dd.cuu_trung_huyen_thap' || slot === 'slot.3696')
        && content.encounters.has('ev.nam_viet_cuu_trung_huyen_thap_vao')
        && !arr.some((a) => a?.id === 'ev.nam_viet_cuu_trung_huyen_thap_vao')
      ) {
        arr.push({ id: 'ev.nam_viet_cuu_trung_huyen_thap_vao', kind: 'tien_ich', group: 'tham_hiem' });
      }

      if (arr.some((a) => a && /^ev\.nam_viet_.*_cua$/.test(a.id))) return arr;
      const gateMap = ensureGateByDiaDanh(content);
      const hasExplicitDiaDanhGate = Boolean(ddId && gateMap.has(ddId));
      if (loai !== 'bi_canh' && !hasExplicitDiaDanhGate) return arr;
      const slotTheLuc = dd?.the_luc ?? sl?.the_luc ?? info?.theLuc ?? info?.quocGia ?? null;
      const candidates = NAM_VIET_GATES.filter((g) => {
        if (!content.encounters.has(g.id)) return false;
        const enc = content.encounters.get(g.id);
        const reqTheLuc = enc?.requires?.the_luc;
        if (slotTheLuc && reqTheLuc && reqTheLuc !== slotTheLuc) return false;
        return true;
      });
      const regionPool = slotTheLuc ? candidates.filter((g) => g.theLuc === slotTheLuc) : [];
      const pool = regionPool.length ? regionPool : (slotTheLuc ? [] : candidates);
      const keyStr = String(ddId ?? dd?.ten ?? '').toLowerCase();
      let picked = null;
      for (const g of candidates) {
        const enc = content.encounters.get(g.id);
        if (enc?.requires?.dia_danh && ddId && enc.requires.dia_danh === ddId) {
          picked = g;
          break;
        }
      }
      if (!picked) {
        for (const g of pool) {
          if (g.keys.some((k) => keyStr.includes(k))) {
            picked = g;
            break;
          }
        }
      }
      if (!picked && pool.length) {
        const cap = Number(dd?.cap_nen ?? sl?.cap_nen ?? info?.capNen ?? 3);
        let bestDiff = Infinity;
        for (const g of pool) {
          const diff = Math.abs(g.cap - cap);
          if (diff < bestDiff) {
            bestDiff = diff;
            picked = g;
          }
        }
      }
      if (picked) {
        const enc = content.encounters.get(picked.id);
        const cg = st?.run?.nhanVat?.canhGioi ?? 0;
        const gateObj = {
          id: picked.id,
          kind: enc?.tien_ich ? 'tien_ich' : 'su_kien',
          ...(enc?.tien_ich ? { group: enc.nhom ?? 'khac' } : {}),
          ...(cg < picked.minCg ? { lockedReason: `Cần đạt ${getRealmName(tt, picked.minCg)} mới mở được cửa bí cảnh này.` } : {}),
        };
        const oldGateIdx = arr.findIndex((a) => a && /_cua$/.test(a.id));
        if (oldGateIdx >= 0) {
          arr[oldGateIdx] = gateObj;
        } else {
          arr.push(gateObj);
        }
      }
      return arr;
    });

    // 5. QoL Hook: Giảm 15% thời gian/khoảng cách đi dọc vùng đồng bằng hoặc sông lớn
    mod.modify('travelDistance', ({ from, to, value }) => {
      if (typeof value !== 'number' || value <= 0) return value;
      try {
        const st = tt.state();
        const world = getWorld(tt, st);
        const { sl: sFrom, dd: dFrom } = getSlotAndPlace(world, from);
        const { sl: sTo, dd: dTo } = getSlotAndPlace(world, to);
        const fastKinds = new Set(['song', 'thanh', 'kinh_do', 'tran', 'thon', 'phuong_thi']);
        const isEasy = (sl, dd) => {
          if (!sl) return false;
          if (sl.tho === 'dong' || dd?.tho === 'dong') return false;
          const dh = sl.diaHinh ?? sl.dia_hinh;
          if (dh === 'hoang_nguyen' || dh === 'ho_nuoc') return true;
          const loai = dd?.loai ?? sl.loai;
          return fastKinds.has(loai);
        };
        if (isEasy(sFrom, dFrom) && isEasy(sTo, dTo)) {
          return value * 0.85;
        }
      } catch {
        // Giữ nguyên hàm thuần
      }
      return value;
    });

    // 6. QoL Hook: Tăng +15% tầm mở sương mù cho bản đồ 4.4x
    mod.modify('fogRadius', ({ value }) => {
      return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value * 1.15 : value;
    });

    // 7. Tooltip bản đồ: hiển thị tên vùng và cảnh giới khuyến nghị theo cap_nen
    mod.modify('mapTooltip', ({ slot, diaDanh, value }) => {
      const lines = Array.isArray(value) ? [...value] : [];
      try {
        const st = tt.state();
        const curSeed = st?.run?.seed ?? '';
        if (curSeed !== nvTooltipCacheSeed) {
          nvTooltipCacheSeed = curSeed;
          nvTooltipCache.clear();
        }
        const tipKey = `${slot ?? ''}|${typeof diaDanh === 'string' ? diaDanh : (diaDanh?.id ?? '')}`;
        if (nvTooltipCache.has(tipKey)) {
          const cached = nvTooltipCache.get(tipKey);
          for (const cl of cached) lines.push(cl);
          return lines;
        }
        const baseLen = lines.length;
        const world = getWorld(tt, st);
        const { sl, dd } = getSlotAndPlace(world, slot, diaDanh);
        const x = dd?.x ?? sl?.x;
        const y = dd?.y ?? sl?.y;
        const tho = dd?.tho ?? sl?.tho;
        const cap = dd?.cap_nen ?? sl?.cap_nen;
        let regionKey = dd?.the_luc ?? dd?.theLuc ?? dd?.vung ?? sl?.the_luc ?? sl?.theLuc ?? sl?.vung;
        if (!regionKey && slot && typeof world?.info === 'function') {
          try {
            regionKey = world.info(slot)?.quocGia;
          } catch {
            // Bỏ qua nếu slot chưa có info
          }
        }
        const region = getRegionName(x, y, tho, regionKey);

        if (typeof cap === 'number') {
          const realmName = getRealmName(tt, Math.round(cap));
          const extraLine = `Vùng: ${region} · Khuyến nghị: ${realmName} (Cấp nền ${cap.toFixed(1)})`;
          lines.push(extraLine);
          if (nvTooltipCache.size > 400) nvTooltipCache.clear();
          nvTooltipCache.set(tipKey, lines.slice(baseLen));
        } else {
          lines.push(`Vùng: ${region}`);
        }

        const wbBoss = getActiveBosses(st?.run?.modData?.nam_viet?.worldBoss).find(
          (b) => slot === b.slotId || (diaDanh && diaDanh === b.diaDanhId)
        );
        if (wbBoss) {
          lines.push(`★ Boss Hoàng Kim: ${wbBoss.ten}`);
        }
      } catch {
        // Giữ nguyên hàm thuần, không ném lỗi khi vẽ tooltip
      }
      return lines;
    });

    // 8. Nâng cấp Lưới Kinh Mạch cho cảnh giới mở rộng (CG 6 Luyện Hư, CG 7 Hợp Thể, CG 8 Đại Thừa)
    const MERIDIAN_OPEN_RATIO = { ha: 0.55, trung: 0.7, thuong: 0.85, hoan_my: 1 };
    const expandedKhuonCache = new Map();

    const expandKhuon = (base, tc) => {
      if (!base || !Array.isArray(base.vung)) return base;
      if (base.vung.some((v) => v >= 6)) return base;

      const cacheKey = tc?.id ?? base;
      const cached = expandedKhuonCache.get(cacheKey);
      if (cached && (cached.src === base || (typeof tc?.id === 'string' && cached.origRong === base.rong && cached.origCao === base.cao && cached.origDanDien === base.danDien))) return cached.val;

      const oldR = base.rong;
      const oldC = base.cao;
      const newR = oldR + 2;
      const newC = oldC + 2;
      const vung = new Array(newR * newC).fill(-1);
      const huyet = new Array(newR * newC).fill(false);

      for (let y = 0; y < oldC; y++) {
        for (let x = 0; x < oldR; x++) {
          const oIdx = y * oldR + x;
          const nIdx = (y + 1) * newR + (x + 1);
          vung[nIdx] = base.vung[oIdx];
          huyet[nIdx] = Boolean(base.huyet?.[oIdx]);
        }
      }

      const oldDx = base.danDien % oldR;
      const oldDy = Math.floor(base.danDien / oldR);
      const cdx = oldDx + 1;
      const cdy = oldDy + 1;
      const danDien = cdy * newR + cdx;

      const isOldValid = (nx, ny) => {
        const ox = nx - 1;
        const oy = ny - 1;
        return ox >= 0 && ox < oldR && oy >= 0 && oy < oldC && base.vung[oy * oldR + ox] >= 0;
      };

      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      const ring1 = [];
      const ring1Set = new Set();

      for (let ny = 0; ny < newC; ny++) {
        for (let nx = 0; nx < newR; nx++) {
          const nIdx = ny * newR + nx;
          if (vung[nIdx] >= 0) continue;
          if (dirs.some(([ddx, ddy]) => isOldValid(nx + ddx, ny + ddy))) {
            ring1.push([nx, ny, nIdx]);
            ring1Set.add(nIdx);
          }
        }
      }

      const ring2 = [];
      for (let ny = 1; ny < newC - 1; ny++) {
        for (let nx = 1; nx < newR - 1; nx++) {
          const nIdx = ny * newR + nx;
          if (vung[nIdx] >= 0 || ring1Set.has(nIdx)) continue;
          if (dirs.some(([ddx, ddy]) => ring1Set.has((ny + ddy) * newR + (nx + ddx)))) {
            ring2.push([nx, ny, nIdx]);
          }
        }
      }

      for (const [nx, ny, nIdx] of ring1) {
        const ax = Math.abs(nx - cdx);
        const ay = Math.abs(ny - cdy);
        if (ax <= 1 || ay <= 1) {
          vung[nIdx] = 6;
        } else if (Math.min(ax, ay) <= 2) {
          vung[nIdx] = 8;
        } else {
          vung[nIdx] = 7;
        }
      }

      for (const [, , nIdx] of ring2) {
        vung[nIdx] = 7;
      }

      // Đảm bảo mọi ô vùng 7 đều thông tới Đan Điền qua vùng <= 7 (tránh đảo cô lập ở ring2, vd: Tử Lôi thể)
      const bfsReach7 = () => {
        const seen = new Set([danDien]);
        const q = [danDien];
        while (q.length > 0) {
          const cur = q.shift();
          const cx = cur % newR, cy = Math.floor(cur / newR);
          for (const [ddx, ddy] of dirs) {
            const nx = cx + ddx, ny = cy + ddy;
            if (nx < 0 || ny < 0 || nx >= newR || ny >= newC) continue;
            const nIdx = ny * newR + nx;
            if (!seen.has(nIdx) && vung[nIdx] >= 0 && vung[nIdx] <= 7) {
              seen.add(nIdx);
              q.push(nIdx);
            }
          }
        }
        return seen;
      };
      for (let pass = 0; pass < 4; pass++) {
        const reached7 = bfsReach7();
        let changed = false;
        for (const [, , nIdx] of ring2) {
          if (vung[nIdx] !== 7 || reached7.has(nIdx)) continue;
          const comp = new Set([nIdx]);
          const cq = [nIdx];
          while (cq.length > 0) {
            const cur = cq.shift();
            const cx = cur % newR, cy = Math.floor(cur / newR);
            for (const [ddx, ddy] of dirs) {
              const ax = cx + ddx, ay = cy + ddy;
              if (ax < 0 || ay < 0 || ax >= newR || ay >= newC) continue;
              const aIdx = ay * newR + ax;
              if (!comp.has(aIdx) && vung[aIdx] >= 0 && vung[aIdx] <= 7) {
                comp.add(aIdx);
                cq.push(aIdx);
              }
            }
          }
          let bridge = null;
          for (const cIdx of comp) {
            const cx = cIdx % newR, cy = Math.floor(cIdx / newR);
            for (const [ddx, ddy] of dirs) {
              const bx = cx + ddx, by = cy + ddy;
              if (bx < 0 || by < 0 || bx >= newR || by >= newC) continue;
              const bIdx = by * newR + bx;
              if (vung[bIdx] !== 8) continue;
              const touchesReached = dirs.some(([ex, ey]) => {
                const tx = bx + ex, ty = by + ey;
                return tx >= 0 && ty >= 0 && tx < newR && ty < newC && reached7.has(ty * newR + tx);
              });
              if (touchesReached) { bridge = bIdx; break; }
            }
            if (bridge !== null) break;
          }
          if (bridge !== null) {
            vung[bridge] = 7;
            changed = true;
            break;
          } else {
            vung[nIdx] = 8;
            changed = true;
          }
        }
        if (!changed) break;
      }

      const expanded = {
        ...base,
        rong: newR,
        cao: newC,
        vung,
        huyet,
        danDien,
      };
      expandedKhuonCache.set(cacheKey, { src: base, origRong: oldR, origCao: oldC, origDanDien: base.danDien, val: expanded });
      return expanded;
    };

    const migrateKinhMachIfNeeded = (nv, khuon) => {
      const km = nv?.kinhMach;
      if (!km || !khuon || !Array.isArray(km.trangThai)) return false;
      if (km.trangThai.length >= khuon.vung.length) return false;

      const oldR = khuon.rong - 2;
      const oldC = khuon.cao - 2;
      if (oldR <= 0 || oldC <= 0 || km.trangThai.length !== oldR * oldC) return false;

      const mapIdx = (oIdx) => {
        const ox = oIdx % oldR;
        const oy = Math.floor(oIdx / oldR);
        return (oy + 1) * khuon.rong + (ox + 1);
      };

      const heList = Array.isArray(nv.linhCan?.he) && nv.linhCan.he.length ? nv.linhCan.he : ['vo_sac'];
      const pickMau = (nx, ny) => ((nx + ny) % 3 === 0 ? 'vo_sac' : heList[(nx * 7 + ny * 13) % heList.length]);

      const newTrangThai = new Array(khuon.vung.length);
      const newMau = new Array(khuon.vung.length);

      for (let ny = 0; ny < khuon.cao; ny++) {
        for (let nx = 0; nx < khuon.rong; nx++) {
          const nIdx = ny * khuon.rong + nx;
          const v = khuon.vung[nIdx];
          if (nx >= 1 && nx <= oldR && ny >= 1 && ny <= oldC) {
            const oIdx = (ny - 1) * oldR + (nx - 1);
            newTrangThai[nIdx] = km.trangThai[oIdx] ?? (v === 0 ? 'thong' : 'an');
            const oldM = km.mau?.[oIdx];
            if (v >= 6 && (!oldM || oldM === 'vo_sac')) {
              newMau[nIdx] = pickMau(nx, ny);
            } else {
              newMau[nIdx] = oldM ?? (v >= 0 ? pickMau(nx, ny) : 'vo_sac');
            }
          } else {
            newTrangThai[nIdx] = v === 0 ? 'thong' : 'an';
            newMau[nIdx] = v >= 0 ? pickMau(nx, ny) : 'vo_sac';
          }
        }
      }

      km.trangThai = newTrangThai;
      km.mau = newMau;
      if (Array.isArray(km.huyetGoc)) km.huyetGoc = km.huyetGoc.map(mapIdx);
      if (Array.isArray(km.huyetThem)) km.huyetThem = km.huyetThem.map(mapIdx);
      if (Array.isArray(km.manh)) {
        km.manh = km.manh.map((m) => ({
          ...m,
          x: (m.x ?? 0) + 1,
          y: (m.y ?? 0) + 1,
        }));
      }

      const cg = nv.canhGioi ?? 0;
      if (cg >= 6) {
        for (let i = 0; i < khuon.vung.length; i++) {
          const v = khuon.vung[i];
          if (v >= 6 && v <= cg && km.trangThai[i] === 'an') {
            const ratio = MERIDIAN_OPEN_RATIO[nv.phamChat?.[v] ?? 'trung'] ?? 0.7;
            km.trangThai[i] = Math.random() < ratio ? 'thong' : 'tac';
          }
        }
      }
      return true;
    };

    meridianHelper = { expandKhuon, migrateKinhMachIfNeeded };

    if (typeof mod.patch === 'function') {
      let khuonCuaCg = null;
      mod.patch('core/character/kinh_mach', 'khuonCua', (orig) => (content, nv) => {
        const prev = khuonCuaCg;
        khuonCuaCg = nv?.canhGioi ?? null;
        try {
          return orig(content, nv);
        } finally {
          khuonCuaCg = prev;
        }
      });

      mod.patch('core/character/kinh_mach', 'docKhuon', (orig) => (tc) => {
        const base = orig(tc);
        const cg = khuonCuaCg ?? safeState(tt)?.run?.nhanVat?.canhGioi ?? 0;
        if (cg < 6) return base;
        return expandKhuon(base, tc);
      });

      mod.patch('core/character/kinh_mach', 'vungMoToiDa', (orig) => (nv) => {
        const origVal = orig(nv);
        if (origVal < 0) return origVal;
        const cg = nv?.canhGioi ?? 0;
        if (cg >= 6) return Math.max(origVal, cg);
        return origVal;
      });
    }

    tt.on('breakthrough', (ev) => {
      if (!ev?.success) return;
      try {
        const st = tt.state();
        const nv = st.run?.nhanVat;
        const content = tt.content;
        if (!nv?.kinhMach || !content) return;
        const kmCore = tt.core?.['character/kinh_mach'];
        const tc = content.theChat?.get?.(nv.theChat);
        const khuon = kmCore?.khuonCua ? kmCore.khuonCua(content, nv) : tc ? kmCore?.docKhuon?.(tc) : null;
        if (!khuon) return;

        migrateKinhMachIfNeeded(nv, khuon);

        const realm = ev.realm ?? nv.canhGioi ?? 0;
        if (realm >= 6) {
          const grade = ev.grade ?? nv.phamChat?.[realm] ?? 'trung';
          const ratio = MERIDIAN_OPEN_RATIO[grade] ?? 0.7;
          const opened = [];
          for (let i = 0; i < khuon.vung.length; i++) {
            if (khuon.vung[i] === realm && nv.kinhMach.trangThai[i] === 'an') {
              nv.kinhMach.trangThai[i] = Math.random() < ratio ? 'thong' : 'tac';
              opened.push(i);
            }
          }
          if (grade === 'hoan_my' && opened.length > 0) {
            const huyetGocSet = new Set(nv.kinhMach.huyetGoc ?? []);
            const huyetThemSet = new Set(nv.kinhMach.huyetThem ?? []);
            const candidates = opened.filter(
              (idx) => !khuon.huyet?.[idx] && !huyetGocSet.has(idx) && !huyetThemSet.has(idx)
            );
            if (candidates.length > 0) {
              const pick = candidates[Math.floor(Math.random() * candidates.length)];
              (nv.kinhMach.huyetThem ??= []).push(pick);
            }
          }
        }
      } catch {
        // Không làm gián đoạn chuỗi đột phá
      }
    });

    mod.modify('extraMeridianSlots', ({ value }) => {
      const cg = safeState(tt)?.run?.nhanVat?.canhGioi ?? 0;
      if (cg >= 8) return value + 3;
      if (cg >= 6) return value + 2;
      return value;
    });

    setupBanMenhMoRong(mod, tt);
    setupNghichThienDiBao(mod, tt);
    setupUyApMoRong(mod, tt);
  },

  ready(tt, mod) {
    (tt.__nvTrackC ??= createTrackCSystems(tt)).registerRuntimeAndUI(mod);
    try { setupNhanGioiModTab(tt, mod); } catch (err) { console.warn('[nam_viet] setupNhanGioiModTab error:', err); }
    try { setupGiangHoWorldChat(tt, mod); } catch {}
    const dock = mod.ui.addDock({
      id: 'nam_viet_chau',
      title: 'Nam Việt Châu',
      mount(el, ttApi) {
        const draw = () => {
          const st = ttApi.state();
          const nv = st.run?.nhanVat;
          if (!nv) {
            el.textContent = 'Chưa nhập thế Nam Việt Châu';
            return;
          }

          const world = getWorld(ttApi, st);
          const slots = world?.slots;
          const curId = st.run?.viTri ?? nv.o ?? nv.slot ?? st.run?.slot;
          const { sl: curSl, dd: curDd } = getSlotAndPlace(world, curId);

          const cx = curDd?.x ?? curSl?.x;
          const cy = curDd?.y ?? curSl?.y;
          const cTho = curDd?.tho ?? curSl?.tho;
          let cRegionKey = curDd?.the_luc ?? curDd?.theLuc ?? curDd?.vung ?? curSl?.the_luc ?? curSl?.theLuc ?? curSl?.vung;
          if (!cRegionKey && curId && typeof world?.info === 'function') {
            try {
              cRegionKey = world.info(curId)?.quocGia;
            } catch {
              // Bỏ qua nếu slot chưa có info
            }
          }
          const region = getRegionName(cx, cy, cTho, cRegionKey);

          const cg = nv.canhGioi ?? 0;
          const realmLabel = getRealmName(tt, cg);

          let nearestSecret = null;
          if (typeof cx === 'number' && typeof cy === 'number' && slots) {
            let bestDist = Infinity;
            for (const sl of iterMap(slots)) {
              const { dd } = getSlotAndPlace(world, undefined, sl?.diaDanh ?? sl?.dia_danh);
              const loai = dd?.loai ?? sl?.loai;
              if (loai !== 'bi_canh') continue;
              const sx = dd?.x ?? sl?.x;
              const sy = dd?.y ?? sl?.y;
              if (typeof sx !== 'number' || typeof sy !== 'number') continue;
              const d = Math.hypot(sx - cx, sy - cy);
              if (d < bestDist) {
                bestDist = d;
                nearestSecret = {
                  ten: dd?.ten ?? sl?.ten ?? 'Bí cảnh',
                  dist: Math.round(d),
                  cap: dd?.cap_nen ?? sl?.cap_nen,
                };
              }
            }
          }

          const hasPass = (nv.tuiDo?.['item.nam_viet_lenh_bai_nam_quan'] ?? 0) > 0;
          const hasPearl = (nv.tuiDo?.['item.nam_viet_hu_khong_linh_chau'] ?? 0) > 0;

          const parts = [
            `Vùng: ${region}`,
            `${realmLabel} (CG ${cg})`,
            hasPass ? 'Có Lệnh Bài Nam Quan' : 'Chưa có Lệnh Bài Nam Quan',
          ];
          if (hasPearl) parts.push('Có Hư Không Linh Châu');
          if (nearestSecret) {
            const capTxt = typeof nearestSecret.cap === 'number' ? ` · Cấp ${nearestSecret.cap.toFixed(1)}` : '';
            parts.push(`Bí cảnh gần nhất: ${nearestSecret.ten} (${nearestSecret.dist} lý${capTxt})`);
          }
          el.textContent = parts.join(' · ');
        };
        draw();
        return ttApi.subscribe(draw);
      },
    });


    // 8. Lớp trang trí địa hình chính thức (/img/relief/*.webp) trên mapLayer
    if (mod.ui?.addSlot) {
      const RELIEF_POINTS = [{"x":1256,"y":1715,"p":"/img/relief/palace_pavilion-1.webp","w":35,"a":0.55},{"x":1535,"y":1880,"p":"/img/relief/palace_pagoda-1.webp","w":35,"a":0.5},{"x":785,"y":2987,"p":"/img/relief/old_stele-1.webp","w":26,"a":0.47},{"x":2003,"y":1855,"p":"/img/relief/floating_shrine-1.webp","w":33,"a":0.6},{"x":1952,"y":1827,"p":"/img/relief/old_stele-1.webp","w":35,"a":0.59},{"x":2372,"y":2921,"p":"/img/relief/dragon_turtle-1.webp","w":27,"a":0.46},{"x":2246,"y":2739,"p":"/img/relief/floating_shrine-1.webp","w":25,"a":0.51},{"x":836,"y":3194,"p":"/img/relief/palace_pavilion-1.webp","w":26,"a":0.55},{"x":2420,"y":2909,"p":"/img/relief/palace_pavilion-1.webp","w":28,"a":0.47},{"x":914,"y":677,"p":"/img/relief/buried_sword-1.webp","w":34,"a":0.46},{"x":1544,"y":2528,"p":"/img/relief/cloud_pavilion-1.webp","w":29,"a":0.56},{"x":674,"y":1004,"p":"/img/relief/dragon_pillar-1.webp","w":28,"a":0.47},{"x":2117,"y":2996,"p":"/img/relief/floating_shrine-1.webp","w":32,"a":0.54},{"x":2078,"y":3173,"p":"/img/relief/palace_pagoda-1.webp","w":28,"a":0.57},{"x":722,"y":896,"p":"/img/relief/stone_lion-1.webp","w":31,"a":0.48},{"x":1766,"y":2060,"p":"/img/relief/palace_pagoda-1.webp","w":25,"a":0.47},{"x":1244,"y":2621,"p":"/img/relief/arch_bridge-1.webp","w":33,"a":0.54},{"x":875,"y":2921,"p":"/img/relief/cloud_pavilion-1.webp","w":26,"a":0.55},{"x":1493,"y":470,"p":"/img/relief/arch_bridge-1.webp","w":34,"a":0.56},{"x":1427,"y":578,"p":"/img/relief/dragon_pillar-1.webp","w":31,"a":0.48},{"x":395,"y":251,"p":"/img/relief/palace_pavilion-1.webp","w":24,"a":0.56},{"x":1088,"y":1244,"p":"/img/relief/palace_pagoda-1.webp","w":31,"a":0.55},{"x":1592,"y":1871,"p":"/img/relief/bell_frame-1.webp","w":24,"a":0.48},{"x":962,"y":2780,"p":"/img/relief/old_stele-1.webp","w":29,"a":0.48},{"x":2057,"y":3236,"p":"/img/relief/bronze_cauldron-1.webp","w":33,"a":0.48},{"x":494,"y":182,"p":"/img/relief/arch_bridge-1.webp","w":28,"a":0.55},{"x":1118,"y":335,"p":"/img/relief/bone_scatter-1.webp","w":15,"a":0.43},{"x":1076,"y":374,"p":"/img/relief/scorched_rock-1.webp","w":21,"a":0.44},{"x":1508,"y":2351,"p":"/img/relief/dead_brambles-1.webp","w":16,"a":0.37},{"x":1484,"y":2312,"p":"/img/relief/dead_brambles-1.webp","w":19,"a":0.38},{"x":1322,"y":2477,"p":"/img/relief/dead_willow-1.webp","w":20,"a":0.47},{"x":1529,"y":2441,"p":"/img/relief/blood_reeds-1.webp","w":21,"a":0.47},{"x":824,"y":3296,"p":"/img/relief/deadTree-1.webp","w":17,"a":0.36},{"x":737,"y":3410,"p":"/img/relief/dead_brambles-1.webp","w":16,"a":0.38},{"x":869,"y":3455,"p":"/img/relief/scorched_rock-1.webp","w":19,"a":0.44},{"x":740,"y":3476,"p":"/img/relief/blood_reeds-1.webp","w":20,"a":0.46},{"x":746,"y":3392,"p":"/img/relief/bone_scatter-1.webp","w":21,"a":0.46},{"x":755,"y":3275,"p":"/img/relief/dead_brambles-1.webp","w":18,"a":0.43},{"x":743,"y":3440,"p":"/img/relief/bone_scatter-1.webp","w":16,"a":0.45},{"x":236,"y":185,"p":"/img/relief/hill-1.webp","w":24,"a":0.44},{"x":515,"y":257,"p":"/img/relief/hill-4.webp","w":27,"a":0.45},{"x":413,"y":326,"p":"/img/relief/hill-3.webp","w":36,"a":0.49},{"x":389,"y":233,"p":"/img/relief/cliff_falls-1.webp","w":37,"a":0.56},{"x":512,"y":188,"p":"/img/relief/rock_ridge-1.webp","w":42,"a":0.57},{"x":503,"y":275,"p":"/img/relief/mount-4.webp","w":30,"a":0.48},{"x":254,"y":182,"p":"/img/relief/hill-5.webp","w":22,"a":0.49},{"x":317,"y":392,"p":"/img/relief/mount-6.webp","w":37,"a":0.54},{"x":317,"y":209,"p":"/img/relief/hill-2.webp","w":28,"a":0.54},{"x":188,"y":260,"p":"/img/relief/karst_peak-1.webp","w":35,"a":0.44},{"x":464,"y":416,"p":"/img/relief/cliff_falls-1.webp","w":31,"a":0.44},{"x":560,"y":230,"p":"/img/relief/hill-3.webp","w":22,"a":0.49},{"x":374,"y":401,"p":"/img/relief/hill-1.webp","w":29,"a":0.52},{"x":407,"y":194,"p":"/img/relief/rock_pinnacle-1.webp","w":27,"a":0.59},{"x":908,"y":92,"p":"/img/relief/split_peak-1.webp","w":41,"a":0.55},{"x":737,"y":167,"p":"/img/relief/karst_peak-1.webp","w":38,"a":0.59},{"x":764,"y":101,"p":"/img/relief/mount-7.webp","w":29,"a":0.6},{"x":926,"y":119,"p":"/img/relief/karst_peak-1.webp","w":30,"a":0.5},{"x":908,"y":113,"p":"/img/relief/rock_pinnacle-1.webp","w":34,"a":0.6},{"x":986,"y":221,"p":"/img/relief/rock_pinnacle-1.webp","w":35,"a":0.44},{"x":809,"y":293,"p":"/img/relief/mount-6.webp","w":35,"a":0.54},{"x":641,"y":182,"p":"/img/relief/mount-5.webp","w":29,"a":0.54},{"x":884,"y":59,"p":"/img/relief/hill-2.webp","w":35,"a":0.51},{"x":608,"y":173,"p":"/img/relief/rock_pine-1.webp","w":32,"a":0.53},{"x":713,"y":161,"p":"/img/relief/rock_ridge-1.webp","w":29,"a":0.54},{"x":761,"y":329,"p":"/img/relief/mount-6.webp","w":44,"a":0.59},{"x":980,"y":140,"p":"/img/relief/hill-1.webp","w":24,"a":0.45},{"x":839,"y":56,"p":"/img/relief/cliff_falls-1.webp","w":41,"a":0.54},{"x":878,"y":299,"p":"/img/relief/mount-7.webp","w":31,"a":0.48},{"x":1223,"y":371,"p":"/img/relief/karst_pair-1.webp","w":34,"a":0.58},{"x":1244,"y":374,"p":"/img/relief/hill-2.webp","w":34,"a":0.51},{"x":632,"y":893,"p":"/img/relief/mount-5.webp","w":32,"a":0.44},{"x":653,"y":1022,"p":"/img/relief/mount-1.webp","w":28,"a":0.53},{"x":887,"y":941,"p":"/img/relief/karst_pair-1.webp","w":37,"a":0.53},{"x":707,"y":911,"p":"/img/relief/rock_pine-1.webp","w":28,"a":0.59},{"x":1154,"y":1547,"p":"/img/relief/hill-2.webp","w":23,"a":0.51},{"x":1094,"y":1556,"p":"/img/relief/mount-2.webp","w":34,"a":0.45},{"x":1124,"y":1601,"p":"/img/relief/hill-2.webp","w":28,"a":0.5},{"x":1127,"y":1274,"p":"/img/relief/hill-1.webp","w":28,"a":0.55},{"x":1106,"y":1253,"p":"/img/relief/karst_peak-1.webp","w":34,"a":0.42},{"x":1334,"y":1922,"p":"/img/relief/rock_pine-1.webp","w":34,"a":0.43},{"x":1334,"y":2321,"p":"/img/relief/split_peak-1.webp","w":34,"a":0.46},{"x":1634,"y":2174,"p":"/img/relief/hill-2.webp","w":32,"a":0.59},{"x":1292,"y":2234,"p":"/img/relief/hill-4.webp","w":29,"a":0.58},{"x":1556,"y":2543,"p":"/img/relief/hill-2.webp","w":29,"a":0.51},{"x":590,"y":182,"p":"/img/relief/bamboo-1.webp","w":20,"a":0.47},{"x":482,"y":191,"p":"/img/relief/plum_tree-1.webp","w":28,"a":0.52},{"x":407,"y":446,"p":"/img/relief/bamboo-1.webp","w":20,"a":0.53},{"x":407,"y":257,"p":"/img/relief/plum_tree-1.webp","w":22,"a":0.43},{"x":491,"y":290,"p":"/img/relief/bamboo-1.webp","w":28,"a":0.53},{"x":377,"y":242,"p":"/img/relief/old_pine-1.webp","w":23,"a":0.4},{"x":341,"y":458,"p":"/img/relief/plum_tree-1.webp","w":17,"a":0.39},{"x":395,"y":221,"p":"/img/relief/bamboo_grove-1.webp","w":20,"a":0.44},{"x":914,"y":125,"p":"/img/relief/plum_tree-1.webp","w":25,"a":0.41},{"x":1064,"y":149,"p":"/img/relief/plum_tree-1.webp","w":22,"a":0.5},{"x":779,"y":92,"p":"/img/relief/bamboo_grove-1.webp","w":18,"a":0.43},{"x":827,"y":62,"p":"/img/relief/conifer-1.webp","w":22,"a":0.39},{"x":1079,"y":161,"p":"/img/relief/bamboo-1.webp","w":18,"a":0.52},{"x":620,"y":179,"p":"/img/relief/old_pine-1.webp","w":24,"a":0.39},{"x":998,"y":233,"p":"/img/relief/conifer-1.webp","w":28,"a":0.44},{"x":665,"y":188,"p":"/img/relief/bamboo_grove-1.webp","w":28,"a":0.51},{"x":866,"y":44,"p":"/img/relief/old_pine-1.webp","w":16,"a":0.51},{"x":794,"y":290,"p":"/img/relief/conifer-1.webp","w":20,"a":0.38},{"x":851,"y":47,"p":"/img/relief/conifer-1.webp","w":25,"a":0.39},{"x":995,"y":137,"p":"/img/relief/bamboo_grove-1.webp","w":24,"a":0.42},{"x":893,"y":71,"p":"/img/relief/old_pine-1.webp","w":27,"a":0.38},{"x":776,"y":332,"p":"/img/relief/plum_tree-1.webp","w":25,"a":0.46},{"x":767,"y":317,"p":"/img/relief/conifer-1.webp","w":28,"a":0.49},{"x":1091,"y":155,"p":"/img/relief/bamboo-1.webp","w":27,"a":0.52},{"x":680,"y":218,"p":"/img/relief/conifer-1.webp","w":19,"a":0.54},{"x":1061,"y":398,"p":"/img/relief/plum_tree-1.webp","w":28,"a":0.49},{"x":1091,"y":374,"p":"/img/relief/old_pine-1.webp","w":16,"a":0.53},{"x":1340,"y":449,"p":"/img/relief/old_pine-1.webp","w":21,"a":0.45},{"x":908,"y":788,"p":"/img/relief/old_pine-1.webp","w":27,"a":0.45},{"x":614,"y":893,"p":"/img/relief/bamboo-1.webp","w":23,"a":0.39},{"x":665,"y":1016,"p":"/img/relief/conifer-1.webp","w":17,"a":0.44},{"x":803,"y":1190,"p":"/img/relief/conifer-1.webp","w":27,"a":0.52},{"x":713,"y":764,"p":"/img/relief/bamboo-1.webp","w":18,"a":0.54},{"x":719,"y":1124,"p":"/img/relief/plum_tree-1.webp","w":17,"a":0.53},{"x":803,"y":1163,"p":"/img/relief/bamboo_grove-1.webp","w":28,"a":0.54},{"x":743,"y":863,"p":"/img/relief/old_pine-1.webp","w":25,"a":0.42},{"x":1010,"y":1172,"p":"/img/relief/bamboo-1.webp","w":28,"a":0.42},{"x":1133,"y":1445,"p":"/img/relief/plum_tree-1.webp","w":16,"a":0.49},{"x":920,"y":1328,"p":"/img/relief/bamboo_grove-1.webp","w":28,"a":0.4},{"x":1148,"y":1559,"p":"/img/relief/plum_tree-1.webp","w":28,"a":0.52},{"x":944,"y":1382,"p":"/img/relief/bamboo-1.webp","w":21,"a":0.41},{"x":1313,"y":2114,"p":"/img/relief/bamboo_grove-1.webp","w":22,"a":0.39},{"x":1541,"y":1931,"p":"/img/relief/old_pine-1.webp","w":22,"a":0.42},{"x":1520,"y":1880,"p":"/img/relief/bamboo_grove-1.webp","w":27,"a":0.55},{"x":1337,"y":2552,"p":"/img/relief/plum_tree-1.webp","w":16,"a":0.39},{"x":1535,"y":2540,"p":"/img/relief/bamboo_grove-1.webp","w":28,"a":0.49},{"x":1550,"y":2516,"p":"/img/relief/old_pine-1.webp","w":28,"a":0.44},{"x":1598,"y":2177,"p":"/img/relief/conifer-1.webp","w":28,"a":0.49},{"x":1502,"y":2177,"p":"/img/relief/conifer-1.webp","w":16,"a":0.53},{"x":821,"y":3203,"p":"/img/relief/bamboo_grove-1.webp","w":28,"a":0.51},{"x":1049,"y":602,"p":"/img/relief/acacia-2.webp","w":16,"a":0.52},{"x":1241,"y":2636,"p":"/img/relief/cycad-1.webp","w":26,"a":0.47},{"x":1310,"y":2591,"p":"/img/relief/bamboo_grove-1.webp","w":26,"a":0.52},{"x":1136,"y":2942,"p":"/img/relief/cycad-1.webp","w":16,"a":0.39},{"x":1172,"y":2804,"p":"/img/relief/dead_willow-1.webp","w":19,"a":0.53},{"x":1244,"y":2837,"p":"/img/relief/dead_willow-1.webp","w":26,"a":0.5},{"x":1181,"y":2861,"p":"/img/relief/dead_willow-1.webp","w":17,"a":0.45},{"x":848,"y":3413,"p":"/img/relief/dead_willow-1.webp","w":17,"a":0.39},{"x":1061,"y":596,"p":"/img/relief/star_grass-2.webp","w":20,"a":0.37},{"x":731,"y":887,"p":"/img/relief/flower_bush-2.webp","w":16,"a":0.35},{"x":1148,"y":1673,"p":"/img/relief/star_grass-2.webp","w":13,"a":0.32},{"x":2153,"y":3065,"p":"/img/relief/wild_orchid-1.webp","w":14,"a":0.32},{"x":1382,"y":515,"p":"/img/relief/thorn_shrub-1.webp","w":17,"a":0.37},{"x":2108,"y":3023,"p":"/img/relief/lotus_stem-1.webp","w":14,"a":0.31},{"x":2096,"y":3008,"p":"/img/relief/swamp-1.webp","w":20,"a":0.28},{"x":1469,"y":2864,"p":"/img/relief/thorn_shrub-1.webp","w":14,"a":0.3},{"x":1583,"y":1862,"p":"/img/relief/dune-2.webp","w":17,"a":0.36},{"x":1430,"y":2846,"p":"/img/relief/lotus_stem-1.webp","w":17,"a":0.29},{"x":767,"y":539,"p":"/img/relief/star_grass-1.webp","w":14,"a":0.29},{"x":1652,"y":2819,"p":"/img/relief/flower_bush-1.webp","w":12,"a":0.31},{"x":2123,"y":2978,"p":"/img/relief/flower_bush-1.webp","w":12,"a":0.3},{"x":1997,"y":3179,"p":"/img/relief/flower_bush-1.webp","w":17,"a":0.28},{"x":2252,"y":1715,"p":"/img/relief/grass-1.webp","w":15,"a":0.41},{"x":1034,"y":2942,"p":"/img/relief/swamp-1.webp","w":18,"a":0.41},{"x":737,"y":3422,"p":"/img/relief/trampled_grass-1.webp","w":15,"a":0.35},{"x":740,"y":3488,"p":"/img/relief/giant_fern-1.webp","w":14,"a":0.28},{"x":1508,"y":2819,"p":"/img/relief/lotus_stem-1.webp","w":18,"a":0.36},{"x":998,"y":3161,"p":"/img/relief/swamp-1.webp","w":17,"a":0.38},{"x":1484,"y":473,"p":"/img/relief/star_grass-1.webp","w":14,"a":0.31},{"x":1604,"y":2105,"p":"/img/relief/star_grass-3.webp","w":12,"a":0.38},{"x":1463,"y":1730,"p":"/img/relief/grass-1.webp","w":18,"a":0.37},{"x":1448,"y":578,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.3},{"x":1415,"y":587,"p":"/img/relief/flower_bush-2.webp","w":15,"a":0.28},{"x":1094,"y":821,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.41},{"x":1100,"y":2729,"p":"/img/relief/grass-1.webp","w":18,"a":0.37},{"x":857,"y":3092,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.34},{"x":1442,"y":518,"p":"/img/relief/star_grass-2.webp","w":13,"a":0.33},{"x":863,"y":950,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.29},{"x":2201,"y":1733,"p":"/img/relief/giant_fern-1.webp","w":17,"a":0.3},{"x":2162,"y":1718,"p":"/img/relief/thorn_shrub-1.webp","w":12,"a":0.42},{"x":1682,"y":2471,"p":"/img/relief/grass-1.webp","w":20,"a":0.29},{"x":587,"y":905,"p":"/img/relief/flower_bush-1.webp","w":14,"a":0.41},{"x":971,"y":1106,"p":"/img/relief/thorn_shrub-1.webp","w":16,"a":0.32},{"x":1433,"y":518,"p":"/img/relief/thorn_shrub-1.webp","w":18,"a":0.35},{"x":1589,"y":1979,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.37},{"x":1400,"y":491,"p":"/img/relief/wild_orchid-1.webp","w":19,"a":0.29},{"x":1070,"y":806,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.3},{"x":395,"y":260,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.35},{"x":1052,"y":3197,"p":"/img/relief/flower_bush-2.webp","w":16,"a":0.35},{"x":830,"y":2921,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.37},{"x":335,"y":506,"p":"/img/relief/grass-1.webp","w":13,"a":0.29},{"x":2402,"y":2921,"p":"/img/relief/giant_fern-1.webp","w":13,"a":0.39},{"x":1457,"y":2153,"p":"/img/relief/wild_orchid-1.webp","w":12,"a":0.4},{"x":2243,"y":1721,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.34},{"x":980,"y":2759,"p":"/img/relief/flower_bush-1.webp","w":16,"a":0.29},{"x":617,"y":902,"p":"/img/relief/thorn_shrub-1.webp","w":16,"a":0.34},{"x":1127,"y":332,"p":"/img/relief/flower_bush-2.webp","w":17,"a":0.28},{"x":1217,"y":1655,"p":"/img/relief/flower_bush-1.webp","w":15,"a":0.42},{"x":782,"y":770,"p":"/img/relief/wild_orchid-1.webp","w":17,"a":0.35},{"x":1244,"y":2828,"p":"/img/relief/giant_fern-1.webp","w":17,"a":0.39},{"x":2261,"y":2990,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.38},{"x":2057,"y":3050,"p":"/img/relief/thorn_shrub-1.webp","w":19,"a":0.38},{"x":1022,"y":2723,"p":"/img/relief/trampled_grass-1.webp","w":13,"a":0.41},{"x":881,"y":467,"p":"/img/relief/trampled_grass-1.webp","w":13,"a":0.35},{"x":1130,"y":341,"p":"/img/relief/grass-1.webp","w":20,"a":0.32},{"x":1046,"y":806,"p":"/img/relief/flower_bush-2.webp","w":16,"a":0.39},{"x":2246,"y":1670,"p":"/img/relief/flower_bush-2.webp","w":13,"a":0.32},{"x":1979,"y":3155,"p":"/img/relief/swamp-2.webp","w":16,"a":0.36},{"x":2222,"y":1727,"p":"/img/relief/flower_bush-1.webp","w":19,"a":0.31},{"x":2042,"y":3077,"p":"/img/relief/wild_orchid-1.webp","w":15,"a":0.36},{"x":1913,"y":2636,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.31},{"x":503,"y":185,"p":"/img/relief/grass-1.webp","w":15,"a":0.29},{"x":1502,"y":458,"p":"/img/relief/grass-1.webp","w":12,"a":0.31},{"x":2177,"y":1637,"p":"/img/relief/flower_bush-2.webp","w":17,"a":0.4},{"x":1124,"y":482,"p":"/img/relief/grass-1.webp","w":20,"a":0.38},{"x":1130,"y":3257,"p":"/img/relief/swamp-1.webp","w":17,"a":0.35},{"x":995,"y":953,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.41},{"x":1898,"y":2630,"p":"/img/relief/thorn_shrub-1.webp","w":18,"a":0.36},{"x":1505,"y":470,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.4},{"x":842,"y":620,"p":"/img/relief/star_grass-1.webp","w":18,"a":0.33},{"x":353,"y":605,"p":"/img/relief/flower_bush-2.webp","w":19,"a":0.41},{"x":2126,"y":2987,"p":"/img/relief/grass-1.webp","w":18,"a":0.29},{"x":2249,"y":1745,"p":"/img/relief/flower_bush-1.webp","w":16,"a":0.33},{"x":446,"y":662,"p":"/img/relief/grass-1.webp","w":15,"a":0.36},{"x":899,"y":104,"p":"/img/relief/flower_bush-1.webp","w":19,"a":0.35},{"x":2192,"y":3053,"p":"/img/relief/flower_bush-1.webp","w":17,"a":0.38},{"x":584,"y":932,"p":"/img/relief/giant_fern-1.webp","w":12,"a":0.31},{"x":1442,"y":602,"p":"/img/relief/wild_orchid-1.webp","w":15,"a":0.41},{"x":1178,"y":176,"p":"/img/relief/grass-1.webp","w":15,"a":0.3},{"x":2060,"y":3221,"p":"/img/relief/swamp-1.webp","w":12,"a":0.29},{"x":1616,"y":2447,"p":"/img/relief/wild_orchid-1.webp","w":19,"a":0.31},{"x":2261,"y":1760,"p":"/img/relief/star_grass-2.webp","w":17,"a":0.34},{"x":1007,"y":2723,"p":"/img/relief/grass-1.webp","w":20,"a":0.34},{"x":398,"y":446,"p":"/img/relief/grass-1.webp","w":16,"a":0.33},{"x":656,"y":1085,"p":"/img/relief/thorn_shrub-1.webp","w":17,"a":0.35},{"x":1763,"y":2069,"p":"/img/relief/wild_orchid-1.webp","w":12,"a":0.37},{"x":974,"y":218,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.35},{"x":782,"y":104,"p":"/img/relief/wild_orchid-1.webp","w":18,"a":0.35},{"x":1319,"y":2015,"p":"/img/relief/trampled_grass-1.webp","w":18,"a":0.37},{"x":2393,"y":2921,"p":"/img/relief/grass-1.webp","w":13,"a":0.36},{"x":818,"y":3065,"p":"/img/relief/grass-1.webp","w":12,"a":0.36},{"x":2072,"y":3086,"p":"/img/relief/wild_orchid-1.webp","w":17,"a":0.39},{"x":1397,"y":602,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.42},{"x":602,"y":899,"p":"/img/relief/star_grass-1.webp","w":15,"a":0.32},{"x":2174,"y":1727,"p":"/img/relief/flower_bush-2.webp","w":16,"a":0.35},{"x":467,"y":671,"p":"/img/relief/star_grass-1.webp","w":16,"a":0.36},{"x":1160,"y":245,"p":"/img/relief/star_grass-2.webp","w":16,"a":0.38},{"x":2099,"y":3023,"p":"/img/relief/trampled_grass-1.webp","w":15,"a":0.39},{"x":1070,"y":2741,"p":"/img/relief/grass-1.webp","w":14,"a":0.4},{"x":1238,"y":1724,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.32},{"x":1142,"y":1106,"p":"/img/relief/grass-1.webp","w":19,"a":0.3},{"x":323,"y":527,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.3},{"x":1031,"y":2930,"p":"/img/relief/flower_bush-2.webp","w":20,"a":0.35},{"x":599,"y":179,"p":"/img/relief/flower_bush-2.webp","w":19,"a":0.37},{"x":1319,"y":617,"p":"/img/relief/flower_bush-1.webp","w":16,"a":0.4},{"x":1082,"y":812,"p":"/img/relief/flower_bush-1.webp","w":16,"a":0.41},{"x":1571,"y":2447,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.34},{"x":1451,"y":2279,"p":"/img/relief/star_grass-3.webp","w":17,"a":0.32},{"x":782,"y":1031,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.41},{"x":632,"y":179,"p":"/img/relief/thorn_shrub-1.webp","w":13,"a":0.33},{"x":1661,"y":2801,"p":"/img/relief/flower_bush-1.webp","w":15,"a":0.32},{"x":2087,"y":3182,"p":"/img/relief/thorn_shrub-1.webp","w":13,"a":0.31},{"x":2276,"y":1703,"p":"/img/relief/flower_bush-2.webp","w":12,"a":0.41},{"x":1517,"y":2594,"p":"/img/relief/flower_bush-2.webp","w":14,"a":0.32},{"x":548,"y":998,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.36},{"x":740,"y":878,"p":"/img/relief/thorn_shrub-1.webp","w":17,"a":0.3},{"x":1160,"y":1688,"p":"/img/relief/trampled_grass-1.webp","w":13,"a":0.29},{"x":2168,"y":1640,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.31},{"x":1049,"y":3032,"p":"/img/relief/swamp-2.webp","w":13,"a":0.39},{"x":1541,"y":1940,"p":"/img/relief/flower_bush-2.webp","w":18,"a":0.41},{"x":1511,"y":482,"p":"/img/relief/wild_orchid-1.webp","w":18,"a":0.38},{"x":404,"y":437,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.31},{"x":575,"y":959,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.34},{"x":1721,"y":2792,"p":"/img/relief/trampled_grass-1.webp","w":15,"a":0.4},{"x":1034,"y":2741,"p":"/img/relief/trampled_grass-1.webp","w":15,"a":0.28},{"x":347,"y":596,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.35},{"x":2252,"y":2978,"p":"/img/relief/lotus_stem-1.webp","w":20,"a":0.29},{"x":1550,"y":2825,"p":"/img/relief/grass-1.webp","w":18,"a":0.37},{"x":905,"y":683,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.42},{"x":905,"y":125,"p":"/img/relief/star_grass-1.webp","w":12,"a":0.38},{"x":2141,"y":2984,"p":"/img/relief/wild_orchid-1.webp","w":16,"a":0.36},{"x":1454,"y":587,"p":"/img/relief/star_grass-2.webp","w":17,"a":0.35},{"x":2033,"y":3185,"p":"/img/relief/swamp-2.webp","w":12,"a":0.39},{"x":896,"y":932,"p":"/img/relief/grass-1.webp","w":18,"a":0.39},{"x":1997,"y":3200,"p":"/img/relief/giant_fern-1.webp","w":20,"a":0.34},{"x":2150,"y":1700,"p":"/img/relief/star_grass-2.webp","w":16,"a":0.3},{"x":335,"y":575,"p":"/img/relief/grass-1.webp","w":16,"a":0.36},{"x":1010,"y":617,"p":"/img/relief/flower_bush-1.webp","w":12,"a":0.28},{"x":1487,"y":458,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.39},{"x":884,"y":68,"p":"/img/relief/giant_fern-1.webp","w":14,"a":0.42},{"x":656,"y":263,"p":"/img/relief/grass-1.webp","w":18,"a":0.39},{"x":809,"y":1223,"p":"/img/relief/star_grass-2.webp","w":20,"a":0.31},{"x":1592,"y":1889,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.35},{"x":1505,"y":521,"p":"/img/relief/flower_bush-2.webp","w":12,"a":0.32},{"x":2012,"y":3131,"p":"/img/relief/thorn_shrub-1.webp","w":13,"a":0.29},{"x":959,"y":296,"p":"/img/relief/giant_fern-1.webp","w":19,"a":0.41},{"x":2132,"y":3071,"p":"/img/relief/grass-1.webp","w":14,"a":0.38},{"x":1898,"y":2642,"p":"/img/relief/flower_bush-2.webp","w":12,"a":0.36},{"x":383,"y":629,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.4},{"x":1481,"y":2735,"p":"/img/relief/giant_fern-1.webp","w":12,"a":0.29},{"x":2147,"y":3083,"p":"/img/relief/star_grass-1.webp","w":12,"a":0.34},{"x":1643,"y":2174,"p":"/img/relief/star_grass-2.webp","w":20,"a":0.29},{"x":245,"y":185,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.33},{"x":1469,"y":2855,"p":"/img/relief/trampled_grass-1.webp","w":14,"a":0.3},{"x":674,"y":1016,"p":"/img/relief/thorn_shrub-1.webp","w":13,"a":0.32},{"x":926,"y":128,"p":"/img/relief/star_grass-2.webp","w":18,"a":0.33},{"x":2069,"y":3176,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.32},{"x":923,"y":683,"p":"/img/relief/flower_bush-2.webp","w":17,"a":0.4},{"x":2192,"y":1736,"p":"/img/relief/star_grass-1.webp","w":20,"a":0.39},{"x":785,"y":1103,"p":"/img/relief/flower_bush-1.webp","w":18,"a":0.38},{"x":410,"y":314,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.38},{"x":701,"y":647,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.36},{"x":1541,"y":1871,"p":"/img/relief/grass-1.webp","w":13,"a":0.28},{"x":683,"y":998,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.36},{"x":794,"y":3500,"p":"/img/relief/grass-1.webp","w":19,"a":0.29},{"x":2048,"y":3230,"p":"/img/relief/flower_bush-1.webp","w":19,"a":0.29},{"x":2045,"y":3242,"p":"/img/relief/grass-1.webp","w":17,"a":0.34},{"x":803,"y":515,"p":"/img/relief/thorn_shrub-1.webp","w":19,"a":0.36},{"x":764,"y":938,"p":"/img/relief/star_grass-2.webp","w":17,"a":0.3},{"x":389,"y":242,"p":"/img/relief/flower_bush-2.webp","w":16,"a":0.35},{"x":2012,"y":3188,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.39},{"x":1592,"y":1847,"p":"/img/relief/star_grass-3.webp","w":18,"a":0.36},{"x":1091,"y":1253,"p":"/img/relief/grass-1.webp","w":17,"a":0.38},{"x":1421,"y":602,"p":"/img/relief/trampled_grass-1.webp","w":17,"a":0.34},{"x":917,"y":107,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.34},{"x":1616,"y":2327,"p":"/img/relief/flower_bush-1.webp","w":16,"a":0.32},{"x":815,"y":3296,"p":"/img/relief/flower_bush-1.webp","w":19,"a":0.36},{"x":986,"y":230,"p":"/img/relief/grass-1.webp","w":20,"a":0.4},{"x":1043,"y":2726,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.41},{"x":827,"y":3191,"p":"/img/relief/flower_bush-1.webp","w":17,"a":0.38},{"x":752,"y":437,"p":"/img/relief/trampled_grass-1.webp","w":17,"a":0.28},{"x":2021,"y":3119,"p":"/img/relief/swamp-1.webp","w":16,"a":0.37},{"x":1988,"y":3146,"p":"/img/relief/thorn_shrub-1.webp","w":12,"a":0.42},{"x":1247,"y":1718,"p":"/img/relief/grass-1.webp","w":12,"a":0.34},{"x":1013,"y":665,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.29},{"x":890,"y":950,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.3},{"x":2156,"y":1652,"p":"/img/relief/thorn_shrub-1.webp","w":18,"a":0.34},{"x":2021,"y":3131,"p":"/img/relief/swamp-2.webp","w":17,"a":0.32},{"x":1409,"y":602,"p":"/img/relief/giant_fern-1.webp","w":13,"a":0.35},{"x":1637,"y":2165,"p":"/img/relief/star_grass-1.webp","w":15,"a":0.29},{"x":836,"y":587,"p":"/img/relief/star_grass-1.webp","w":18,"a":0.39},{"x":2237,"y":2993,"p":"/img/relief/grass-1.webp","w":15,"a":0.4},{"x":1055,"y":3206,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.37},{"x":1475,"y":2306,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.37},{"x":1511,"y":2339,"p":"/img/relief/star_grass-3.webp","w":13,"a":0.35},{"x":1166,"y":1406,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.31},{"x":2141,"y":3023,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.4},{"x":179,"y":266,"p":"/img/relief/star_grass-2.webp","w":16,"a":0.32},{"x":986,"y":212,"p":"/img/relief/star_grass-1.webp","w":13,"a":0.3},{"x":1604,"y":1883,"p":"/img/relief/thorn_shrub-1.webp","w":18,"a":0.29},{"x":2252,"y":2993,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.33},{"x":305,"y":206,"p":"/img/relief/grass-1.webp","w":14,"a":0.32},{"x":1379,"y":503,"p":"/img/relief/flower_bush-1.webp","w":14,"a":0.36},{"x":779,"y":542,"p":"/img/relief/flower_bush-2.webp","w":17,"a":0.3},{"x":1391,"y":494,"p":"/img/relief/giant_fern-1.webp","w":12,"a":0.31},{"x":1124,"y":1109,"p":"/img/relief/giant_fern-1.webp","w":13,"a":0.36},{"x":1208,"y":1700,"p":"/img/relief/giant_fern-1.webp","w":19,"a":0.31},{"x":923,"y":3110,"p":"/img/relief/star_grass-2.webp","w":19,"a":0.28},{"x":2303,"y":1700,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.32},{"x":779,"y":401,"p":"/img/relief/star_grass-1.webp","w":16,"a":0.41},{"x":962,"y":2801,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.28},{"x":2060,"y":3068,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.31},{"x":908,"y":779,"p":"/img/relief/wild_orchid-1.webp","w":20,"a":0.32},{"x":935,"y":2912,"p":"/img/relief/swamp-2.webp","w":18,"a":0.29},{"x":1103,"y":776,"p":"/img/relief/giant_fern-1.webp","w":15,"a":0.39},{"x":1013,"y":2903,"p":"/img/relief/giant_fern-1.webp","w":13,"a":0.33},{"x":2288,"y":1709,"p":"/img/relief/giant_fern-1.webp","w":15,"a":0.39},{"x":713,"y":3134,"p":"/img/relief/swamp-1.webp","w":13,"a":0.29},{"x":2057,"y":3089,"p":"/img/relief/flower_bush-2.webp","w":12,"a":0.4},{"x":1184,"y":1685,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.41},{"x":1994,"y":3191,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.4},{"x":2156,"y":2891,"p":"/img/relief/grass-1.webp","w":16,"a":0.39},{"x":1454,"y":2816,"p":"/img/relief/lotus_stem-1.webp","w":19,"a":0.35},{"x":746,"y":845,"p":"/img/relief/thorn_shrub-1.webp","w":19,"a":0.31},{"x":1601,"y":1850,"p":"/img/relief/burnt_grass-1.webp","w":20,"a":0.39},{"x":1253,"y":1682,"p":"/img/relief/giant_fern-1.webp","w":20,"a":0.39},{"x":1379,"y":491,"p":"/img/relief/star_grass-1.webp","w":16,"a":0.38},{"x":1274,"y":1760,"p":"/img/relief/star_grass-3.webp","w":18,"a":0.38},{"x":971,"y":2777,"p":"/img/relief/swamp-2.webp","w":12,"a":0.33},{"x":1034,"y":3086,"p":"/img/relief/swamp-1.webp","w":19,"a":0.31},{"x":632,"y":641,"p":"/img/relief/wild_orchid-1.webp","w":17,"a":0.28},{"x":884,"y":2918,"p":"/img/relief/grass-1.webp","w":15,"a":0.29},{"x":1250,"y":1727,"p":"/img/relief/burnt_grass-1.webp","w":15,"a":0.29},{"x":215,"y":227,"p":"/img/relief/wild_orchid-1.webp","w":15,"a":0.33},{"x":806,"y":1199,"p":"/img/relief/trampled_grass-1.webp","w":14,"a":0.37},{"x":302,"y":428,"p":"/img/relief/flower_bush-1.webp","w":14,"a":0.29},{"x":1142,"y":767,"p":"/img/relief/wild_orchid-1.webp","w":16,"a":0.3},{"x":2399,"y":2912,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.4},{"x":2366,"y":2906,"p":"/img/relief/swamp-2.webp","w":13,"a":0.37},{"x":965,"y":932,"p":"/img/relief/grass-1.webp","w":13,"a":0.29},{"x":1058,"y":137,"p":"/img/relief/star_grass-2.webp","w":18,"a":0.41},{"x":464,"y":407,"p":"/img/relief/flower_bush-2.webp","w":18,"a":0.3},{"x":701,"y":248,"p":"/img/relief/thorn_shrub-1.webp","w":17,"a":0.4},{"x":1406,"y":1688,"p":"/img/relief/grass-1.webp","w":17,"a":0.32},{"x":2123,"y":3008,"p":"/img/relief/flower_bush-2.webp","w":13,"a":0.28},{"x":962,"y":2792,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.29},{"x":1535,"y":2528,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.3},{"x":1397,"y":590,"p":"/img/relief/flower_bush-2.webp","w":14,"a":0.41},{"x":1433,"y":587,"p":"/img/relief/giant_fern-1.webp","w":20,"a":0.38},{"x":374,"y":623,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.38},{"x":782,"y":1040,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.35},{"x":2141,"y":3011,"p":"/img/relief/giant_fern-1.webp","w":12,"a":0.31},{"x":956,"y":3353,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.39},{"x":1151,"y":1682,"p":"/img/relief/flower_bush-2.webp","w":12,"a":0.34},{"x":1643,"y":2825,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.34},{"x":1460,"y":2279,"p":"/img/relief/wild_orchid-1.webp","w":16,"a":0.37},{"x":338,"y":584,"p":"/img/relief/thorn_shrub-1.webp","w":16,"a":0.32},{"x":812,"y":3206,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.3},{"x":704,"y":920,"p":"/img/relief/grass-1.webp","w":14,"a":0.31},{"x":1751,"y":2057,"p":"/img/relief/thorn_shrub-1.webp","w":14,"a":0.39},{"x":1499,"y":2828,"p":"/img/relief/grass-1.webp","w":14,"a":0.28},{"x":1685,"y":2849,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.4},{"x":2285,"y":1697,"p":"/img/relief/thorn_shrub-1.webp","w":19,"a":0.38},{"x":365,"y":602,"p":"/img/relief/star_grass-1.webp","w":20,"a":0.29},{"x":1430,"y":569,"p":"/img/relief/star_grass-1.webp","w":18,"a":0.38},{"x":956,"y":569,"p":"/img/relief/swamp-2.webp","w":20,"a":0.31},{"x":1220,"y":1718,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.34},{"x":2411,"y":2918,"p":"/img/relief/flower_bush-2.webp","w":20,"a":0.42},{"x":743,"y":158,"p":"/img/relief/star_grass-2.webp","w":17,"a":0.36},{"x":827,"y":866,"p":"/img/relief/star_grass-1.webp","w":14,"a":0.32},{"x":1520,"y":2822,"p":"/img/relief/grass-1.webp","w":16,"a":0.36},{"x":998,"y":3233,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.34},{"x":1748,"y":2069,"p":"/img/relief/giant_fern-1.webp","w":12,"a":0.41},{"x":1583,"y":2066,"p":"/img/relief/dune-2.webp","w":20,"a":0.42},{"x":746,"y":3401,"p":"/img/relief/flower_bush-2.webp","w":20,"a":0.4},{"x":2114,"y":3008,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.41},{"x":683,"y":1103,"p":"/img/relief/trampled_grass-1.webp","w":14,"a":0.29},{"x":1547,"y":1880,"p":"/img/relief/grass-1.webp","w":20,"a":0.33},{"x":1055,"y":848,"p":"/img/relief/flower_bush-2.webp","w":18,"a":0.37},{"x":1493,"y":2450,"p":"/img/relief/thorn_shrub-1.webp","w":18,"a":0.3},{"x":869,"y":272,"p":"/img/relief/star_grass-1.webp","w":20,"a":0.41},{"x":959,"y":791,"p":"/img/relief/star_grass-2.webp","w":20,"a":0.38},{"x":1055,"y":410,"p":"/img/relief/giant_fern-1.webp","w":19,"a":0.37},{"x":2270,"y":2933,"p":"/img/relief/swamp-2.webp","w":20,"a":0.3},{"x":791,"y":404,"p":"/img/relief/star_grass-1.webp","w":19,"a":0.4},{"x":2018,"y":3179,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.4},{"x":1994,"y":3128,"p":"/img/relief/lotus_stem-1.webp","w":16,"a":0.38},{"x":2129,"y":3029,"p":"/img/relief/swamp-2.webp","w":12,"a":0.3},{"x":665,"y":260,"p":"/img/relief/trampled_grass-1.webp","w":13,"a":0.39},{"x":992,"y":2894,"p":"/img/relief/swamp-1.webp","w":12,"a":0.36},{"x":1217,"y":380,"p":"/img/relief/giant_fern-1.webp","w":13,"a":0.38},{"x":179,"y":305,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.36},{"x":785,"y":3497,"p":"/img/relief/grass-1.webp","w":18,"a":0.3},{"x":809,"y":3362,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.32},{"x":1742,"y":1934,"p":"/img/relief/giant_fern-1.webp","w":12,"a":0.34},{"x":725,"y":905,"p":"/img/relief/thorn_shrub-1.webp","w":19,"a":0.38},{"x":953,"y":1082,"p":"/img/relief/giant_fern-1.webp","w":12,"a":0.4},{"x":1523,"y":449,"p":"/img/relief/thorn_shrub-1.webp","w":20,"a":0.36},{"x":1268,"y":1715,"p":"/img/relief/star_grass-1.webp","w":19,"a":0.36},{"x":317,"y":401,"p":"/img/relief/flower_bush-2.webp","w":17,"a":0.34},{"x":329,"y":494,"p":"/img/relief/thorn_shrub-1.webp","w":16,"a":0.3},{"x":584,"y":191,"p":"/img/relief/wild_orchid-1.webp","w":12,"a":0.29},{"x":2144,"y":3068,"p":"/img/relief/flower_bush-1.webp","w":18,"a":0.41},{"x":2117,"y":3023,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.41},{"x":1103,"y":1553,"p":"/img/relief/star_grass-1.webp","w":19,"a":0.36},{"x":1598,"y":1862,"p":"/img/relief/star_grass-3.webp","w":14,"a":0.39},{"x":761,"y":533,"p":"/img/relief/thorn_shrub-1.webp","w":20,"a":0.4},{"x":371,"y":410,"p":"/img/relief/star_grass-1.webp","w":16,"a":0.4},{"x":1442,"y":572,"p":"/img/relief/grass-1.webp","w":20,"a":0.32},{"x":1409,"y":593,"p":"/img/relief/flower_bush-2.webp","w":18,"a":0.4},{"x":623,"y":896,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.42},{"x":878,"y":947,"p":"/img/relief/star_grass-1.webp","w":16,"a":0.4},{"x":2210,"y":1730,"p":"/img/relief/thorn_shrub-1.webp","w":20,"a":0.32},{"x":2171,"y":1703,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.32},{"x":584,"y":914,"p":"/img/relief/star_grass-2.webp","w":20,"a":0.38},{"x":1523,"y":2450,"p":"/img/relief/thorn_shrub-1.webp","w":13,"a":0.38},{"x":332,"y":515,"p":"/img/relief/star_grass-2.webp","w":18,"a":0.41},{"x":2240,"y":1739,"p":"/img/relief/grass-1.webp","w":15,"a":0.3},{"x":1121,"y":326,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.41},{"x":1211,"y":1649,"p":"/img/relief/star_grass-2.webp","w":16,"a":0.35},{"x":2057,"y":3041,"p":"/img/relief/swamp-1.webp","w":12,"a":0.41},{"x":1034,"y":2723,"p":"/img/relief/lotus_stem-1.webp","w":13,"a":0.31},{"x":1058,"y":806,"p":"/img/relief/star_grass-1.webp","w":12,"a":0.42},{"x":2231,"y":1733,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.34},{"x":1907,"y":2627,"p":"/img/relief/flower_bush-2.webp","w":17,"a":0.4},{"x":1517,"y":455,"p":"/img/relief/giant_fern-1.webp","w":14,"a":0.29},{"x":1514,"y":467,"p":"/img/relief/wild_orchid-1.webp","w":16,"a":0.35},{"x":2135,"y":2993,"p":"/img/relief/swamp-2.webp","w":16,"a":0.33},{"x":2258,"y":1748,"p":"/img/relief/flower_bush-1.webp","w":12,"a":0.33},{"x":1175,"y":167,"p":"/img/relief/flower_bush-1.webp","w":15,"a":0.34},{"x":2066,"y":3230,"p":"/img/relief/trampled_grass-1.webp","w":13,"a":0.36},{"x":1016,"y":2729,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.4},{"x":2063,"y":3080,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.3},{"x":1145,"y":1115,"p":"/img/relief/grass-1.webp","w":15,"a":0.4},{"x":770,"y":326,"p":"/img/relief/star_grass-2.webp","w":19,"a":0.3},{"x":2264,"y":1706,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.31},{"x":2144,"y":2999,"p":"/img/relief/swamp-1.webp","w":15,"a":0.41},{"x":1445,"y":590,"p":"/img/relief/star_grass-2.webp","w":13,"a":0.35},{"x":2159,"y":1709,"p":"/img/relief/thorn_shrub-1.webp","w":12,"a":0.32},{"x":1646,"y":2165,"p":"/img/relief/dune-2.webp","w":18,"a":0.3},{"x":2363,"y":2921,"p":"/img/relief/thorn_shrub-1.webp","w":15,"a":0.42},{"x":665,"y":1004,"p":"/img/relief/star_grass-2.webp","w":18,"a":0.36},{"x":986,"y":134,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.31},{"x":2117,"y":2984,"p":"/img/relief/swamp-1.webp","w":16,"a":0.29},{"x":383,"y":248,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.29},{"x":2006,"y":3194,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.37},{"x":830,"y":3302,"p":"/img/relief/flower_bush-2.webp","w":15,"a":0.33},{"x":971,"y":134,"p":"/img/relief/flower_bush-1.webp","w":16,"a":0.28},{"x":1430,"y":602,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.37},{"x":911,"y":101,"p":"/img/relief/giant_fern-1.webp","w":19,"a":0.37},{"x":1091,"y":2720,"p":"/img/relief/flower_bush-2.webp","w":14,"a":0.3},{"x":1043,"y":2735,"p":"/img/relief/flower_bush-2.webp","w":14,"a":0.29},{"x":1256,"y":1706,"p":"/img/relief/star_grass-2.webp","w":13,"a":0.39},{"x":1004,"y":662,"p":"/img/relief/giant_fern-1.webp","w":16,"a":0.37},{"x":1139,"y":2933,"p":"/img/relief/grass-1.webp","w":19,"a":0.31},{"x":509,"y":269,"p":"/img/relief/star_grass-2.webp","w":17,"a":0.39},{"x":896,"y":941,"p":"/img/relief/thorn_shrub-1.webp","w":15,"a":0.38},{"x":2159,"y":1640,"p":"/img/relief/flower_bush-2.webp","w":20,"a":0.36},{"x":1046,"y":3203,"p":"/img/relief/giant_fern-1.webp","w":12,"a":0.37},{"x":2000,"y":3209,"p":"/img/relief/giant_fern-1.webp","w":15,"a":0.41},{"x":1604,"y":1895,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.34},{"x":839,"y":68,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.35},{"x":2246,"y":2987,"p":"/img/relief/trampled_grass-1.webp","w":14,"a":0.4},{"x":1136,"y":1115,"p":"/img/relief/flower_bush-2.webp","w":12,"a":0.29},{"x":884,"y":311,"p":"/img/relief/giant_fern-1.webp","w":13,"a":0.39},{"x":2069,"y":3074,"p":"/img/relief/grass-1.webp","w":18,"a":0.39},{"x":647,"y":1016,"p":"/img/relief/star_grass-1.webp","w":16,"a":0.36},{"x":773,"y":98,"p":"/img/relief/grass-1.webp","w":12,"a":0.3},{"x":2294,"y":1703,"p":"/img/relief/flower_bush-2.webp","w":14,"a":0.36},{"x":2048,"y":3086,"p":"/img/relief/giant_fern-1.webp","w":14,"a":0.36},{"x":968,"y":2768,"p":"/img/relief/swamp-1.webp","w":13,"a":0.35},{"x":464,"y":425,"p":"/img/relief/star_grass-1.webp","w":14,"a":0.32},{"x":2387,"y":2912,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.4},{"x":2375,"y":2909,"p":"/img/relief/trampled_grass-1.webp","w":15,"a":0.4},{"x":1319,"y":626,"p":"/img/relief/thorn_shrub-1.webp","w":17,"a":0.35},{"x":2132,"y":3011,"p":"/img/relief/grass-1.webp","w":17,"a":0.38},{"x":758,"y":443,"p":"/img/relief/flower_bush-1.webp","w":15,"a":0.35},{"x":1109,"y":341,"p":"/img/relief/wild_orchid-1.webp","w":15,"a":0.35},{"x":1061,"y":2735,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.33},{"x":365,"y":611,"p":"/img/relief/star_grass-2.webp","w":13,"a":0.31},{"x":1907,"y":2642,"p":"/img/relief/giant_fern-1.webp","w":19,"a":0.33},{"x":1436,"y":578,"p":"/img/relief/trampled_grass-1.webp","w":18,"a":0.33},{"x":2411,"y":2906,"p":"/img/relief/swamp-1.webp","w":19,"a":0.41},{"x":920,"y":671,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.38},{"x":2105,"y":3014,"p":"/img/relief/trampled_grass-1.webp","w":18,"a":0.32},{"x":1073,"y":383,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.29},{"x":806,"y":1208,"p":"/img/relief/flower_bush-2.webp","w":13,"a":0.31},{"x":1985,"y":3134,"p":"/img/relief/swamp-2.webp","w":15,"a":0.38},{"x":2129,"y":3020,"p":"/img/relief/wild_orchid-1.webp","w":14,"a":0.29},{"x":1004,"y":3152,"p":"/img/relief/swamp-1.webp","w":20,"a":0.41},{"x":1232,"y":374,"p":"/img/relief/flower_bush-2.webp","w":14,"a":0.41},{"x":779,"y":392,"p":"/img/relief/wild_orchid-1.webp","w":12,"a":0.36},{"x":623,"y":638,"p":"/img/relief/giant_fern-1.webp","w":17,"a":0.3},{"x":1532,"y":449,"p":"/img/relief/grass-1.webp","w":13,"a":0.32},{"x":2027,"y":3179,"p":"/img/relief/wild_orchid-1.webp","w":18,"a":0.31},{"x":2105,"y":3032,"p":"/img/relief/thorn_shrub-1.webp","w":13,"a":0.42},{"x":1598,"y":1877,"p":"/img/relief/burnt_grass-1.webp","w":13,"a":0.34},{"x":2135,"y":2975,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.41},{"x":842,"y":3188,"p":"/img/relief/flower_bush-1.webp","w":18,"a":0.36},{"x":1499,"y":479,"p":"/img/relief/thorn_shrub-1.webp","w":15,"a":0.38},{"x":2168,"y":1712,"p":"/img/relief/flower_bush-1.webp","w":12,"a":0.38},{"x":2252,"y":1736,"p":"/img/relief/wild_orchid-1.webp","w":15,"a":0.3},{"x":986,"y":2753,"p":"/img/relief/flower_bush-2.webp","w":12,"a":0.38},{"x":1034,"y":2732,"p":"/img/relief/flower_bush-2.webp","w":18,"a":0.34},{"x":2237,"y":1727,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.38},{"x":2051,"y":3077,"p":"/img/relief/giant_fern-1.webp","w":14,"a":0.3},{"x":2129,"y":2999,"p":"/img/relief/swamp-1.webp","w":20,"a":0.33},{"x":2381,"y":2921,"p":"/img/relief/swamp-2.webp","w":19,"a":0.37},{"x":2066,"y":3092,"p":"/img/relief/swamp-2.webp","w":16,"a":0.41},{"x":1529,"y":1886,"p":"/img/relief/flower_bush-1.webp","w":14,"a":0.36},{"x":350,"y":464,"p":"/img/relief/star_grass-2.webp","w":13,"a":0.4},{"x":767,"y":335,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.31},{"x":914,"y":686,"p":"/img/relief/flower_bush-2.webp","w":16,"a":0.36},{"x":887,"y":932,"p":"/img/relief/star_grass-1.webp","w":12,"a":0.41},{"x":2003,"y":3128,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.38},{"x":902,"y":794,"p":"/img/relief/flower_bush-2.webp","w":17,"a":0.38},{"x":2180,"y":1733,"p":"/img/relief/flower_bush-1.webp","w":15,"a":0.37},{"x":2006,"y":3182,"p":"/img/relief/lotus_stem-1.webp","w":17,"a":0.35},{"x":1586,"y":1853,"p":"/img/relief/star_grass-2.webp","w":16,"a":0.41},{"x":917,"y":116,"p":"/img/relief/star_grass-1.webp","w":14,"a":0.34},{"x":1085,"y":380,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.35},{"x":1052,"y":2732,"p":"/img/relief/thorn_shrub-1.webp","w":15,"a":0.3},{"x":1550,"y":2534,"p":"/img/relief/flower_bush-2.webp","w":17,"a":0.34},{"x":1049,"y":3212,"p":"/img/relief/grass-1.webp","w":16,"a":0.34},{"x":1133,"y":1106,"p":"/img/relief/giant_fern-1.webp","w":16,"a":0.39},{"x":1214,"y":1712,"p":"/img/relief/thorn_shrub-1.webp","w":12,"a":0.31},{"x":497,"y":281,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.34},{"x":926,"y":2912,"p":"/img/relief/trampled_grass-1.webp","w":15,"a":0.35},{"x":2048,"y":3095,"p":"/img/relief/flower_bush-1.webp","w":16,"a":0.33},{"x":1988,"y":3197,"p":"/img/relief/grass-1.webp","w":13,"a":0.38},{"x":2147,"y":2888,"p":"/img/relief/flower_bush-2.webp","w":14,"a":0.29},{"x":1421,"y":593,"p":"/img/relief/star_grass-2.webp","w":18,"a":0.37},{"x":1547,"y":2543,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.39},{"x":2402,"y":2903,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.29},{"x":2105,"y":3005,"p":"/img/relief/lotus_stem-1.webp","w":19,"a":0.35},{"x":668,"y":995,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.33},{"x":1061,"y":587,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.33},{"x":725,"y":890,"p":"/img/relief/thorn_shrub-1.webp","w":15,"a":0.42},{"x":2150,"y":3071,"p":"/img/relief/star_grass-1.webp","w":19,"a":0.34},{"x":1385,"y":500,"p":"/img/relief/star_grass-1.webp","w":15,"a":0.38},{"x":1241,"y":2627,"p":"/img/relief/trampled_grass-1.webp","w":13,"a":0.38},{"x":1100,"y":1559,"p":"/img/relief/flower_bush-1.webp","w":17,"a":0.39},{"x":1055,"y":599,"p":"/img/relief/swamp-2.webp","w":14,"a":0.34},{"x":2258,"y":1712,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.32},{"x":1499,"y":467,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.29},{"x":1400,"y":596,"p":"/img/relief/flower_bush-1.webp","w":15,"a":0.3},{"x":1091,"y":827,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.35},{"x":2219,"y":1733,"p":"/img/relief/star_grass-1.webp","w":14,"a":0.28},{"x":329,"y":503,"p":"/img/relief/giant_fern-1.webp","w":13,"a":0.32},{"x":2246,"y":1727,"p":"/img/relief/thorn_shrub-1.webp","w":14,"a":0.39},{"x":1028,"y":2738,"p":"/img/relief/star_grass-1.webp","w":12,"a":0.4},{"x":830,"y":3200,"p":"/img/relief/swamp-1.webp","w":12,"a":0.41},{"x":1004,"y":3164,"p":"/img/relief/flower_bush-1.webp","w":20,"a":0.3},{"x":2057,"y":3074,"p":"/img/relief/grass-1.webp","w":20,"a":0.32},{"x":1901,"y":2624,"p":"/img/relief/grass-1.webp","w":15,"a":0.39},{"x":1508,"y":476,"p":"/img/relief/thorn_shrub-1.webp","w":18,"a":0.38},{"x":2132,"y":2984,"p":"/img/relief/swamp-2.webp","w":12,"a":0.29},{"x":2060,"y":3095,"p":"/img/relief/swamp-2.webp","w":14,"a":0.32},{"x":1391,"y":605,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.39},{"x":2168,"y":1721,"p":"/img/relief/flower_bush-1.webp","w":12,"a":0.35},{"x":1070,"y":155,"p":"/img/relief/thorn_shrub-1.webp","w":15,"a":0.42},{"x":1088,"y":818,"p":"/img/relief/star_grass-1.webp","w":16,"a":0.3},{"x":1562,"y":2447,"p":"/img/relief/grass-1.webp","w":17,"a":0.3},{"x":1043,"y":3026,"p":"/img/relief/grass-1.webp","w":12,"a":0.33},{"x":1313,"y":2597,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.41},{"x":341,"y":590,"p":"/img/relief/grass-1.webp","w":16,"a":0.32},{"x":2147,"y":2990,"p":"/img/relief/swamp-2.webp","w":20,"a":0.38},{"x":1451,"y":593,"p":"/img/relief/grass-1.webp","w":19,"a":0.31},{"x":869,"y":2930,"p":"/img/relief/swamp-2.webp","w":20,"a":0.31},{"x":1598,"y":1886,"p":"/img/relief/star_grass-3.webp","w":19,"a":0.28},{"x":2012,"y":3122,"p":"/img/relief/flower_bush-1.webp","w":15,"a":0.37},{"x":323,"y":398,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.29},{"x":2375,"y":2927,"p":"/img/relief/thorn_shrub-1.webp","w":12,"a":0.37},{"x":677,"y":1010,"p":"/img/relief/star_grass-2.webp","w":17,"a":0.4},{"x":914,"y":782,"p":"/img/relief/giant_fern-1.webp","w":16,"a":0.32},{"x":419,"y":320,"p":"/img/relief/star_grass-1.webp","w":12,"a":0.28},{"x":920,"y":689,"p":"/img/relief/trampled_grass-1.webp","w":19,"a":0.32},{"x":2057,"y":3227,"p":"/img/relief/flower_bush-2.webp","w":18,"a":0.34},{"x":2108,"y":2999,"p":"/img/relief/trampled_grass-1.webp","w":20,"a":0.39},{"x":2000,"y":3185,"p":"/img/relief/star_grass-2.webp","w":17,"a":0.38},{"x":1589,"y":1859,"p":"/img/relief/thorn_shrub-1.webp","w":14,"a":0.37},{"x":821,"y":3302,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.36},{"x":1097,"y":1247,"p":"/img/relief/star_grass-1.webp","w":16,"a":0.32},{"x":902,"y":110,"p":"/img/relief/star_grass-2.webp","w":20,"a":0.36},{"x":995,"y":227,"p":"/img/relief/thorn_shrub-1.webp","w":17,"a":0.32},{"x":833,"y":3188,"p":"/img/relief/lotus_stem-1.webp","w":20,"a":0.34},{"x":1994,"y":3140,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.37},{"x":1541,"y":2534,"p":"/img/relief/thorn_shrub-1.webp","w":14,"a":0.36},{"x":1019,"y":662,"p":"/img/relief/star_grass-2.webp","w":15,"a":0.32},{"x":1337,"y":1928,"p":"/img/relief/giant_fern-1.webp","w":13,"a":0.42},{"x":701,"y":914,"p":"/img/relief/flower_bush-2.webp","w":16,"a":0.39},{"x":2153,"y":1646,"p":"/img/relief/star_grass-2.webp","w":14,"a":0.36},{"x":1040,"y":3206,"p":"/img/relief/swamp-1.webp","w":16,"a":0.41},{"x":833,"y":65,"p":"/img/relief/wild_orchid-1.webp","w":20,"a":0.38},{"x":2258,"y":2996,"p":"/img/relief/flower_bush-2.webp","w":18,"a":0.32},{"x":1376,"y":509,"p":"/img/relief/wild_orchid-1.webp","w":20,"a":0.32},{"x":776,"y":548,"p":"/img/relief/star_grass-2.webp","w":12,"a":0.39},{"x":1130,"y":1112,"p":"/img/relief/thorn_shrub-1.webp","w":15,"a":0.33},{"x":1016,"y":2909,"p":"/img/relief/star_grass-2.webp","w":13,"a":0.32},{"x":656,"y":1016,"p":"/img/relief/wild_orchid-1.webp","w":13,"a":0.4},{"x":770,"y":89,"p":"/img/relief/flower_bush-1.webp","w":16,"a":0.35},{"x":2282,"y":1706,"p":"/img/relief/flower_bush-1.webp","w":18,"a":0.3},{"x":2054,"y":3098,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.3},{"x":1526,"y":1877,"p":"/img/relief/grass-1.webp","w":14,"a":0.41},{"x":1376,"y":497,"p":"/img/relief/flower_bush-2.webp","w":14,"a":0.41},{"x":974,"y":2765,"p":"/img/relief/trampled_grass-1.webp","w":13,"a":0.4},{"x":1037,"y":3080,"p":"/img/relief/thorn_shrub-1.webp","w":18,"a":0.34},{"x":1256,"y":1724,"p":"/img/relief/flower_bush-1.webp","w":12,"a":0.34},{"x":467,"y":431,"p":"/img/relief/star_grass-1.webp","w":17,"a":0.34},{"x":2378,"y":2915,"p":"/img/relief/grass-1.webp","w":13,"a":0.37},{"x":1313,"y":623,"p":"/img/relief/grass-1.webp","w":15,"a":0.37},{"x":2138,"y":3002,"p":"/img/relief/swamp-1.webp","w":15,"a":0.37},{"x":968,"y":2783,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.42},{"x":1421,"y":584,"p":"/img/relief/wild_orchid-1.webp","w":15,"a":0.33},{"x":1424,"y":572,"p":"/img/relief/flower_bush-1.webp","w":13,"a":0.32},{"x":2405,"y":2909,"p":"/img/relief/lotus_stem-1.webp","w":13,"a":0.3},{"x":563,"y":224,"p":"/img/relief/thorn_shrub-1.webp","w":16,"a":0.4},{"x":488,"y":188,"p":"/img/relief/thorn_shrub-1.webp","w":20,"a":0.3},{"x":1757,"y":2063,"p":"/img/relief/star_grass-1.webp","w":12,"a":0.39},{"x":740,"y":3404,"p":"/img/relief/trampled_grass-1.webp","w":16,"a":0.29},{"x":2111,"y":3017,"p":"/img/relief/grass-1.webp","w":17,"a":0.38},{"x":902,"y":95,"p":"/img/relief/trampled_grass-1.webp","w":12,"a":0.35},{"x":401,"y":254,"p":"/img/relief/giant_fern-1.webp","w":15,"a":0.34},{"x":875,"y":305,"p":"/img/relief/giant_fern-1.webp","w":18,"a":0.35},{"x":1526,"y":455,"p":"/img/relief/grass-1.webp","w":19,"a":0.41},{"x":1262,"y":1718,"p":"/img/relief/trampled_grass-1.webp","w":13,"a":0.36},{"x":2158,"y":2373,"p":"/img/relief/coral_tree-1.webp","w":22,"a":0.36},{"x":2121,"y":1733,"p":"/img/relief/coral-1.webp","w":15,"a":0.34},{"x":667,"y":3130,"p":"/img/relief/conch-1.webp","w":22,"a":0.38},{"x":2014,"y":1902,"p":"/img/relief/pearl_clam-1.webp","w":19,"a":0.41},{"x":1846,"y":2390,"p":"/img/relief/kelp_strands-1.webp","w":17,"a":0.42},{"x":1786,"y":3001,"p":"/img/relief/kelp-1.webp","w":16,"a":0.32},{"x":1192,"y":1354,"p":"/img/relief/conch-1.webp","w":22,"a":0.34},{"x":1446,"y":416,"p":"/img/relief/conch-1.webp","w":20,"a":0.36},{"x":1789,"y":1966,"p":"/img/relief/giant_clam-1.webp","w":20,"a":0.35},{"x":1280,"y":3161,"p":"/img/relief/kelp-1.webp","w":23,"a":0.32},{"x":1142,"y":3327,"p":"/img/relief/bridge_anchor-1.webp","w":16,"a":0.31},{"x":1806,"y":2387,"p":"/img/relief/sea_fan-1.webp","w":15,"a":0.31},{"x":1713,"y":1699,"p":"/img/relief/anchor-1.webp","w":14,"a":0.32},{"x":1896,"y":2877,"p":"/img/relief/anchor-1.webp","w":21,"a":0.38},{"x":1227,"y":3149,"p":"/img/relief/coral-1.webp","w":23,"a":0.34},{"x":1788,"y":2096,"p":"/img/relief/fan_coral-1.webp","w":16,"a":0.32},{"x":1242,"y":284,"p":"/img/relief/conch-1.webp","w":14,"a":0.38},{"x":1060,"y":1178,"p":"/img/relief/conch_shells-1.webp","w":19,"a":0.36},{"x":1123,"y":3535,"p":"/img/relief/bridge_anchor-1.webp","w":24,"a":0.32},{"x":1200,"y":1402,"p":"/img/relief/coral-1.webp","w":19,"a":0.37},{"x":1102,"y":3348,"p":"/img/relief/kelp-1.webp","w":14,"a":0.32},{"x":1091,"y":939,"p":"/img/relief/coral_tree-1.webp","w":19,"a":0.33},{"x":1780,"y":1726,"p":"/img/relief/kelp-1.webp","w":21,"a":0.31},{"x":1031,"y":1119,"p":"/img/relief/kelp-1.webp","w":24,"a":0.38},{"x":1754,"y":2833,"p":"/img/relief/brain_coral-1.webp","w":18,"a":0.41},{"x":1514,"y":3022,"p":"/img/relief/coral_tree-1.webp","w":23,"a":0.44},{"x":702,"y":3320,"p":"/img/relief/conch_shells-1.webp","w":16,"a":0.32},{"x":2269,"y":2304,"p":"/img/relief/coral_basin-1.webp","w":18,"a":0.41},{"x":2009,"y":1692,"p":"/img/relief/coral_tree-1.webp","w":23,"a":0.3},{"x":1627,"y":1759,"p":"/img/relief/giant_clam-1.webp","w":18,"a":0.4},{"x":713,"y":3196,"p":"/img/relief/brain_coral-1.webp","w":15,"a":0.38},{"x":1903,"y":2704,"p":"/img/relief/whale_ribs-1.webp","w":14,"a":0.3},{"x":1548,"y":3011,"p":"/img/relief/coral_basin-1.webp","w":24,"a":0.39},{"x":2032,"y":2565,"p":"/img/relief/whale_ribs-1.webp","w":21,"a":0.42},{"x":1312,"y":1491,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.34},{"x":1822,"y":2093,"p":"/img/relief/kelp_strands-1.webp","w":19,"a":0.38},{"x":1978,"y":3000,"p":"/img/relief/kelp_strands-1.webp","w":20,"a":0.43},{"x":1437,"y":3400,"p":"/img/relief/seaweed-1.webp","w":23,"a":0.38},{"x":1569,"y":1738,"p":"/img/relief/coral_tree-1.webp","w":14,"a":0.4},{"x":2137,"y":2165,"p":"/img/relief/shipwreck-1.webp","w":18,"a":0.32},{"x":1318,"y":693,"p":"/img/relief/whale_ribs-1.webp","w":19,"a":0.31},{"x":1635,"y":1567,"p":"/img/relief/conch-1.webp","w":22,"a":0.4},{"x":1544,"y":1306,"p":"/img/relief/coral-2.webp","w":23,"a":0.3},{"x":2237,"y":2403,"p":"/img/relief/coral-1.webp","w":20,"a":0.39},{"x":2134,"y":2582,"p":"/img/relief/coral_tree-1.webp","w":14,"a":0.4},{"x":1467,"y":1602,"p":"/img/relief/conch-1.webp","w":21,"a":0.41},{"x":2185,"y":2215,"p":"/img/relief/sea_fan-1.webp","w":24,"a":0.38},{"x":1988,"y":2818,"p":"/img/relief/giant_clam-1.webp","w":17,"a":0.32},{"x":2090,"y":2771,"p":"/img/relief/whale_ribs-1.webp","w":19,"a":0.43},{"x":1849,"y":2690,"p":"/img/relief/brain_coral-1.webp","w":18,"a":0.36},{"x":1227,"y":713,"p":"/img/relief/seaweed-2.webp","w":22,"a":0.36},{"x":1928,"y":2672,"p":"/img/relief/seaweed-1.webp","w":24,"a":0.3},{"x":1892,"y":1936,"p":"/img/relief/pearl_clam-1.webp","w":15,"a":0.37},{"x":2154,"y":1524,"p":"/img/relief/seaweed-2.webp","w":16,"a":0.41},{"x":1015,"y":1066,"p":"/img/relief/coral-2.webp","w":17,"a":0.3},{"x":1807,"y":1942,"p":"/img/relief/coral_tree-1.webp","w":22,"a":0.43},{"x":2217,"y":1783,"p":"/img/relief/giant_clam-1.webp","w":17,"a":0.34},{"x":2070,"y":2913,"p":"/img/relief/seaweed-2.webp","w":23,"a":0.44},{"x":1860,"y":1785,"p":"/img/relief/coral_tree-1.webp","w":24,"a":0.44},{"x":2349,"y":3009,"p":"/img/relief/giant_clam-1.webp","w":16,"a":0.38},{"x":1511,"y":3364,"p":"/img/relief/brain_coral-1.webp","w":19,"a":0.42},{"x":1680,"y":866,"p":"/img/relief/whale_ribs-1.webp","w":21,"a":0.39},{"x":2001,"y":2718,"p":"/img/relief/brain_coral-1.webp","w":16,"a":0.32},{"x":735,"y":3238,"p":"/img/relief/coral-2.webp","w":18,"a":0.32},{"x":1736,"y":1900,"p":"/img/relief/pearl_clam-1.webp","w":18,"a":0.37},{"x":2460,"y":2806,"p":"/img/relief/seaweed-1.webp","w":20,"a":0.35},{"x":1754,"y":2744,"p":"/img/relief/seaweed-2.webp","w":23,"a":0.35},{"x":1181,"y":3360,"p":"/img/relief/seaweed-2.webp","w":19,"a":0.32},{"x":546,"y":3190,"p":"/img/relief/pearl_clam-1.webp","w":15,"a":0.35},{"x":2078,"y":2326,"p":"/img/relief/sea_fan-1.webp","w":21,"a":0.41},{"x":1213,"y":296,"p":"/img/relief/shipwreck-1.webp","w":20,"a":0.32},{"x":2095,"y":2020,"p":"/img/relief/coral_tree-1.webp","w":17,"a":0.37},{"x":586,"y":3262,"p":"/img/relief/giant_clam-1.webp","w":14,"a":0.37},{"x":2066,"y":2372,"p":"/img/relief/fan_coral-1.webp","w":17,"a":0.39},{"x":937,"y":3431,"p":"/img/relief/coral-1.webp","w":24,"a":0.39},{"x":1463,"y":3071,"p":"/img/relief/kelp_strands-1.webp","w":21,"a":0.34},{"x":1561,"y":2960,"p":"/img/relief/kelp-1.webp","w":17,"a":0.43},{"x":2088,"y":1553,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.31},{"x":2206,"y":2728,"p":"/img/relief/giant_clam-1.webp","w":23,"a":0.44},{"x":1074,"y":3415,"p":"/img/relief/coral_basin-1.webp","w":21,"a":0.35},{"x":1833,"y":2470,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.31},{"x":1113,"y":3318,"p":"/img/relief/conch_shells-1.webp","w":20,"a":0.4},{"x":1224,"y":3193,"p":"/img/relief/kelp_strands-1.webp","w":18,"a":0.33},{"x":1409,"y":3110,"p":"/img/relief/seaweed-2.webp","w":14,"a":0.43},{"x":1270,"y":315,"p":"/img/relief/kelp-1.webp","w":14,"a":0.32},{"x":1221,"y":239,"p":"/img/relief/coral-1.webp","w":21,"a":0.32},{"x":1739,"y":3174,"p":"/img/relief/kelp-1.webp","w":18,"a":0.34},{"x":1484,"y":1071,"p":"/img/relief/seaweed-2.webp","w":19,"a":0.37},{"x":1179,"y":99,"p":"/img/relief/seaweed-2.webp","w":19,"a":0.4},{"x":2209,"y":3093,"p":"/img/relief/brain_coral-1.webp","w":17,"a":0.44},{"x":590,"y":3196,"p":"/img/relief/anchor-1.webp","w":19,"a":0.42},{"x":1860,"y":2446,"p":"/img/relief/kelp_strands-1.webp","w":17,"a":0.41},{"x":2132,"y":2628,"p":"/img/relief/coral-2.webp","w":22,"a":0.42},{"x":1961,"y":2624,"p":"/img/relief/coral_tree-1.webp","w":21,"a":0.33},{"x":1761,"y":2118,"p":"/img/relief/bridge_anchor-1.webp","w":14,"a":0.4},{"x":1294,"y":762,"p":"/img/relief/pearl_clam-1.webp","w":16,"a":0.3},{"x":1242,"y":328,"p":"/img/relief/seaweed-2.webp","w":19,"a":0.42},{"x":669,"y":3277,"p":"/img/relief/brain_coral-1.webp","w":15,"a":0.3},{"x":2280,"y":1596,"p":"/img/relief/coral_tree-1.webp","w":14,"a":0.3},{"x":1909,"y":2167,"p":"/img/relief/conch_shells-1.webp","w":17,"a":0.4},{"x":2246,"y":3041,"p":"/img/relief/shipwreck-1.webp","w":14,"a":0.35},{"x":1113,"y":896,"p":"/img/relief/giant_clam-1.webp","w":22,"a":0.42},{"x":1254,"y":3181,"p":"/img/relief/conch-1.webp","w":14,"a":0.39},{"x":1190,"y":752,"p":"/img/relief/giant_clam-1.webp","w":24,"a":0.4},{"x":1487,"y":685,"p":"/img/relief/whale_ribs-1.webp","w":17,"a":0.37},{"x":1250,"y":176,"p":"/img/relief/brain_coral-1.webp","w":14,"a":0.31},{"x":1629,"y":1062,"p":"/img/relief/fan_coral-1.webp","w":18,"a":0.37},{"x":1795,"y":2326,"p":"/img/relief/coral_tree-1.webp","w":16,"a":0.38},{"x":1389,"y":1107,"p":"/img/relief/kelp_strands-1.webp","w":14,"a":0.4},{"x":1325,"y":3151,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.32},{"x":1970,"y":2216,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.39},{"x":1821,"y":1832,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.39},{"x":1819,"y":2205,"p":"/img/relief/coral_basin-1.webp","w":16,"a":0.41},{"x":551,"y":1683,"p":"/img/relief/kelp_strands-1.webp","w":15,"a":0.35},{"x":675,"y":850,"p":"/img/relief/kelp_strands-1.webp","w":23,"a":0.3},{"x":2248,"y":824,"p":"/img/relief/brain_coral-1.webp","w":15,"a":0.34},{"x":2519,"y":816,"p":"/img/relief/kelp_strands-1.webp","w":22,"a":0.36},{"x":2320,"y":1363,"p":"/img/relief/conch-1.webp","w":20,"a":0.4},{"x":2042,"y":1875,"p":"/img/relief/giant_clam-1.webp","w":14,"a":0.4},{"x":2111,"y":900,"p":"/img/relief/seaweed-1.webp","w":22,"a":0.35},{"x":400,"y":3460,"p":"/img/relief/coral_tree-1.webp","w":21,"a":0.31},{"x":1778,"y":2360,"p":"/img/relief/coral-2.webp","w":14,"a":0.33},{"x":1606,"y":843,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.36},{"x":1989,"y":760,"p":"/img/relief/coral-1.webp","w":23,"a":0.32},{"x":900,"y":2563,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.36},{"x":469,"y":1773,"p":"/img/relief/anchor-1.webp","w":19,"a":0.33},{"x":1250,"y":2221,"p":"/img/relief/shipwreck-1.webp","w":22,"a":0.39},{"x":2300,"y":3350,"p":"/img/relief/kelp_strands-1.webp","w":22,"a":0.38},{"x":1665,"y":699,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.37},{"x":412,"y":921,"p":"/img/relief/bridge_anchor-1.webp","w":16,"a":0.3},{"x":2450,"y":2158,"p":"/img/relief/brain_coral-1.webp","w":14,"a":0.36},{"x":1449,"y":1490,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.4},{"x":473,"y":2644,"p":"/img/relief/seaweed-2.webp","w":21,"a":0.35},{"x":1974,"y":357,"p":"/img/relief/coral_tree-1.webp","w":20,"a":0.41},{"x":1591,"y":1022,"p":"/img/relief/seaweed-1.webp","w":18,"a":0.39},{"x":2311,"y":2219,"p":"/img/relief/conch-1.webp","w":18,"a":0.41},{"x":826,"y":2082,"p":"/img/relief/shipwreck-1.webp","w":17,"a":0.33},{"x":2087,"y":664,"p":"/img/relief/kelp_strands-1.webp","w":17,"a":0.41},{"x":1624,"y":914,"p":"/img/relief/fan_coral-1.webp","w":18,"a":0.37},{"x":2401,"y":2034,"p":"/img/relief/coral_basin-1.webp","w":16,"a":0.33},{"x":1589,"y":3150,"p":"/img/relief/giant_clam-1.webp","w":16,"a":0.31},{"x":2506,"y":1572,"p":"/img/relief/conch_shells-1.webp","w":15,"a":0.34},{"x":1876,"y":1831,"p":"/img/relief/kelp_strands-1.webp","w":14,"a":0.39},{"x":410,"y":2507,"p":"/img/relief/anchor-1.webp","w":23,"a":0.38},{"x":745,"y":2743,"p":"/img/relief/giant_clam-1.webp","w":23,"a":0.34},{"x":828,"y":1770,"p":"/img/relief/whale_ribs-1.webp","w":16,"a":0.34},{"x":2201,"y":2306,"p":"/img/relief/shipwreck-1.webp","w":20,"a":0.38},{"x":1539,"y":3450,"p":"/img/relief/whale_ribs-1.webp","w":17,"a":0.37},{"x":2264,"y":1240,"p":"/img/relief/pearl_clam-1.webp","w":14,"a":0.33},{"x":1933,"y":3027,"p":"/img/relief/bridge_anchor-1.webp","w":23,"a":0.4},{"x":2256,"y":1014,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.3},{"x":1598,"y":528,"p":"/img/relief/giant_clam-1.webp","w":16,"a":0.42},{"x":2509,"y":2487,"p":"/img/relief/shipwreck-1.webp","w":20,"a":0.35},{"x":2024,"y":1139,"p":"/img/relief/brain_coral-1.webp","w":18,"a":0.43},{"x":2506,"y":1350,"p":"/img/relief/conch_shells-1.webp","w":20,"a":0.38},{"x":2322,"y":3056,"p":"/img/relief/bridge_anchor-1.webp","w":15,"a":0.36},{"x":1998,"y":2272,"p":"/img/relief/bridge_anchor-1.webp","w":18,"a":0.42},{"x":1716,"y":3321,"p":"/img/relief/fan_coral-1.webp","w":15,"a":0.36},{"x":1758,"y":3540,"p":"/img/relief/brain_coral-1.webp","w":20,"a":0.36},{"x":2512,"y":511,"p":"/img/relief/kelp-1.webp","w":22,"a":0.41},{"x":1094,"y":1031,"p":"/img/relief/kelp_strands-1.webp","w":18,"a":0.39},{"x":2501,"y":1639,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.32},{"x":391,"y":1771,"p":"/img/relief/conch_shells-1.webp","w":23,"a":0.31},{"x":891,"y":2770,"p":"/img/relief/fan_coral-1.webp","w":15,"a":0.4},{"x":2142,"y":3478,"p":"/img/relief/seaweed-2.webp","w":22,"a":0.32},{"x":2201,"y":1606,"p":"/img/relief/fan_coral-1.webp","w":14,"a":0.4},{"x":430,"y":1053,"p":"/img/relief/coral-1.webp","w":23,"a":0.37},{"x":592,"y":1093,"p":"/img/relief/sea_fan-1.webp","w":21,"a":0.34},{"x":1200,"y":949,"p":"/img/relief/pearl_clam-1.webp","w":20,"a":0.42},{"x":1654,"y":1407,"p":"/img/relief/seaweed-2.webp","w":20,"a":0.33},{"x":1709,"y":1039,"p":"/img/relief/kelp-1.webp","w":20,"a":0.32},{"x":747,"y":2428,"p":"/img/relief/coral-2.webp","w":23,"a":0.32},{"x":2248,"y":887,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.33},{"x":618,"y":743,"p":"/img/relief/kelp_strands-1.webp","w":21,"a":0.35},{"x":2106,"y":420,"p":"/img/relief/brain_coral-1.webp","w":22,"a":0.38},{"x":524,"y":1278,"p":"/img/relief/anchor-1.webp","w":20,"a":0.39},{"x":1050,"y":1936,"p":"/img/relief/brain_coral-1.webp","w":22,"a":0.36},{"x":2463,"y":545,"p":"/img/relief/brain_coral-1.webp","w":17,"a":0.42},{"x":429,"y":3330,"p":"/img/relief/conch-1.webp","w":18,"a":0.42},{"x":652,"y":1806,"p":"/img/relief/conch_shells-1.webp","w":22,"a":0.41},{"x":2328,"y":2270,"p":"/img/relief/giant_clam-1.webp","w":14,"a":0.31},{"x":1054,"y":1082,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.32},{"x":2312,"y":2624,"p":"/img/relief/conch-1.webp","w":22,"a":0.33},{"x":1803,"y":1564,"p":"/img/relief/seaweed-1.webp","w":20,"a":0.31},{"x":591,"y":702,"p":"/img/relief/conch-1.webp","w":18,"a":0.34},{"x":2459,"y":664,"p":"/img/relief/brain_coral-1.webp","w":18,"a":0.31},{"x":2147,"y":3186,"p":"/img/relief/coral-1.webp","w":14,"a":0.39},{"x":1732,"y":1277,"p":"/img/relief/whale_ribs-1.webp","w":16,"a":0.39},{"x":471,"y":1054,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.31},{"x":533,"y":2960,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.35},{"x":1909,"y":3424,"p":"/img/relief/pearl_clam-1.webp","w":14,"a":0.43},{"x":1996,"y":3543,"p":"/img/relief/whale_ribs-1.webp","w":14,"a":0.36},{"x":2450,"y":1507,"p":"/img/relief/brain_coral-1.webp","w":19,"a":0.36},{"x":2437,"y":1361,"p":"/img/relief/giant_clam-1.webp","w":16,"a":0.4},{"x":830,"y":2766,"p":"/img/relief/giant_clam-1.webp","w":18,"a":0.33},{"x":1986,"y":922,"p":"/img/relief/seaweed-1.webp","w":15,"a":0.37},{"x":1774,"y":531,"p":"/img/relief/kelp_strands-1.webp","w":14,"a":0.34},{"x":1206,"y":1205,"p":"/img/relief/kelp-1.webp","w":15,"a":0.42},{"x":881,"y":2662,"p":"/img/relief/bridge_anchor-1.webp","w":19,"a":0.4},{"x":1623,"y":428,"p":"/img/relief/coral_tree-1.webp","w":19,"a":0.4},{"x":952,"y":2149,"p":"/img/relief/coral-1.webp","w":21,"a":0.34},{"x":2086,"y":1250,"p":"/img/relief/coral-2.webp","w":15,"a":0.42},{"x":1789,"y":2287,"p":"/img/relief/kelp_strands-1.webp","w":16,"a":0.38},{"x":1934,"y":941,"p":"/img/relief/conch_shells-1.webp","w":17,"a":0.32},{"x":1017,"y":3489,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.4},{"x":2022,"y":1975,"p":"/img/relief/conch-1.webp","w":19,"a":0.39},{"x":409,"y":1219,"p":"/img/relief/shipwreck-1.webp","w":17,"a":0.4},{"x":2408,"y":1518,"p":"/img/relief/whale_ribs-1.webp","w":15,"a":0.36},{"x":765,"y":1562,"p":"/img/relief/coral-2.webp","w":20,"a":0.4},{"x":1028,"y":1984,"p":"/img/relief/pearl_clam-1.webp","w":23,"a":0.35},{"x":1662,"y":1609,"p":"/img/relief/sea_fan-1.webp","w":14,"a":0.33},{"x":743,"y":2247,"p":"/img/relief/coral-1.webp","w":19,"a":0.33},{"x":1272,"y":3466,"p":"/img/relief/coral-1.webp","w":20,"a":0.35},{"x":1821,"y":3533,"p":"/img/relief/pearl_clam-1.webp","w":19,"a":0.36},{"x":1381,"y":3434,"p":"/img/relief/anchor-1.webp","w":22,"a":0.32},{"x":1427,"y":1547,"p":"/img/relief/kelp_strands-1.webp","w":19,"a":0.39},{"x":2506,"y":2863,"p":"/img/relief/coral-1.webp","w":22,"a":0.33},{"x":2174,"y":1356,"p":"/img/relief/seaweed-1.webp","w":16,"a":0.42},{"x":1116,"y":967,"p":"/img/relief/giant_clam-1.webp","w":14,"a":0.37},{"x":2409,"y":2964,"p":"/img/relief/conch-1.webp","w":15,"a":0.3},{"x":1556,"y":1172,"p":"/img/relief/kelp_strands-1.webp","w":21,"a":0.36},{"x":1257,"y":2372,"p":"/img/relief/seaweed-2.webp","w":14,"a":0.35},{"x":2147,"y":2327,"p":"/img/relief/seaweed-1.webp","w":15,"a":0.41},{"x":1992,"y":1323,"p":"/img/relief/brain_coral-1.webp","w":15,"a":0.36},{"x":1524,"y":3100,"p":"/img/relief/fan_coral-1.webp","w":17,"a":0.36},{"x":2107,"y":2533,"p":"/img/relief/seaweed-2.webp","w":20,"a":0.31},{"x":437,"y":2151,"p":"/img/relief/bridge_anchor-1.webp","w":20,"a":0.38},{"x":1804,"y":1637,"p":"/img/relief/seaweed-1.webp","w":19,"a":0.38},{"x":2254,"y":1150,"p":"/img/relief/giant_clam-1.webp","w":18,"a":0.38},{"x":1988,"y":2597,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.34},{"x":1415,"y":1237,"p":"/img/relief/seaweed-1.webp","w":14,"a":0.37},{"x":738,"y":1507,"p":"/img/relief/bridge_anchor-1.webp","w":14,"a":0.3},{"x":1595,"y":3516,"p":"/img/relief/seaweed-1.webp","w":18,"a":0.41},{"x":2507,"y":2029,"p":"/img/relief/whale_ribs-1.webp","w":18,"a":0.35},{"x":452,"y":2702,"p":"/img/relief/bridge_anchor-1.webp","w":19,"a":0.32},{"x":636,"y":3385,"p":"/img/relief/giant_clam-1.webp","w":14,"a":0.36},{"x":2070,"y":1354,"p":"/img/relief/sea_fan-1.webp","w":17,"a":0.33},{"x":1742,"y":1151,"p":"/img/relief/pearl_clam-1.webp","w":19,"a":0.31},{"x":531,"y":1891,"p":"/img/relief/kelp-1.webp","w":20,"a":0.34},{"x":1229,"y":2265,"p":"/img/relief/whale_ribs-1.webp","w":23,"a":0.33},{"x":2417,"y":1873,"p":"/img/relief/coral-1.webp","w":16,"a":0.43},{"x":2504,"y":3231,"p":"/img/relief/coral_basin-1.webp","w":14,"a":0.31},{"x":1716,"y":3454,"p":"/img/relief/coral-1.webp","w":14,"a":0.37},{"x":1183,"y":3201,"p":"/img/relief/bridge_anchor-1.webp","w":15,"a":0.35},{"x":1683,"y":3236,"p":"/img/relief/conch-1.webp","w":23,"a":0.36},{"x":603,"y":1565,"p":"/img/relief/anchor-1.webp","w":20,"a":0.43},{"x":1149,"y":1877,"p":"/img/relief/fan_coral-1.webp","w":14,"a":0.37},{"x":831,"y":2015,"p":"/img/relief/coral_tree-1.webp","w":22,"a":0.42},{"x":2261,"y":1450,"p":"/img/relief/bridge_anchor-1.webp","w":20,"a":0.33},{"x":412,"y":2892,"p":"/img/relief/coral_basin-1.webp","w":23,"a":0.38},{"x":1346,"y":3231,"p":"/img/relief/coral_basin-1.webp","w":22,"a":0.37},{"x":1413,"y":3211,"p":"/img/relief/coral_tree-1.webp","w":22,"a":0.31},{"x":1164,"y":857,"p":"/img/relief/fan_coral-1.webp","w":18,"a":0.4},{"x":1377,"y":3086,"p":"/img/relief/whale_ribs-1.webp","w":18,"a":0.35},{"x":1938,"y":2887,"p":"/img/relief/coral-1.webp","w":23,"a":0.37},{"x":2409,"y":461,"p":"/img/relief/coral-2.webp","w":20,"a":0.41},{"x":2015,"y":2965,"p":"/img/relief/whale_ribs-1.webp","w":20,"a":0.4},{"x":682,"y":2283,"p":"/img/relief/sea_fan-1.webp","w":19,"a":0.4},{"x":421,"y":2062,"p":"/img/relief/coral_basin-1.webp","w":15,"a":0.31},{"x":1147,"y":2102,"p":"/img/relief/bridge_anchor-1.webp","w":21,"a":0.33},{"x":1776,"y":3361,"p":"/img/relief/bridge_anchor-1.webp","w":15,"a":0.37},{"x":1377,"y":1420,"p":"/img/relief/coral-2.webp","w":16,"a":0.34},{"x":1815,"y":1082,"p":"/img/relief/kelp-1.webp","w":18,"a":0.33},{"x":458,"y":1572,"p":"/img/relief/pearl_clam-1.webp","w":17,"a":0.31},{"x":1692,"y":1882,"p":"/img/relief/sea_fan-1.webp","w":23,"a":0.41},{"x":1753,"y":3031,"p":"/img/relief/conch_shells-1.webp","w":16,"a":0.34},{"x":1048,"y":2154,"p":"/img/relief/kelp-1.webp","w":14,"a":0.34},{"x":2415,"y":2441,"p":"/img/relief/pearl_clam-1.webp","w":16,"a":0.35},{"x":1746,"y":1542,"p":"/img/relief/giant_clam-1.webp","w":17,"a":0.4},{"x":520,"y":1157,"p":"/img/relief/pearl_clam-1.webp","w":14,"a":0.35},{"x":1946,"y":848,"p":"/img/relief/coral-1.webp","w":15,"a":0.39},{"x":1162,"y":2310,"p":"/img/relief/coral_basin-1.webp","w":19,"a":0.4},{"x":2434,"y":787,"p":"/img/relief/seaweed-1.webp","w":16,"a":0.4},{"x":1290,"y":1246,"p":"/img/relief/kelp_strands-1.webp","w":22,"a":0.33},{"x":2274,"y":1373,"p":"/img/relief/coral-2.webp","w":19,"a":0.38},{"x":938,"y":1740,"p":"/img/relief/brain_coral-1.webp","w":15,"a":0.42},{"x":1710,"y":505,"p":"/img/relief/conch-1.webp","w":16,"a":0.36},{"x":1252,"y":1868,"p":"/img/relief/whale_ribs-1.webp","w":17,"a":0.31},{"x":2409,"y":2235,"p":"/img/relief/conch-1.webp","w":23,"a":0.37},{"x":2213,"y":577,"p":"/img/relief/seaweed-2.webp","w":17,"a":0.35},{"x":1281,"y":2407,"p":"/img/relief/whale_ribs-1.webp","w":18,"a":0.37},{"x":2204,"y":3430,"p":"/img/relief/pearl_clam-1.webp","w":16,"a":0.39},{"x":1487,"y":1428,"p":"/img/relief/coral_tree-1.webp","w":20,"a":0.42},{"x":2065,"y":3461,"p":"/img/relief/conch_shells-1.webp","w":14,"a":0.31},{"x":2437,"y":988,"p":"/img/relief/conch-1.webp","w":17,"a":0.35},{"x":2212,"y":2463,"p":"/img/relief/kelp-1.webp","w":22,"a":0.36},{"x":2145,"y":3518,"p":"/img/relief/conch-1.webp","w":16,"a":0.41},{"x":1247,"y":2170,"p":"/img/relief/seaweed-1.webp","w":18,"a":0.31},{"x":1074,"y":972,"p":"/img/relief/bridge_anchor-1.webp","w":20,"a":0.38},{"x":2260,"y":3136,"p":"/img/relief/kelp_strands-1.webp","w":22,"a":0.4},{"x":925,"y":1931,"p":"/img/relief/bridge_anchor-1.webp","w":18,"a":0.37},{"x":1724,"y":750,"p":"/img/relief/coral_tree-1.webp","w":21,"a":0.33},{"x":1130,"y":1712,"p":"/img/relief/seaweed-1.webp","w":15,"a":0.33},{"x":1187,"y":712,"p":"/img/relief/fan_coral-1.webp","w":21,"a":0.37},{"x":630,"y":1368,"p":"/img/relief/coral-2.webp","w":19,"a":0.33},{"x":1003,"y":2353,"p":"/img/relief/kelp_strands-1.webp","w":17,"a":0.38},{"x":1179,"y":2205,"p":"/img/relief/sea_fan-1.webp","w":15,"a":0.3},{"x":1513,"y":350,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.33},{"x":2485,"y":1257,"p":"/img/relief/giant_clam-1.webp","w":19,"a":0.35},{"x":1949,"y":1224,"p":"/img/relief/conch_shells-1.webp","w":22,"a":0.31},{"x":2190,"y":2862,"p":"/img/relief/shipwreck-1.webp","w":23,"a":0.38},{"x":1654,"y":578,"p":"/img/relief/coral_tree-1.webp","w":16,"a":0.39},{"x":2250,"y":2509,"p":"/img/relief/sea_fan-1.webp","w":21,"a":0.42},{"x":2312,"y":679,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.35},{"x":2373,"y":382,"p":"/img/relief/conch_shells-1.webp","w":18,"a":0.31},{"x":2402,"y":3431,"p":"/img/relief/seaweed-2.webp","w":16,"a":0.31},{"x":619,"y":3487,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.39},{"x":1648,"y":3520,"p":"/img/relief/whale_ribs-1.webp","w":19,"a":0.37},{"x":1929,"y":2968,"p":"/img/relief/brain_coral-1.webp","w":15,"a":0.43},{"x":2015,"y":493,"p":"/img/relief/shipwreck-1.webp","w":16,"a":0.33},{"x":1158,"y":2461,"p":"/img/relief/coral-1.webp","w":21,"a":0.38},{"x":2461,"y":2443,"p":"/img/relief/sea_fan-1.webp","w":20,"a":0.36},{"x":2218,"y":2242,"p":"/img/relief/coral-1.webp","w":19,"a":0.36},{"x":601,"y":1205,"p":"/img/relief/conch_shells-1.webp","w":23,"a":0.41},{"x":1287,"y":3533,"p":"/img/relief/coral-2.webp","w":16,"a":0.38},{"x":2069,"y":3297,"p":"/img/relief/kelp-1.webp","w":22,"a":0.32},{"x":2213,"y":1552,"p":"/img/relief/giant_clam-1.webp","w":22,"a":0.41},{"x":501,"y":1078,"p":"/img/relief/conch-1.webp","w":15,"a":0.35},{"x":602,"y":1693,"p":"/img/relief/shipwreck-1.webp","w":14,"a":0.42},{"x":879,"y":3531,"p":"/img/relief/pearl_clam-1.webp","w":18,"a":0.3},{"x":1349,"y":1317,"p":"/img/relief/conch-1.webp","w":23,"a":0.36},{"x":1281,"y":354,"p":"/img/relief/seaweed-1.webp","w":19,"a":0.38},{"x":2444,"y":1315,"p":"/img/relief/coral_tree-1.webp","w":15,"a":0.34},{"x":1205,"y":2443,"p":"/img/relief/kelp_strands-1.webp","w":19,"a":0.38},{"x":388,"y":1880,"p":"/img/relief/coral_basin-1.webp","w":16,"a":0.35},{"x":1514,"y":1476,"p":"/img/relief/coral-2.webp","w":17,"a":0.31},{"x":2467,"y":1690,"p":"/img/relief/anchor-1.webp","w":19,"a":0.31},{"x":525,"y":2702,"p":"/img/relief/pearl_clam-1.webp","w":17,"a":0.35},{"x":795,"y":2480,"p":"/img/relief/kelp-1.webp","w":18,"a":0.39},{"x":934,"y":1443,"p":"/img/relief/coral_basin-1.webp","w":19,"a":0.43},{"x":2067,"y":437,"p":"/img/relief/coral_basin-1.webp","w":23,"a":0.4},{"x":2062,"y":2799,"p":"/img/relief/coral_basin-1.webp","w":17,"a":0.38},{"x":1825,"y":3490,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.36},{"x":2255,"y":3470,"p":"/img/relief/coral_basin-1.webp","w":18,"a":0.34},{"x":664,"y":2098,"p":"/img/relief/seaweed-1.webp","w":15,"a":0.42},{"x":401,"y":2799,"p":"/img/relief/conch_shells-1.webp","w":17,"a":0.36},{"x":542,"y":3525,"p":"/img/relief/coral_tree-1.webp","w":14,"a":0.34},{"x":1206,"y":3320,"p":"/img/relief/pearl_clam-1.webp","w":14,"a":0.4},{"x":495,"y":2401,"p":"/img/relief/anchor-1.webp","w":17,"a":0.4},{"x":2012,"y":3347,"p":"/img/relief/bridge_anchor-1.webp","w":23,"a":0.33},{"x":695,"y":1409,"p":"/img/relief/coral_tree-1.webp","w":22,"a":0.3},{"x":2354,"y":1407,"p":"/img/relief/giant_clam-1.webp","w":16,"a":0.36},{"x":858,"y":2467,"p":"/img/relief/anchor-1.webp","w":23,"a":0.43},{"x":1324,"y":3091,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.34},{"x":1318,"y":1052,"p":"/img/relief/kelp_strands-1.webp","w":14,"a":0.35},{"x":1286,"y":3390,"p":"/img/relief/seaweed-1.webp","w":19,"a":0.43},{"x":1867,"y":2824,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.3},{"x":1351,"y":3470,"p":"/img/relief/coral_tree-1.webp","w":22,"a":0.4},{"x":506,"y":906,"p":"/img/relief/coral-2.webp","w":22,"a":0.34},{"x":1580,"y":3187,"p":"/img/relief/giant_clam-1.webp","w":22,"a":0.4},{"x":434,"y":758,"p":"/img/relief/kelp-1.webp","w":18,"a":0.43},{"x":2393,"y":3232,"p":"/img/relief/bridge_anchor-1.webp","w":23,"a":0.34},{"x":1189,"y":1887,"p":"/img/relief/giant_clam-1.webp","w":21,"a":0.4},{"x":1538,"y":1078,"p":"/img/relief/whale_ribs-1.webp","w":17,"a":0.35},{"x":2320,"y":3200,"p":"/img/relief/seaweed-2.webp","w":17,"a":0.33},{"x":1659,"y":441,"p":"/img/relief/fan_coral-1.webp","w":23,"a":0.36},{"x":434,"y":2267,"p":"/img/relief/whale_ribs-1.webp","w":22,"a":0.31},{"x":934,"y":1844,"p":"/img/relief/pearl_clam-1.webp","w":20,"a":0.4},{"x":636,"y":3056,"p":"/img/relief/seaweed-2.webp","w":16,"a":0.37},{"x":616,"y":2084,"p":"/img/relief/kelp_strands-1.webp","w":17,"a":0.43},{"x":1166,"y":2576,"p":"/img/relief/coral_basin-1.webp","w":20,"a":0.31},{"x":1951,"y":2247,"p":"/img/relief/bridge_anchor-1.webp","w":18,"a":0.41},{"x":653,"y":1887,"p":"/img/relief/pearl_clam-1.webp","w":15,"a":0.41},{"x":1858,"y":2089,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.31},{"x":2276,"y":983,"p":"/img/relief/giant_clam-1.webp","w":16,"a":0.36},{"x":1799,"y":680,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.36},{"x":864,"y":1718,"p":"/img/relief/shipwreck-1.webp","w":19,"a":0.43},{"x":2055,"y":2009,"p":"/img/relief/coral-2.webp","w":16,"a":0.4},{"x":1670,"y":1759,"p":"/img/relief/seaweed-1.webp","w":22,"a":0.39},{"x":1714,"y":1114,"p":"/img/relief/kelp-1.webp","w":14,"a":0.42},{"x":2380,"y":1108,"p":"/img/relief/brain_coral-1.webp","w":16,"a":0.32},{"x":1826,"y":3226,"p":"/img/relief/whale_ribs-1.webp","w":20,"a":0.35},{"x":400,"y":2333,"p":"/img/relief/giant_clam-1.webp","w":20,"a":0.34},{"x":1457,"y":3332,"p":"/img/relief/conch_shells-1.webp","w":16,"a":0.34},{"x":422,"y":1959,"p":"/img/relief/coral-1.webp","w":20,"a":0.34},{"x":1781,"y":772,"p":"/img/relief/seaweed-2.webp","w":15,"a":0.37},{"x":2516,"y":414,"p":"/img/relief/conch-1.webp","w":18,"a":0.38},{"x":1950,"y":1945,"p":"/img/relief/coral-2.webp","w":16,"a":0.31},{"x":953,"y":2044,"p":"/img/relief/giant_clam-1.webp","w":23,"a":0.3},{"x":1076,"y":3461,"p":"/img/relief/fan_coral-1.webp","w":21,"a":0.35},{"x":2501,"y":3409,"p":"/img/relief/coral_tree-1.webp","w":16,"a":0.42},{"x":397,"y":2197,"p":"/img/relief/fan_coral-1.webp","w":17,"a":0.33},{"x":2316,"y":2434,"p":"/img/relief/conch_shells-1.webp","w":21,"a":0.41},{"x":2399,"y":1141,"p":"/img/relief/coral_tree-1.webp","w":15,"a":0.36},{"x":2506,"y":2696,"p":"/img/relief/sea_fan-1.webp","w":22,"a":0.33},{"x":1915,"y":891,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.38},{"x":2261,"y":3384,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.37},{"x":2444,"y":2109,"p":"/img/relief/conch_shells-1.webp","w":17,"a":0.32},{"x":1777,"y":3126,"p":"/img/relief/shipwreck-1.webp","w":16,"a":0.35},{"x":1139,"y":2339,"p":"/img/relief/pearl_clam-1.webp","w":22,"a":0.34},{"x":2086,"y":860,"p":"/img/relief/anchor-1.webp","w":19,"a":0.41},{"x":1686,"y":910,"p":"/img/relief/seaweed-1.webp","w":21,"a":0.32},{"x":807,"y":1945,"p":"/img/relief/fan_coral-1.webp","w":23,"a":0.33},{"x":1651,"y":1186,"p":"/img/relief/conch-1.webp","w":15,"a":0.39},{"x":2368,"y":2278,"p":"/img/relief/kelp_strands-1.webp","w":19,"a":0.39},{"x":1788,"y":843,"p":"/img/relief/bridge_anchor-1.webp","w":14,"a":0.37},{"x":2059,"y":2865,"p":"/img/relief/coral-1.webp","w":15,"a":0.31},{"x":1687,"y":1582,"p":"/img/relief/coral-2.webp","w":20,"a":0.41},{"x":1856,"y":2763,"p":"/img/relief/kelp_strands-1.webp","w":17,"a":0.41},{"x":622,"y":1844,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.31},{"x":2118,"y":3288,"p":"/img/relief/coral_basin-1.webp","w":16,"a":0.37},{"x":835,"y":1561,"p":"/img/relief/coral-2.webp","w":22,"a":0.38},{"x":594,"y":2498,"p":"/img/relief/seaweed-1.webp","w":21,"a":0.31},{"x":2415,"y":523,"p":"/img/relief/coral_tree-1.webp","w":21,"a":0.31},{"x":2507,"y":2115,"p":"/img/relief/conch-1.webp","w":20,"a":0.43},{"x":1456,"y":361,"p":"/img/relief/shipwreck-1.webp","w":19,"a":0.33},{"x":1846,"y":1227,"p":"/img/relief/sea_fan-1.webp","w":16,"a":0.3},{"x":1922,"y":3091,"p":"/img/relief/whale_ribs-1.webp","w":17,"a":0.32},{"x":2395,"y":3088,"p":"/img/relief/coral_basin-1.webp","w":16,"a":0.32},{"x":1014,"y":2040,"p":"/img/relief/seaweed-2.webp","w":14,"a":0.41},{"x":895,"y":2397,"p":"/img/relief/seaweed-1.webp","w":22,"a":0.32},{"x":474,"y":2347,"p":"/img/relief/whale_ribs-1.webp","w":15,"a":0.41},{"x":2073,"y":980,"p":"/img/relief/sea_fan-1.webp","w":18,"a":0.31},{"x":2057,"y":1042,"p":"/img/relief/seaweed-1.webp","w":14,"a":0.41},{"x":396,"y":3211,"p":"/img/relief/seaweed-2.webp","w":15,"a":0.41},{"x":1126,"y":1053,"p":"/img/relief/kelp_strands-1.webp","w":21,"a":0.42},{"x":541,"y":897,"p":"/img/relief/anchor-1.webp","w":14,"a":0.36},{"x":2064,"y":2425,"p":"/img/relief/fan_coral-1.webp","w":15,"a":0.32},{"x":1047,"y":3529,"p":"/img/relief/anchor-1.webp","w":23,"a":0.3},{"x":2186,"y":910,"p":"/img/relief/brain_coral-1.webp","w":19,"a":0.37},{"x":2062,"y":917,"p":"/img/relief/kelp-1.webp","w":17,"a":0.3},{"x":671,"y":1535,"p":"/img/relief/seaweed-2.webp","w":15,"a":0.36},{"x":2134,"y":2836,"p":"/img/relief/coral-2.webp","w":14,"a":0.31},{"x":1760,"y":3217,"p":"/img/relief/seaweed-1.webp","w":23,"a":0.3},{"x":806,"y":2891,"p":"/img/relief/sea_fan-1.webp","w":17,"a":0.37},{"x":1889,"y":775,"p":"/img/relief/kelp-1.webp","w":16,"a":0.41},{"x":1870,"y":574,"p":"/img/relief/coral_tree-1.webp","w":15,"a":0.38},{"x":1449,"y":3521,"p":"/img/relief/bridge_anchor-1.webp","w":19,"a":0.37},{"x":2063,"y":2264,"p":"/img/relief/bridge_anchor-1.webp","w":20,"a":0.35},{"x":1774,"y":426,"p":"/img/relief/conch_shells-1.webp","w":20,"a":0.41},{"x":1922,"y":2745,"p":"/img/relief/coral_tree-1.webp","w":23,"a":0.38},{"x":2050,"y":2088,"p":"/img/relief/bridge_anchor-1.webp","w":16,"a":0.37},{"x":2400,"y":2566,"p":"/img/relief/seaweed-1.webp","w":20,"a":0.36},{"x":879,"y":1842,"p":"/img/relief/sea_fan-1.webp","w":19,"a":0.36},{"x":1330,"y":829,"p":"/img/relief/shipwreck-1.webp","w":14,"a":0.34},{"x":1350,"y":1078,"p":"/img/relief/conch_shells-1.webp","w":21,"a":0.39},{"x":1863,"y":1084,"p":"/img/relief/conch-1.webp","w":19,"a":0.36},{"x":2374,"y":2476,"p":"/img/relief/coral_basin-1.webp","w":18,"a":0.33},{"x":1792,"y":3281,"p":"/img/relief/fan_coral-1.webp","w":21,"a":0.42},{"x":788,"y":1278,"p":"/img/relief/sea_fan-1.webp","w":17,"a":0.42},{"x":2136,"y":2473,"p":"/img/relief/coral-2.webp","w":17,"a":0.34},{"x":2374,"y":878,"p":"/img/relief/brain_coral-1.webp","w":14,"a":0.38},{"x":1923,"y":2839,"p":"/img/relief/coral_tree-1.webp","w":15,"a":0.38},{"x":2409,"y":2155,"p":"/img/relief/conch_shells-1.webp","w":14,"a":0.32},{"x":423,"y":2025,"p":"/img/relief/conch_shells-1.webp","w":16,"a":0.32},{"x":456,"y":3208,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.34},{"x":1880,"y":3523,"p":"/img/relief/coral-2.webp","w":18,"a":0.32},{"x":1930,"y":3341,"p":"/img/relief/coral-2.webp","w":14,"a":0.39},{"x":2341,"y":439,"p":"/img/relief/shipwreck-1.webp","w":14,"a":0.34},{"x":2513,"y":2790,"p":"/img/relief/seaweed-2.webp","w":21,"a":0.31},{"x":1659,"y":1805,"p":"/img/relief/pearl_clam-1.webp","w":15,"a":0.3},{"x":2266,"y":1630,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.35},{"x":752,"y":1359,"p":"/img/relief/kelp-1.webp","w":20,"a":0.33},{"x":2169,"y":380,"p":"/img/relief/coral-1.webp","w":15,"a":0.35},{"x":2503,"y":1818,"p":"/img/relief/coral_tree-1.webp","w":23,"a":0.33},{"x":1598,"y":1559,"p":"/img/relief/brain_coral-1.webp","w":14,"a":0.36},{"x":2461,"y":3002,"p":"/img/relief/coral-1.webp","w":16,"a":0.42},{"x":1663,"y":1492,"p":"/img/relief/kelp-1.webp","w":23,"a":0.42},{"x":1800,"y":2892,"p":"/img/relief/seaweed-2.webp","w":14,"a":0.41},{"x":585,"y":2555,"p":"/img/relief/kelp_strands-1.webp","w":16,"a":0.37},{"x":900,"y":1455,"p":"/img/relief/whale_ribs-1.webp","w":19,"a":0.32},{"x":659,"y":2475,"p":"/img/relief/sea_fan-1.webp","w":21,"a":0.31},{"x":2220,"y":2097,"p":"/img/relief/kelp_strands-1.webp","w":15,"a":0.34},{"x":523,"y":2793,"p":"/img/relief/anchor-1.webp","w":22,"a":0.4},{"x":1510,"y":1038,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.37},{"x":2469,"y":2890,"p":"/img/relief/coral_tree-1.webp","w":23,"a":0.37},{"x":2504,"y":1034,"p":"/img/relief/pearl_clam-1.webp","w":14,"a":0.36},{"x":2471,"y":1539,"p":"/img/relief/conch_shells-1.webp","w":16,"a":0.35},{"x":1280,"y":3335,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.38},{"x":1884,"y":3351,"p":"/img/relief/pearl_clam-1.webp","w":17,"a":0.37},{"x":1873,"y":355,"p":"/img/relief/conch-1.webp","w":22,"a":0.38},{"x":2130,"y":2214,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.42},{"x":2105,"y":1036,"p":"/img/relief/sea_fan-1.webp","w":22,"a":0.32},{"x":1644,"y":1019,"p":"/img/relief/whale_ribs-1.webp","w":20,"a":0.34},{"x":830,"y":2442,"p":"/img/relief/giant_clam-1.webp","w":20,"a":0.38},{"x":1846,"y":1367,"p":"/img/relief/giant_clam-1.webp","w":22,"a":0.42},{"x":2014,"y":1049,"p":"/img/relief/conch-1.webp","w":17,"a":0.33},{"x":1809,"y":1697,"p":"/img/relief/sea_fan-1.webp","w":21,"a":0.33},{"x":2194,"y":2419,"p":"/img/relief/whale_ribs-1.webp","w":16,"a":0.36},{"x":1179,"y":1169,"p":"/img/relief/conch-1.webp","w":17,"a":0.36},{"x":1259,"y":1184,"p":"/img/relief/shipwreck-1.webp","w":19,"a":0.31},{"x":554,"y":724,"p":"/img/relief/anchor-1.webp","w":14,"a":0.33},{"x":2172,"y":634,"p":"/img/relief/seaweed-1.webp","w":19,"a":0.31},{"x":2456,"y":2762,"p":"/img/relief/pearl_clam-1.webp","w":23,"a":0.38},{"x":721,"y":2568,"p":"/img/relief/anchor-1.webp","w":20,"a":0.32},{"x":2502,"y":2220,"p":"/img/relief/seaweed-2.webp","w":14,"a":0.37},{"x":762,"y":2871,"p":"/img/relief/kelp_strands-1.webp","w":22,"a":0.42},{"x":2243,"y":2182,"p":"/img/relief/coral-2.webp","w":19,"a":0.38},{"x":678,"y":776,"p":"/img/relief/whale_ribs-1.webp","w":18,"a":0.33},{"x":615,"y":1433,"p":"/img/relief/coral-2.webp","w":15,"a":0.37},{"x":2141,"y":1171,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.35},{"x":457,"y":3168,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.33},{"x":1323,"y":359,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.39},{"x":2311,"y":1754,"p":"/img/relief/giant_clam-1.webp","w":18,"a":0.31},{"x":751,"y":3198,"p":"/img/relief/coral-1.webp","w":17,"a":0.31},{"x":2199,"y":2353,"p":"/img/relief/fan_coral-1.webp","w":21,"a":0.42},{"x":2445,"y":3490,"p":"/img/relief/pearl_clam-1.webp","w":14,"a":0.33},{"x":2469,"y":2481,"p":"/img/relief/coral-2.webp","w":23,"a":0.41},{"x":1667,"y":653,"p":"/img/relief/anchor-1.webp","w":21,"a":0.3},{"x":2184,"y":2758,"p":"/img/relief/whale_ribs-1.webp","w":18,"a":0.37},{"x":1757,"y":1502,"p":"/img/relief/coral_tree-1.webp","w":19,"a":0.33},{"x":1537,"y":3288,"p":"/img/relief/coral_tree-1.webp","w":21,"a":0.4},{"x":2052,"y":2488,"p":"/img/relief/shipwreck-1.webp","w":18,"a":0.4},{"x":1866,"y":1481,"p":"/img/relief/coral_tree-1.webp","w":22,"a":0.38},{"x":1910,"y":2112,"p":"/img/relief/kelp_strands-1.webp","w":19,"a":0.39},{"x":2341,"y":904,"p":"/img/relief/whale_ribs-1.webp","w":19,"a":0.36},{"x":1531,"y":982,"p":"/img/relief/coral-2.webp","w":15,"a":0.41},{"x":407,"y":3286,"p":"/img/relief/whale_ribs-1.webp","w":23,"a":0.38},{"x":1848,"y":1013,"p":"/img/relief/pearl_clam-1.webp","w":23,"a":0.4},{"x":626,"y":1306,"p":"/img/relief/whale_ribs-1.webp","w":22,"a":0.41},{"x":2352,"y":2971,"p":"/img/relief/sea_fan-1.webp","w":22,"a":0.31},{"x":1265,"y":1450,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.43},{"x":459,"y":2201,"p":"/img/relief/fan_coral-1.webp","w":23,"a":0.42},{"x":2480,"y":3283,"p":"/img/relief/shipwreck-1.webp","w":16,"a":0.42},{"x":2044,"y":2182,"p":"/img/relief/coral_basin-1.webp","w":16,"a":0.4},{"x":1021,"y":3435,"p":"/img/relief/coral_tree-1.webp","w":14,"a":0.34},{"x":2200,"y":1306,"p":"/img/relief/conch_shells-1.webp","w":21,"a":0.34},{"x":662,"y":2577,"p":"/img/relief/conch-1.webp","w":17,"a":0.41},{"x":1606,"y":575,"p":"/img/relief/bridge_anchor-1.webp","w":16,"a":0.42},{"x":2416,"y":2327,"p":"/img/relief/seaweed-2.webp","w":18,"a":0.4},{"x":1925,"y":2533,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.34},{"x":872,"y":2327,"p":"/img/relief/conch_shells-1.webp","w":14,"a":0.37},{"x":900,"y":1741,"p":"/img/relief/kelp_strands-1.webp","w":23,"a":0.32},{"x":1986,"y":3421,"p":"/img/relief/fan_coral-1.webp","w":16,"a":0.35},{"x":1863,"y":3228,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.42},{"x":716,"y":2989,"p":"/img/relief/kelp-1.webp","w":20,"a":0.41},{"x":2392,"y":1346,"p":"/img/relief/shipwreck-1.webp","w":22,"a":0.42},{"x":1862,"y":3172,"p":"/img/relief/seaweed-2.webp","w":21,"a":0.37},{"x":2126,"y":652,"p":"/img/relief/bridge_anchor-1.webp","w":19,"a":0.33},{"x":851,"y":1889,"p":"/img/relief/coral_tree-1.webp","w":14,"a":0.34},{"x":2114,"y":3348,"p":"/img/relief/coral-2.webp","w":22,"a":0.35},{"x":1163,"y":3233,"p":"/img/relief/giant_clam-1.webp","w":21,"a":0.34},{"x":1722,"y":1600,"p":"/img/relief/fan_coral-1.webp","w":16,"a":0.41},{"x":1400,"y":426,"p":"/img/relief/seaweed-2.webp","w":16,"a":0.31},{"x":1858,"y":503,"p":"/img/relief/giant_clam-1.webp","w":14,"a":0.32},{"x":614,"y":1969,"p":"/img/relief/pearl_clam-1.webp","w":20,"a":0.34},{"x":549,"y":1818,"p":"/img/relief/whale_ribs-1.webp","w":19,"a":0.35},{"x":1867,"y":2346,"p":"/img/relief/conch-1.webp","w":16,"a":0.38},{"x":2509,"y":1423,"p":"/img/relief/fan_coral-1.webp","w":14,"a":0.36},{"x":1469,"y":1276,"p":"/img/relief/brain_coral-1.webp","w":21,"a":0.3},{"x":1098,"y":2363,"p":"/img/relief/anchor-1.webp","w":23,"a":0.32},{"x":1602,"y":1629,"p":"/img/relief/shipwreck-1.webp","w":22,"a":0.42},{"x":2171,"y":514,"p":"/img/relief/coral_basin-1.webp","w":17,"a":0.35},{"x":681,"y":2443,"p":"/img/relief/conch_shells-1.webp","w":21,"a":0.39},{"x":1885,"y":2968,"p":"/img/relief/coral-1.webp","w":21,"a":0.36},{"x":1232,"y":766,"p":"/img/relief/shipwreck-1.webp","w":18,"a":0.3},{"x":2212,"y":808,"p":"/img/relief/kelp_strands-1.webp","w":18,"a":0.36},{"x":1083,"y":2414,"p":"/img/relief/kelp_strands-1.webp","w":16,"a":0.36},{"x":996,"y":1763,"p":"/img/relief/seaweed-2.webp","w":14,"a":0.31},{"x":2151,"y":1452,"p":"/img/relief/coral_tree-1.webp","w":19,"a":0.42},{"x":669,"y":2806,"p":"/img/relief/shipwreck-1.webp","w":17,"a":0.37},{"x":2242,"y":2004,"p":"/img/relief/kelp_strands-1.webp","w":21,"a":0.34},{"x":849,"y":1620,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.35},{"x":967,"y":1707,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.37},{"x":1189,"y":3409,"p":"/img/relief/coral-1.webp","w":14,"a":0.34},{"x":558,"y":1232,"p":"/img/relief/fan_coral-1.webp","w":21,"a":0.42},{"x":2076,"y":3369,"p":"/img/relief/coral-1.webp","w":15,"a":0.31},{"x":1989,"y":2553,"p":"/img/relief/bridge_anchor-1.webp","w":23,"a":0.33},{"x":2263,"y":2069,"p":"/img/relief/kelp-1.webp","w":20,"a":0.41},{"x":2498,"y":3086,"p":"/img/relief/giant_clam-1.webp","w":22,"a":0.31},{"x":1958,"y":1018,"p":"/img/relief/conch-1.webp","w":19,"a":0.31},{"x":464,"y":1244,"p":"/img/relief/kelp-1.webp","w":19,"a":0.34},{"x":528,"y":2006,"p":"/img/relief/sea_fan-1.webp","w":16,"a":0.39},{"x":1806,"y":1161,"p":"/img/relief/whale_ribs-1.webp","w":20,"a":0.4},{"x":998,"y":1634,"p":"/img/relief/kelp_strands-1.webp","w":18,"a":0.41},{"x":2308,"y":3290,"p":"/img/relief/seaweed-1.webp","w":15,"a":0.38},{"x":1349,"y":3346,"p":"/img/relief/seaweed-1.webp","w":18,"a":0.41},{"x":1557,"y":624,"p":"/img/relief/whale_ribs-1.webp","w":16,"a":0.34},{"x":2350,"y":1852,"p":"/img/relief/anchor-1.webp","w":19,"a":0.37},{"x":1466,"y":3201,"p":"/img/relief/kelp_strands-1.webp","w":23,"a":0.43},{"x":702,"y":2364,"p":"/img/relief/seaweed-1.webp","w":18,"a":0.41},{"x":726,"y":2472,"p":"/img/relief/shipwreck-1.webp","w":14,"a":0.4},{"x":1163,"y":3293,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.31},{"x":2186,"y":1114,"p":"/img/relief/coral-2.webp","w":16,"a":0.36},{"x":2064,"y":1143,"p":"/img/relief/kelp_strands-1.webp","w":22,"a":0.36},{"x":2398,"y":1826,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.35},{"x":592,"y":1733,"p":"/img/relief/coral-1.webp","w":17,"a":0.42},{"x":2341,"y":2072,"p":"/img/relief/shipwreck-1.webp","w":16,"a":0.4},{"x":1971,"y":2499,"p":"/img/relief/conch-1.webp","w":16,"a":0.31},{"x":916,"y":2704,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.33},{"x":2061,"y":2707,"p":"/img/relief/coral_tree-1.webp","w":23,"a":0.3},{"x":957,"y":2354,"p":"/img/relief/giant_clam-1.webp","w":21,"a":0.31},{"x":990,"y":2670,"p":"/img/relief/pearl_clam-1.webp","w":19,"a":0.36},{"x":1852,"y":1176,"p":"/img/relief/seaweed-2.webp","w":17,"a":0.33},{"x":1793,"y":575,"p":"/img/relief/coral_basin-1.webp","w":19,"a":0.3},{"x":2079,"y":780,"p":"/img/relief/coral-2.webp","w":17,"a":0.31},{"x":918,"y":1498,"p":"/img/relief/kelp_strands-1.webp","w":22,"a":0.36},{"x":498,"y":1965,"p":"/img/relief/coral-2.webp","w":16,"a":0.42},{"x":2175,"y":2567,"p":"/img/relief/kelp-1.webp","w":23,"a":0.35},{"x":2071,"y":2225,"p":"/img/relief/bridge_anchor-1.webp","w":18,"a":0.38},{"x":1200,"y":3261,"p":"/img/relief/coral_tree-1.webp","w":20,"a":0.42},{"x":1187,"y":2093,"p":"/img/relief/giant_clam-1.webp","w":21,"a":0.35},{"x":2121,"y":367,"p":"/img/relief/sea_fan-1.webp","w":19,"a":0.41},{"x":1884,"y":2496,"p":"/img/relief/giant_clam-1.webp","w":22,"a":0.36},{"x":2187,"y":2026,"p":"/img/relief/anchor-1.webp","w":19,"a":0.41},{"x":615,"y":2233,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.36},{"x":2200,"y":2133,"p":"/img/relief/kelp-1.webp","w":14,"a":0.31},{"x":943,"y":1880,"p":"/img/relief/conch-1.webp","w":17,"a":0.4},{"x":1987,"y":717,"p":"/img/relief/coral_basin-1.webp","w":17,"a":0.31},{"x":2203,"y":694,"p":"/img/relief/sea_fan-1.webp","w":23,"a":0.32},{"x":2136,"y":842,"p":"/img/relief/seaweed-1.webp","w":22,"a":0.38},{"x":806,"y":2793,"p":"/img/relief/kelp-1.webp","w":21,"a":0.4},{"x":2515,"y":755,"p":"/img/relief/coral-1.webp","w":22,"a":0.39},{"x":1246,"y":2560,"p":"/img/relief/fan_coral-1.webp","w":19,"a":0.43},{"x":2438,"y":2641,"p":"/img/relief/sea_fan-1.webp","w":14,"a":0.39},{"x":436,"y":1380,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.34},{"x":1644,"y":3300,"p":"/img/relief/coral-2.webp","w":22,"a":0.4},{"x":1794,"y":1223,"p":"/img/relief/fan_coral-1.webp","w":17,"a":0.32},{"x":1277,"y":1346,"p":"/img/relief/sea_fan-1.webp","w":23,"a":0.31},{"x":533,"y":3340,"p":"/img/relief/anchor-1.webp","w":19,"a":0.39},{"x":2387,"y":2800,"p":"/img/relief/shipwreck-1.webp","w":19,"a":0.42},{"x":486,"y":3366,"p":"/img/relief/fan_coral-1.webp","w":15,"a":0.32},{"x":538,"y":945,"p":"/img/relief/coral-1.webp","w":22,"a":0.34},{"x":1225,"y":1983,"p":"/img/relief/conch-1.webp","w":14,"a":0.33},{"x":1073,"y":1737,"p":"/img/relief/seaweed-1.webp","w":14,"a":0.37},{"x":590,"y":2414,"p":"/img/relief/coral_tree-1.webp","w":19,"a":0.36},{"x":787,"y":2237,"p":"/img/relief/shipwreck-1.webp","w":22,"a":0.3},{"x":623,"y":2373,"p":"/img/relief/anchor-1.webp","w":16,"a":0.31},{"x":2504,"y":370,"p":"/img/relief/bridge_anchor-1.webp","w":15,"a":0.32},{"x":1760,"y":2178,"p":"/img/relief/seaweed-2.webp","w":20,"a":0.36},{"x":1245,"y":2298,"p":"/img/relief/coral-2.webp","w":15,"a":0.35},{"x":1317,"y":2404,"p":"/img/relief/pearl_clam-1.webp","w":20,"a":0.37},{"x":1604,"y":701,"p":"/img/relief/shipwreck-1.webp","w":22,"a":0.38},{"x":1741,"y":1815,"p":"/img/relief/coral_tree-1.webp","w":15,"a":0.35},{"x":1821,"y":2565,"p":"/img/relief/whale_ribs-1.webp","w":14,"a":0.38},{"x":555,"y":1052,"p":"/img/relief/conch-1.webp","w":17,"a":0.43},{"x":2242,"y":2552,"p":"/img/relief/kelp_strands-1.webp","w":18,"a":0.38},{"x":2456,"y":1838,"p":"/img/relief/kelp-1.webp","w":23,"a":0.39},{"x":759,"y":2675,"p":"/img/relief/conch-1.webp","w":20,"a":0.32},{"x":2237,"y":1483,"p":"/img/relief/shipwreck-1.webp","w":17,"a":0.36},{"x":1995,"y":1484,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.32},{"x":2314,"y":2474,"p":"/img/relief/coral-2.webp","w":18,"a":0.42},{"x":2511,"y":713,"p":"/img/relief/whale_ribs-1.webp","w":17,"a":0.41},{"x":585,"y":2687,"p":"/img/relief/bridge_anchor-1.webp","w":14,"a":0.4},{"x":822,"y":1367,"p":"/img/relief/bridge_anchor-1.webp","w":18,"a":0.31},{"x":1095,"y":2231,"p":"/img/relief/seaweed-2.webp","w":23,"a":0.38},{"x":412,"y":1707,"p":"/img/relief/coral_basin-1.webp","w":23,"a":0.37},{"x":1153,"y":1337,"p":"/img/relief/fan_coral-1.webp","w":17,"a":0.43},{"x":608,"y":1482,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.4},{"x":796,"y":1714,"p":"/img/relief/kelp-1.webp","w":16,"a":0.39},{"x":548,"y":2409,"p":"/img/relief/seaweed-2.webp","w":20,"a":0.36},{"x":1824,"y":2926,"p":"/img/relief/giant_clam-1.webp","w":17,"a":0.42},{"x":1488,"y":3428,"p":"/img/relief/pearl_clam-1.webp","w":17,"a":0.41},{"x":1455,"y":3132,"p":"/img/relief/kelp_strands-1.webp","w":21,"a":0.31},{"x":1265,"y":1953,"p":"/img/relief/seaweed-2.webp","w":17,"a":0.36},{"x":526,"y":3222,"p":"/img/relief/pearl_clam-1.webp","w":19,"a":0.32},{"x":2215,"y":3487,"p":"/img/relief/seaweed-2.webp","w":23,"a":0.32},{"x":1988,"y":1246,"p":"/img/relief/coral-1.webp","w":14,"a":0.42},{"x":2241,"y":1286,"p":"/img/relief/seaweed-2.webp","w":21,"a":0.33},{"x":2311,"y":3490,"p":"/img/relief/sea_fan-1.webp","w":22,"a":0.43},{"x":2393,"y":3163,"p":"/img/relief/sea_fan-1.webp","w":15,"a":0.38},{"x":1861,"y":954,"p":"/img/relief/whale_ribs-1.webp","w":22,"a":0.41},{"x":1486,"y":1382,"p":"/img/relief/coral-2.webp","w":18,"a":0.36},{"x":403,"y":2754,"p":"/img/relief/seaweed-2.webp","w":15,"a":0.33},{"x":2485,"y":3125,"p":"/img/relief/conch_shells-1.webp","w":22,"a":0.33},{"x":1574,"y":3060,"p":"/img/relief/conch_shells-1.webp","w":15,"a":0.42},{"x":1867,"y":2001,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.34},{"x":1423,"y":706,"p":"/img/relief/coral_basin-1.webp","w":15,"a":0.37},{"x":2273,"y":2202,"p":"/img/relief/coral_basin-1.webp","w":17,"a":0.39},{"x":2038,"y":2347,"p":"/img/relief/seaweed-1.webp","w":22,"a":0.39},{"x":1163,"y":2657,"p":"/img/relief/whale_ribs-1.webp","w":15,"a":0.41},{"x":2520,"y":580,"p":"/img/relief/bridge_anchor-1.webp","w":21,"a":0.35},{"x":1028,"y":3359,"p":"/img/relief/seaweed-2.webp","w":20,"a":0.39},{"x":2516,"y":2577,"p":"/img/relief/coral-1.webp","w":20,"a":0.37},{"x":2370,"y":1561,"p":"/img/relief/seaweed-2.webp","w":16,"a":0.4},{"x":2305,"y":3024,"p":"/img/relief/giant_clam-1.webp","w":19,"a":0.42},{"x":1852,"y":1536,"p":"/img/relief/anchor-1.webp","w":21,"a":0.38},{"x":1088,"y":1680,"p":"/img/relief/coral_tree-1.webp","w":17,"a":0.33},{"x":721,"y":1755,"p":"/img/relief/kelp-1.webp","w":21,"a":0.3},{"x":2402,"y":725,"p":"/img/relief/sea_fan-1.webp","w":18,"a":0.42},{"x":2379,"y":583,"p":"/img/relief/coral_basin-1.webp","w":23,"a":0.4},{"x":480,"y":2024,"p":"/img/relief/coral-1.webp","w":20,"a":0.33},{"x":2511,"y":621,"p":"/img/relief/whale_ribs-1.webp","w":21,"a":0.38},{"x":1740,"y":3266,"p":"/img/relief/coral_tree-1.webp","w":23,"a":0.31},{"x":720,"y":2792,"p":"/img/relief/conch_shells-1.webp","w":15,"a":0.35},{"x":1879,"y":2132,"p":"/img/relief/coral_basin-1.webp","w":23,"a":0.36},{"x":759,"y":1237,"p":"/img/relief/anchor-1.webp","w":16,"a":0.43},{"x":2022,"y":663,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.41},{"x":1938,"y":431,"p":"/img/relief/kelp_strands-1.webp","w":19,"a":0.37},{"x":1206,"y":2596,"p":"/img/relief/conch-1.webp","w":20,"a":0.39},{"x":1274,"y":3250,"p":"/img/relief/whale_ribs-1.webp","w":18,"a":0.42},{"x":2382,"y":1700,"p":"/img/relief/pearl_clam-1.webp","w":16,"a":0.37},{"x":1913,"y":501,"p":"/img/relief/kelp-1.webp","w":15,"a":0.41},{"x":1912,"y":3169,"p":"/img/relief/kelp-1.webp","w":21,"a":0.43},{"x":2351,"y":1254,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.31},{"x":919,"y":1562,"p":"/img/relief/seaweed-1.webp","w":23,"a":0.31},{"x":2137,"y":2704,"p":"/img/relief/kelp-1.webp","w":16,"a":0.36},{"x":2370,"y":1620,"p":"/img/relief/anchor-1.webp","w":15,"a":0.34},{"x":2001,"y":2038,"p":"/img/relief/seaweed-1.webp","w":18,"a":0.35},{"x":2336,"y":381,"p":"/img/relief/conch_shells-1.webp","w":16,"a":0.41},{"x":1449,"y":1050,"p":"/img/relief/seaweed-2.webp","w":21,"a":0.3},{"x":1157,"y":1760,"p":"/img/relief/anchor-1.webp","w":22,"a":0.39},{"x":1818,"y":2432,"p":"/img/relief/coral_basin-1.webp","w":19,"a":0.32},{"x":543,"y":2147,"p":"/img/relief/shipwreck-1.webp","w":22,"a":0.31},{"x":1929,"y":1337,"p":"/img/relief/seaweed-1.webp","w":20,"a":0.33},{"x":696,"y":1223,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.39},{"x":460,"y":1413,"p":"/img/relief/bridge_anchor-1.webp","w":19,"a":0.42},{"x":1749,"y":1342,"p":"/img/relief/giant_clam-1.webp","w":14,"a":0.3},{"x":1707,"y":577,"p":"/img/relief/coral_tree-1.webp","w":19,"a":0.42},{"x":1789,"y":958,"p":"/img/relief/whale_ribs-1.webp","w":14,"a":0.32},{"x":2146,"y":2769,"p":"/img/relief/anchor-1.webp","w":19,"a":0.4},{"x":386,"y":1579,"p":"/img/relief/coral-1.webp","w":15,"a":0.34},{"x":1724,"y":1216,"p":"/img/relief/coral-2.webp","w":14,"a":0.36},{"x":956,"y":2425,"p":"/img/relief/brain_coral-1.webp","w":22,"a":0.32},{"x":854,"y":1320,"p":"/img/relief/kelp_strands-1.webp","w":14,"a":0.37},{"x":682,"y":1651,"p":"/img/relief/kelp-1.webp","w":22,"a":0.31},{"x":2002,"y":2668,"p":"/img/relief/coral_basin-1.webp","w":16,"a":0.32},{"x":549,"y":765,"p":"/img/relief/coral-1.webp","w":20,"a":0.36},{"x":1682,"y":3390,"p":"/img/relief/coral-1.webp","w":20,"a":0.31},{"x":2457,"y":2925,"p":"/img/relief/seaweed-1.webp","w":19,"a":0.39},{"x":2512,"y":2260,"p":"/img/relief/conch_shells-1.webp","w":15,"a":0.34},{"x":2286,"y":1114,"p":"/img/relief/pearl_clam-1.webp","w":16,"a":0.33},{"x":820,"y":2147,"p":"/img/relief/coral-1.webp","w":19,"a":0.3},{"x":2376,"y":1780,"p":"/img/relief/pearl_clam-1.webp","w":15,"a":0.34},{"x":1000,"y":1680,"p":"/img/relief/bridge_anchor-1.webp","w":17,"a":0.31},{"x":1180,"y":2360,"p":"/img/relief/pearl_clam-1.webp","w":16,"a":0.42},{"x":398,"y":1452,"p":"/img/relief/bridge_anchor-1.webp","w":23,"a":0.39},{"x":1758,"y":2906,"p":"/img/relief/coral-2.webp","w":22,"a":0.3},{"x":887,"y":2294,"p":"/img/relief/whale_ribs-1.webp","w":20,"a":0.38},{"x":1927,"y":1579,"p":"/img/relief/coral_tree-1.webp","w":20,"a":0.36},{"x":2475,"y":908,"p":"/img/relief/fan_coral-1.webp","w":17,"a":0.38},{"x":1723,"y":693,"p":"/img/relief/giant_clam-1.webp","w":14,"a":0.32},{"x":1800,"y":2014,"p":"/img/relief/pearl_clam-1.webp","w":20,"a":0.33},{"x":1773,"y":1885,"p":"/img/relief/kelp_strands-1.webp","w":16,"a":0.36},{"x":923,"y":2788,"p":"/img/relief/coral-1.webp","w":17,"a":0.3},{"x":672,"y":1181,"p":"/img/relief/kelp_strands-1.webp","w":19,"a":0.32},{"x":860,"y":2100,"p":"/img/relief/coral_tree-1.webp","w":17,"a":0.41},{"x":1474,"y":1227,"p":"/img/relief/conch-1.webp","w":15,"a":0.41},{"x":796,"y":2286,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.34},{"x":2354,"y":1952,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.33},{"x":2019,"y":1090,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.36},{"x":2324,"y":3162,"p":"/img/relief/brain_coral-1.webp","w":20,"a":0.41},{"x":1658,"y":1230,"p":"/img/relief/whale_ribs-1.webp","w":16,"a":0.39},{"x":2064,"y":1090,"p":"/img/relief/giant_clam-1.webp","w":21,"a":0.33},{"x":1022,"y":2553,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.37},{"x":2114,"y":769,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.42},{"x":1646,"y":494,"p":"/img/relief/coral-1.webp","w":15,"a":0.4},{"x":2053,"y":3539,"p":"/img/relief/coral-1.webp","w":16,"a":0.41},{"x":1927,"y":1910,"p":"/img/relief/giant_clam-1.webp","w":18,"a":0.42},{"x":2189,"y":2638,"p":"/img/relief/seaweed-1.webp","w":20,"a":0.34},{"x":1871,"y":3399,"p":"/img/relief/fan_coral-1.webp","w":19,"a":0.4},{"x":1743,"y":1864,"p":"/img/relief/pearl_clam-1.webp","w":19,"a":0.38},{"x":1615,"y":3479,"p":"/img/relief/brain_coral-1.webp","w":14,"a":0.41},{"x":945,"y":2496,"p":"/img/relief/anchor-1.webp","w":17,"a":0.32},{"x":1018,"y":2207,"p":"/img/relief/seaweed-2.webp","w":20,"a":0.31},{"x":1950,"y":653,"p":"/img/relief/coral-1.webp","w":14,"a":0.34},{"x":1686,"y":2923,"p":"/img/relief/sea_fan-1.webp","w":16,"a":0.35},{"x":1950,"y":1185,"p":"/img/relief/conch-1.webp","w":16,"a":0.32},{"x":590,"y":2832,"p":"/img/relief/shipwreck-1.webp","w":18,"a":0.36},{"x":2059,"y":1935,"p":"/img/relief/giant_clam-1.webp","w":19,"a":0.32},{"x":1147,"y":1960,"p":"/img/relief/seaweed-1.webp","w":21,"a":0.36},{"x":496,"y":1382,"p":"/img/relief/fan_coral-1.webp","w":14,"a":0.35},{"x":2269,"y":502,"p":"/img/relief/anchor-1.webp","w":23,"a":0.31},{"x":2177,"y":1057,"p":"/img/relief/whale_ribs-1.webp","w":19,"a":0.4},{"x":1069,"y":2680,"p":"/img/relief/coral-1.webp","w":20,"a":0.33},{"x":389,"y":1154,"p":"/img/relief/bridge_anchor-1.webp","w":17,"a":0.41},{"x":675,"y":1952,"p":"/img/relief/conch-1.webp","w":18,"a":0.36},{"x":1941,"y":394,"p":"/img/relief/coral_tree-1.webp","w":21,"a":0.33},{"x":1553,"y":3137,"p":"/img/relief/coral_tree-1.webp","w":16,"a":0.39},{"x":817,"y":2642,"p":"/img/relief/shipwreck-1.webp","w":16,"a":0.4},{"x":1845,"y":1688,"p":"/img/relief/bridge_anchor-1.webp","w":16,"a":0.39},{"x":2468,"y":1441,"p":"/img/relief/brain_coral-1.webp","w":19,"a":0.33},{"x":968,"y":2597,"p":"/img/relief/coral_basin-1.webp","w":20,"a":0.35},{"x":2004,"y":1584,"p":"/img/relief/bridge_anchor-1.webp","w":20,"a":0.33},{"x":1260,"y":1313,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.36},{"x":2397,"y":844,"p":"/img/relief/whale_ribs-1.webp","w":20,"a":0.37},{"x":2131,"y":1098,"p":"/img/relief/kelp_strands-1.webp","w":16,"a":0.37},{"x":815,"y":2688,"p":"/img/relief/shipwreck-1.webp","w":18,"a":0.31},{"x":1379,"y":354,"p":"/img/relief/conch-1.webp","w":22,"a":0.42},{"x":751,"y":2291,"p":"/img/relief/giant_clam-1.webp","w":19,"a":0.3},{"x":2203,"y":1975,"p":"/img/relief/kelp-1.webp","w":18,"a":0.39},{"x":2465,"y":3230,"p":"/img/relief/coral-1.webp","w":14,"a":0.4},{"x":1609,"y":1489,"p":"/img/relief/fan_coral-1.webp","w":18,"a":0.3},{"x":1446,"y":3258,"p":"/img/relief/whale_ribs-1.webp","w":19,"a":0.39},{"x":967,"y":3405,"p":"/img/relief/coral_tree-1.webp","w":17,"a":0.35},{"x":2326,"y":1611,"p":"/img/relief/sea_fan-1.webp","w":22,"a":0.36},{"x":2212,"y":1220,"p":"/img/relief/seaweed-2.webp","w":23,"a":0.35},{"x":996,"y":2157,"p":"/img/relief/conch_shells-1.webp","w":14,"a":0.35},{"x":739,"y":3529,"p":"/img/relief/conch-1.webp","w":14,"a":0.41},{"x":2306,"y":2017,"p":"/img/relief/seaweed-2.webp","w":20,"a":0.32},{"x":1132,"y":2142,"p":"/img/relief/coral-2.webp","w":18,"a":0.34},{"x":2254,"y":3527,"p":"/img/relief/seaweed-2.webp","w":22,"a":0.3},{"x":2125,"y":1486,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.38},{"x":1716,"y":817,"p":"/img/relief/conch_shells-1.webp","w":20,"a":0.41},{"x":653,"y":1471,"p":"/img/relief/bridge_anchor-1.webp","w":19,"a":0.35},{"x":636,"y":855,"p":"/img/relief/pearl_clam-1.webp","w":21,"a":0.34},{"x":1977,"y":2769,"p":"/img/relief/coral_tree-1.webp","w":16,"a":0.41},{"x":2432,"y":1181,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.37},{"x":1620,"y":953,"p":"/img/relief/kelp-1.webp","w":19,"a":0.37},{"x":2139,"y":2002,"p":"/img/relief/seaweed-2.webp","w":18,"a":0.39},{"x":1977,"y":1441,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.41},{"x":1805,"y":3423,"p":"/img/relief/coral-2.webp","w":20,"a":0.39},{"x":419,"y":3537,"p":"/img/relief/bridge_anchor-1.webp","w":19,"a":0.32},{"x":1924,"y":577,"p":"/img/relief/pearl_clam-1.webp","w":20,"a":0.31},{"x":1326,"y":3529,"p":"/img/relief/kelp-1.webp","w":21,"a":0.32},{"x":2375,"y":2091,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.43},{"x":782,"y":1472,"p":"/img/relief/fan_coral-1.webp","w":16,"a":0.4},{"x":875,"y":2175,"p":"/img/relief/conch_shells-1.webp","w":20,"a":0.39},{"x":561,"y":1972,"p":"/img/relief/pearl_clam-1.webp","w":23,"a":0.34},{"x":1058,"y":2019,"p":"/img/relief/shipwreck-1.webp","w":15,"a":0.3},{"x":1392,"y":1026,"p":"/img/relief/giant_clam-1.webp","w":17,"a":0.32},{"x":2457,"y":1053,"p":"/img/relief/whale_ribs-1.webp","w":21,"a":0.35},{"x":1842,"y":878,"p":"/img/relief/conch-1.webp","w":14,"a":0.41},{"x":2220,"y":3132,"p":"/img/relief/kelp-1.webp","w":18,"a":0.4},{"x":736,"y":1974,"p":"/img/relief/anchor-1.webp","w":22,"a":0.37},{"x":1005,"y":1543,"p":"/img/relief/bridge_anchor-1.webp","w":20,"a":0.34},{"x":2022,"y":2413,"p":"/img/relief/seaweed-1.webp","w":17,"a":0.39},{"x":1889,"y":1295,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.41},{"x":744,"y":1169,"p":"/img/relief/sea_fan-1.webp","w":22,"a":0.35},{"x":2265,"y":3189,"p":"/img/relief/brain_coral-1.webp","w":15,"a":0.31},{"x":2282,"y":463,"p":"/img/relief/sea_fan-1.webp","w":14,"a":0.41},{"x":500,"y":3524,"p":"/img/relief/coral_basin-1.webp","w":15,"a":0.37},{"x":461,"y":2544,"p":"/img/relief/fan_coral-1.webp","w":14,"a":0.43},{"x":595,"y":2047,"p":"/img/relief/sea_fan-1.webp","w":18,"a":0.37},{"x":1996,"y":968,"p":"/img/relief/seaweed-2.webp","w":17,"a":0.42},{"x":472,"y":941,"p":"/img/relief/kelp_strands-1.webp","w":18,"a":0.35},{"x":660,"y":2022,"p":"/img/relief/coral_basin-1.webp","w":15,"a":0.3},{"x":2180,"y":2681,"p":"/img/relief/kelp_strands-1.webp","w":22,"a":0.4},{"x":756,"y":2012,"p":"/img/relief/anchor-1.webp","w":21,"a":0.34},{"x":1982,"y":1638,"p":"/img/relief/brain_coral-1.webp","w":17,"a":0.36},{"x":1561,"y":500,"p":"/img/relief/conch-1.webp","w":18,"a":0.4},{"x":1783,"y":614,"p":"/img/relief/bridge_anchor-1.webp","w":21,"a":0.42},{"x":460,"y":1315,"p":"/img/relief/anchor-1.webp","w":18,"a":0.36},{"x":1798,"y":2159,"p":"/img/relief/coral-1.webp","w":20,"a":0.34},{"x":1885,"y":416,"p":"/img/relief/conch_shells-1.webp","w":17,"a":0.38},{"x":2126,"y":1908,"p":"/img/relief/kelp_strands-1.webp","w":23,"a":0.42},{"x":717,"y":1703,"p":"/img/relief/sea_fan-1.webp","w":23,"a":0.33},{"x":1916,"y":2328,"p":"/img/relief/coral-2.webp","w":22,"a":0.31},{"x":483,"y":1695,"p":"/img/relief/coral-2.webp","w":20,"a":0.36},{"x":415,"y":2440,"p":"/img/relief/conch-1.webp","w":23,"a":0.34},{"x":572,"y":3485,"p":"/img/relief/sea_fan-1.webp","w":19,"a":0.38},{"x":2369,"y":2683,"p":"/img/relief/brain_coral-1.webp","w":22,"a":0.36},{"x":738,"y":1899,"p":"/img/relief/pearl_clam-1.webp","w":15,"a":0.42},{"x":1685,"y":3342,"p":"/img/relief/seaweed-2.webp","w":17,"a":0.3},{"x":1861,"y":715,"p":"/img/relief/coral-1.webp","w":22,"a":0.31},{"x":403,"y":1614,"p":"/img/relief/shipwreck-1.webp","w":21,"a":0.38},{"x":2499,"y":2972,"p":"/img/relief/shipwreck-1.webp","w":21,"a":0.33},{"x":1399,"y":1382,"p":"/img/relief/kelp-1.webp","w":21,"a":0.4},{"x":1930,"y":1271,"p":"/img/relief/brain_coral-1.webp","w":23,"a":0.36},{"x":2323,"y":2335,"p":"/img/relief/bridge_anchor-1.webp","w":17,"a":0.36},{"x":611,"y":2730,"p":"/img/relief/bridge_anchor-1.webp","w":19,"a":0.35},{"x":1215,"y":1834,"p":"/img/relief/seaweed-1.webp","w":20,"a":0.35},{"x":999,"y":2429,"p":"/img/relief/coral_basin-1.webp","w":17,"a":0.39},{"x":1918,"y":3532,"p":"/img/relief/coral-2.webp","w":19,"a":0.32},{"x":1360,"y":1501,"p":"/img/relief/seaweed-1.webp","w":22,"a":0.35},{"x":506,"y":2086,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.36},{"x":2474,"y":2665,"p":"/img/relief/conch_shells-1.webp","w":23,"a":0.43},{"x":702,"y":1370,"p":"/img/relief/anchor-1.webp","w":22,"a":0.36},{"x":1599,"y":1693,"p":"/img/relief/pearl_clam-1.webp","w":16,"a":0.37},{"x":2469,"y":1885,"p":"/img/relief/shipwreck-1.webp","w":19,"a":0.32},{"x":792,"y":1636,"p":"/img/relief/coral_tree-1.webp","w":18,"a":0.38},{"x":1197,"y":3516,"p":"/img/relief/whale_ribs-1.webp","w":16,"a":0.37},{"x":2327,"y":2133,"p":"/img/relief/fan_coral-1.webp","w":19,"a":0.38},{"x":2260,"y":702,"p":"/img/relief/coral_tree-1.webp","w":22,"a":0.33},{"x":2118,"y":1354,"p":"/img/relief/conch-1.webp","w":15,"a":0.42},{"x":1693,"y":1280,"p":"/img/relief/coral-1.webp","w":20,"a":0.3},{"x":1946,"y":2286,"p":"/img/relief/coral_basin-1.webp","w":15,"a":0.37},{"x":469,"y":817,"p":"/img/relief/pearl_clam-1.webp","w":18,"a":0.42},{"x":1944,"y":1616,"p":"/img/relief/pearl_clam-1.webp","w":18,"a":0.37},{"x":1321,"y":941,"p":"/img/relief/sea_fan-1.webp","w":15,"a":0.32},{"x":1626,"y":1278,"p":"/img/relief/whale_ribs-1.webp","w":16,"a":0.34},{"x":1250,"y":879,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.34},{"x":2186,"y":754,"p":"/img/relief/pearl_clam-1.webp","w":23,"a":0.34},{"x":2465,"y":2569,"p":"/img/relief/sea_fan-1.webp","w":18,"a":0.36},{"x":1557,"y":1581,"p":"/img/relief/sea_fan-1.webp","w":18,"a":0.4},{"x":1481,"y":828,"p":"/img/relief/seaweed-1.webp","w":16,"a":0.4},{"x":1127,"y":2438,"p":"/img/relief/coral-2.webp","w":18,"a":0.39},{"x":796,"y":1876,"p":"/img/relief/sea_fan-1.webp","w":20,"a":0.36},{"x":1860,"y":2871,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.39},{"x":604,"y":2609,"p":"/img/relief/kelp_strands-1.webp","w":15,"a":0.42},{"x":467,"y":3021,"p":"/img/relief/fan_coral-1.webp","w":14,"a":0.33},{"x":2509,"y":1702,"p":"/img/relief/coral-2.webp","w":18,"a":0.43},{"x":729,"y":2133,"p":"/img/relief/seaweed-2.webp","w":22,"a":0.38},{"x":1070,"y":1899,"p":"/img/relief/coral-2.webp","w":14,"a":0.32},{"x":738,"y":2333,"p":"/img/relief/brain_coral-1.webp","w":22,"a":0.4},{"x":406,"y":964,"p":"/img/relief/anchor-1.webp","w":15,"a":0.32},{"x":827,"y":3528,"p":"/img/relief/anchor-1.webp","w":22,"a":0.35},{"x":1786,"y":1311,"p":"/img/relief/fan_coral-1.webp","w":16,"a":0.42},{"x":554,"y":2747,"p":"/img/relief/conch-1.webp","w":18,"a":0.36},{"x":1195,"y":2171,"p":"/img/relief/coral_tree-1.webp","w":21,"a":0.34},{"x":1388,"y":1296,"p":"/img/relief/coral_tree-1.webp","w":21,"a":0.42},{"x":662,"y":3478,"p":"/img/relief/fan_coral-1.webp","w":23,"a":0.34},{"x":2509,"y":1772,"p":"/img/relief/coral-2.webp","w":16,"a":0.37},{"x":491,"y":1804,"p":"/img/relief/pearl_clam-1.webp","w":17,"a":0.4},{"x":2441,"y":2042,"p":"/img/relief/bridge_anchor-1.webp","w":16,"a":0.3},{"x":2132,"y":726,"p":"/img/relief/bridge_anchor-1.webp","w":15,"a":0.37},{"x":2024,"y":554,"p":"/img/relief/seaweed-1.webp","w":21,"a":0.4},{"x":738,"y":1455,"p":"/img/relief/bridge_anchor-1.webp","w":17,"a":0.41},{"x":2106,"y":1965,"p":"/img/relief/bridge_anchor-1.webp","w":18,"a":0.42},{"x":696,"y":2612,"p":"/img/relief/giant_clam-1.webp","w":15,"a":0.32},{"x":1977,"y":1896,"p":"/img/relief/coral_basin-1.webp","w":17,"a":0.32},{"x":1822,"y":925,"p":"/img/relief/fan_coral-1.webp","w":21,"a":0.36},{"x":541,"y":1605,"p":"/img/relief/bridge_anchor-1.webp","w":22,"a":0.33},{"x":544,"y":2546,"p":"/img/relief/giant_clam-1.webp","w":19,"a":0.39},{"x":598,"y":3302,"p":"/img/relief/seaweed-1.webp","w":20,"a":0.34},{"x":1946,"y":2468,"p":"/img/relief/coral-1.webp","w":19,"a":0.33},{"x":1062,"y":1813,"p":"/img/relief/whale_ribs-1.webp","w":22,"a":0.38},{"x":1913,"y":1499,"p":"/img/relief/coral_basin-1.webp","w":18,"a":0.36},{"x":2378,"y":950,"p":"/img/relief/conch-1.webp","w":18,"a":0.38},{"x":570,"y":2592,"p":"/img/relief/sea_fan-1.webp","w":23,"a":0.36},{"x":751,"y":1298,"p":"/img/relief/brain_coral-1.webp","w":21,"a":0.3},{"x":633,"y":2884,"p":"/img/relief/kelp-1.webp","w":20,"a":0.4},{"x":1606,"y":1377,"p":"/img/relief/coral-2.webp","w":16,"a":0.41},{"x":1616,"y":790,"p":"/img/relief/kelp-1.webp","w":16,"a":0.4},{"x":1921,"y":3466,"p":"/img/relief/coral-1.webp","w":22,"a":0.32},{"x":2417,"y":1282,"p":"/img/relief/seaweed-2.webp","w":19,"a":0.41},{"x":1069,"y":902,"p":"/img/relief/fan_coral-1.webp","w":22,"a":0.42},{"x":760,"y":1653,"p":"/img/relief/bridge_anchor-1.webp","w":16,"a":0.35},{"x":1954,"y":2155,"p":"/img/relief/bridge_anchor-1.webp","w":17,"a":0.42},{"x":1395,"y":1472,"p":"/img/relief/coral-2.webp","w":22,"a":0.31},{"x":1847,"y":2272,"p":"/img/relief/pearl_clam-1.webp","w":20,"a":0.36},{"x":652,"y":1720,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.32},{"x":1212,"y":1024,"p":"/img/relief/coral-1.webp","w":16,"a":0.42},{"x":563,"y":2474,"p":"/img/relief/giant_clam-1.webp","w":23,"a":0.33},{"x":2386,"y":771,"p":"/img/relief/whale_ribs-1.webp","w":20,"a":0.41},{"x":1608,"y":654,"p":"/img/relief/fan_coral-1.webp","w":20,"a":0.31},{"x":1074,"y":1633,"p":"/img/relief/bridge_anchor-1.webp","w":14,"a":0.38},{"x":1196,"y":1781,"p":"/img/relief/anchor-1.webp","w":15,"a":0.43},{"x":2187,"y":3258,"p":"/img/relief/bridge_anchor-1.webp","w":21,"a":0.34},{"x":1033,"y":2621,"p":"/img/relief/seaweed-1.webp","w":16,"a":0.37}];

    // 8b. Hiệu ứng Mây trôi, Mây che, Không khí, Sinh vật & Thế cục Chính/Ma
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NamVietMapEffects = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAP_WIDTH = 2560;
  const MAP_HEIGHT = 3584;
  const TARGET_FPS = 24;
  const MIN_FRAME_MS = 1000 / TARGET_FPS;

  const FACTION_STYLES = {
    chinh: { color: 0x2dd4bf, strokeColor: 0x38bdf8, fillAlpha: 0.08, strokeAlpha: 0.22 },
    ma: { color: 0xc0264c, strokeColor: 0xbe123c, fillAlpha: 0.09, strokeAlpha: 0.22 },
    ta: { color: 0x7e22ce, strokeColor: 0x6b21a8, fillAlpha: 0.09, strokeAlpha: 0.22 },
    trung_lap: { color: 0xeab308, strokeColor: 0xfacc15, fillAlpha: 0.07, strokeAlpha: 0.20 },
  };

  function resolvePixi(ttApi, tt) {
    return ttApi?.pixi ?? tt?.pixi ?? globalThis.tuTien?.pixi ?? null;
  }

  function resolveMapApi(ttApi, tt) {
    return ttApi?.map ?? tt?.map ?? globalThis.tuTien?.map ?? null;
  }

  function resolveTicker(ttApi, tt, mapApi) {
    return (
      ttApi?.app?.ticker ??
      mapApi?.app?.ticker ??
      tt?.app?.ticker ??
      globalThis.tuTien?.app?.ticker ??
      globalThis.tuTien?.map?.app?.ticker ??
      null
    );
  }

  function resolveDiaDanh(ttApi, tt) {
    const st = typeof ttApi?.state === 'function' ? ttApi.state() : null;
    const list =
      ttApi?.world?.data?.diaDanh ??
      st?.world?.data?.diaDanh ??
      st?.run?.world?.data?.diaDanh ??
      tt?.world?.data?.diaDanh ??
      globalThis.tuTien?.world?.data?.diaDanh;
    return Array.isArray(list) ? list : null;
  }

  function resolveViewportScale(layer, mapApi, ttApi) {
    const directCandidates = [
      mapApi?.viewport?.scale?.x,
      mapApi?.scale,
      layer?.parent?.scale?.x,
      ttApi?.app?.stage?.scale?.x,
    ];
    for (let i = 0; i < directCandidates.length; i++) {
      const v = directCandidates[i];
      if (typeof v === 'number' && Number.isFinite(v) && v > 0.01) {
        return v;
      }
    }
    const wt = layer?.worldTransform;
    if (wt && typeof wt.a === 'number' && typeof wt.b === 'number') {
      const worldScale = Math.hypot(wt.a, wt.b);
      if (Number.isFinite(worldScale) && worldScale > 0.01) {
        return worldScale;
      }
    }
    return 1;
  }

  function createLayerContainer(pixi, label, zIndex) {
    const c = new pixi.Container();
    c.label = label;
    c.zIndex = zIndex;
    c.eventMode = 'none';
    c.interactiveChildren = false;
    return c;
  }

  // 5. Lớp Thế Cục Chính Đạo / Ma Đạo (Faction Territory Overlay)
  function drawFactionTerritories(pixi, container, diaDanhList) {
    if (!Array.isArray(diaDanhList) || diaDanhList.length === 0) return false;
    container.removeChildren().forEach((child) => {
      if (typeof child.destroy === 'function') child.destroy({ children: true });
    });

    const g = new pixi.Graphics();
    g.eventMode = 'none';
    let count = 0;

    for (let i = 0; i < diaDanhList.length; i++) {
      const d = diaDanhList[i];
      if (!d || typeof d.x !== 'number' || typeof d.y !== 'number') continue;

      let faction = null;
      let radius = 0;

      if (d.loai === 'tong_mon' && d.chinh_ma && Number(d.lanh_dia_ban_kinh) > 0) {
        faction = d.chinh_ma;
        radius = Number(d.lanh_dia_ban_kinh);
      } else if (d.loai === 'khu_ta') {
        radius = Number(d.ban_kinh || d.lanh_dia_ban_kinh || 64);
        if (d.phe && FACTION_STYLES[d.phe]) {
          faction = d.phe;
        } else if (d.chinh_ma && FACTION_STYLES[d.chinh_ma]) {
          faction = d.chinh_ma;
        } else {
          faction = 'ta';
        }
      }

      if (!faction || radius <= 0) continue;
      const style = FACTION_STYLES[faction] ?? FACTION_STYLES.trung_lap;

      // Vòng phủ ngoài rất dịu + lõi trong nhẹ (tổng ~0.06..0.12) và viền mờ 0.22
      g.circle(d.x, d.y, radius).fill({ color: style.color, alpha: style.fillAlpha * 0.65 });
      g.circle(d.x, d.y, radius * 0.58).fill({ color: style.color, alpha: style.fillAlpha * 0.55 });
      g.circle(d.x, d.y, radius).stroke({
        width: 1.5,
        color: style.strokeColor,
        alpha: style.strokeAlpha,
      });
      count++;
    }

    if (count > 0) {
      container.addChild(g);
      return true;
    }
    g.destroy();
    return false;
  }

  // 1. Hiệu ứng Mây trôi (Drifting Clouds)
  function createDriftingClouds(pixi, container) {
    const seeds = [
      { x: 260, y: 310, scale: 1.15, vx: 9.5, alpha: 0.13, phase: 0.2 },
      { x: 1180, y: 580, scale: 0.95, vx: 12.0, alpha: 0.11, phase: 1.4 },
      { x: 1960, y: 920, scale: 1.25, vx: 8.2, alpha: 0.15, phase: 2.6 },
      { x: 740, y: 1380, scale: 1.05, vx: 11.0, alpha: 0.12, phase: 3.8 },
      { x: 1680, y: 1790, scale: 1.35, vx: 7.8, alpha: 0.16, phase: 0.9 },
      { x: 520, y: 2290, scale: 1.0, vx: 10.4, alpha: 0.11, phase: 4.5 },
      { x: 1840, y: 2740, scale: 1.2, vx: 9.0, alpha: 0.14, phase: 2.1 },
      { x: 1020, y: 3180, scale: 1.1, vx: 13.2, alpha: 0.10, phase: 5.2 },
    ];

    const puffLayout = [
      { dx: -52, dy: 6, rx: 64, ry: 26, c: 0xf7efe0, a: 0.62 },
      { dx: 18, dy: 10, rx: 78, ry: 30, c: 0xfbf6ea, a: 0.68 },
      { dx: 68, dy: 4, rx: 52, ry: 22, c: 0xf5ecda, a: 0.58 },
      { dx: -14, dy: -12, rx: 58, ry: 26, c: 0xffffff, a: 0.72 },
      { dx: 34, dy: -8, rx: 46, ry: 22, c: 0xfffcf5, a: 0.65 },
    ];

    return seeds.map((s) => {
      const g = new pixi.Graphics();
      g.eventMode = 'none';
      for (let i = 0; i < puffLayout.length; i++) {
        const p = puffLayout[i];
        g.ellipse(p.dx * s.scale, p.dy * s.scale, p.rx * s.scale, p.ry * s.scale).fill({
          color: p.c,
          alpha: p.a,
        });
      }
      g.position.set(s.x, s.y);
      g.alpha = s.alpha;
      container.addChild(g);

      return {
        gfx: g,
        baseY: s.y,
        vx: s.vx,
        baseAlpha: s.alpha,
        phase: s.phase,
        halfW: 130 * s.scale,
      };
    });
  }

  // 2. Hiệu ứng Mây che / Sương núi (Mountain & Sea Mist)
  function createMountainAndSeaMist(pixi, container) {
    const zones = [
      // Hoàng Liên Sơn (Tây Bắc)
      { x: 510, y: 235, rx: 145, ry: 34, color: 0xf4f1e8, alpha: 0.12, ampX: 22, speed: 0.22, phase: 0.4 },
      { x: 720, y: 430, rx: 120, ry: 28, color: 0xf2efe4, alpha: 0.10, ampX: 18, speed: 0.19, phase: 1.7 },
      { x: 890, y: 760, rx: 135, ry: 30, color: 0xf4f1e8, alpha: 0.11, ampX: 20, speed: 0.25, phase: 2.9 },
      // Trường Sơn (Bắc - Trung)
      { x: 960, y: 1240, rx: 130, ry: 30, color: 0xf4f0e6, alpha: 0.11, ampX: 24, speed: 0.20, phase: 1.1 },
      { x: 1180, y: 1540, rx: 140, ry: 32, color: 0xf2eee4, alpha: 0.10, ampX: 20, speed: 0.23, phase: 3.4 },
      { x: 1340, y: 1790, rx: 125, ry: 28, color: 0xf4f1e8, alpha: 0.11, ampX: 18, speed: 0.21, phase: 4.2 },
      // Tây Nguyên (Ngọc Linh - Biển Hồ - Đà Lạt)
      { x: 1525, y: 1960, rx: 150, ry: 36, color: 0xefeaf3, alpha: 0.11, ampX: 24, speed: 0.18, phase: 0.8 },
      { x: 1495, y: 2215, rx: 135, ry: 32, color: 0xf2edf5, alpha: 0.10, ampX: 20, speed: 0.22, phase: 2.5 },
      // Vùng biển xa (Biển Đông / Hoàng Sa / Trường Sa)
      { x: 1980, y: 1160, rx: 175, ry: 28, color: 0xe4eff2, alpha: 0.09, ampX: 28, speed: 0.16, phase: 1.9 },
      { x: 2110, y: 1750, rx: 185, ry: 30, color: 0xe6f1f4, alpha: 0.10, ampX: 30, speed: 0.15, phase: 3.1 },
      { x: 2030, y: 2490, rx: 170, ry: 28, color: 0xe4eff2, alpha: 0.09, ampX: 26, speed: 0.17, phase: 4.9 },
      { x: 2210, y: 2940, rx: 180, ry: 32, color: 0xe6f1f4, alpha: 0.10, ampX: 28, speed: 0.14, phase: 0.6 },
    ];

    return zones.map((z) => {
      const g = new pixi.Graphics();
      g.eventMode = 'none';
      g.ellipse(0, 0, z.rx, z.ry).fill({ color: z.color, alpha: 0.55 });
      g.ellipse(-z.rx * 0.28, 4, z.rx * 0.68, z.ry * 0.72).fill({ color: z.color, alpha: 0.45 });
      g.ellipse(z.rx * 0.25, -3, z.rx * 0.62, z.ry * 0.68).fill({ color: z.color, alpha: 0.45 });
      g.position.set(z.x, z.y);
      g.alpha = z.alpha;
      container.addChild(g);

      return {
        gfx: g,
        baseX: z.x,
        baseY: z.y,
        baseAlpha: z.alpha,
        ampX: z.ampX,
        speed: z.speed,
        phase: z.phase,
      };
    });
  }

  // 3. Hiệu ứng Không khí (Atmosphere - Đom đóm & Linh khí tự nhiên)
  function createAtmosphereMotes(pixi, container) {
    const motes = [];
    let seed = 202612;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Cụm tụ tự nhiên quanh rừng núi, ven sông và linh mạch (không rải đều khắp bản đồ)
    const pockets = [
      // Rừng núi Tây Bắc / Hoàng Liên Sơn (vàng lục ấm)
      { cx: 520, cy: 360, rx: 110, ry: 85, count: 4, colors: [0xd9f28b, 0xe8f5a2] },
      // Ven sông Hồng / Đồng bằng Bắc Bộ (vàng lục ấm pha ngọc dịu)
      { cx: 1020, cy: 610, rx: 135, ry: 95, count: 5, colors: [0xd9f28b, 0xe8f5a2, 0xa8e6cf] },
      // Linh mạch ven rừng Trường Sơn Bắc
      { cx: 1080, cy: 1340, rx: 100, ry: 115, count: 4, colors: [0xd9f28b, 0xe8f5a2, 0xcbe878] },
      // Ven sông & thung lũng miền Trung
      { cx: 1460, cy: 1790, rx: 115, ry: 110, count: 5, colors: [0xe8f5a2, 0xd9f28b, 0xa8e6cf] },
      // Rừng sâu Tây Nguyên / Biển Hồ
      { cx: 1510, cy: 2340, rx: 120, ry: 110, count: 5, colors: [0xd9f28b, 0xcbe878, 0xe8f5a2] },
      // Sông nước & rừng tràm Nam Bộ
      { cx: 990, cy: 3020, rx: 150, ry: 125, count: 6, colors: [0xd9f28b, 0xe8f5a2, 0xa8e6cf] },
      // Cửa biển / linh mạch Cửu Long
      { cx: 1220, cy: 3210, rx: 95, ry: 85, count: 3, colors: [0xa8e6cf, 0xe8f5a2] },
    ];

    for (let pIdx = 0; pIdx < pockets.length; pIdx++) {
      const pk = pockets[pIdx];
      for (let i = 0; i < pk.count; i++) {
        // Phân bố tụ tâm (sum of 2 uniforms) để hạt tập trung tự nhiên gần tâm cụm
        const angle = rand() * Math.PI * 2;
        const distNorm = (rand() + rand()) * 0.5;
        const x = pk.cx + Math.cos(angle) * pk.rx * distNorm;
        const y = pk.cy + Math.sin(angle) * pk.ry * distNorm;

        const color = pk.colors[Math.floor(rand() * pk.colors.length)];
        // Lõi nhỏ thanh mảnh ~0.85..1.35px (đường kính ~1.7..2.7px ở scale 1x)
        const coreRadius = 0.85 + rand() * 0.50;
        const baseAlpha = 0.28 + rand() * 0.27; // 0.28 .. 0.55

        const g = new pixi.Graphics();
        g.eventMode = 'none';
        // Vầng sáng ngoài rất mờ, tan mềm thay vì vòng tròn gắt
        g.circle(0, 0, coreRadius * 3.1).fill({ color, alpha: 0.045 });
        g.circle(0, 0, coreRadius * 1.9).fill({ color, alpha: 0.13 });
        g.circle(0, 0, coreRadius).fill({ color, alpha: 0.82 });
        g.position.set(x, y);
        g.alpha = baseAlpha * 0.25;
        container.addChild(g);

        motes.push({
          gfx: g,
          baseX: x,
          baseY: y,
          driftX: 8 + rand() * 14,
          driftY: 6 + rand() * 11,
          windBiasX: (rand() - 0.35) * 4.5,
          windBiasY: (rand() - 0.55) * 3.2,
          freq1: 0.18 + rand() * 0.22,
          freq2: 0.31 + rand() * 0.29,
          freq3: 0.53 + rand() * 0.37,
          twinkleFreq: 0.55 + rand() * 0.75,
          twinkleHarmonic: 1.35 + rand() * 0.85,
          phase: rand() * Math.PI * 2,
          phase2: rand() * Math.PI * 2,
          phase3: rand() * Math.PI * 2,
          sizeFactor: 0.88 + rand() * 0.24,
          baseAlpha,
        });
      }
    }

    return motes;
  }

  // 4. Hiệu ứng Sinh vật (Đàn hạc bay chữ V & Sinh vật / gợn sóng Biển Đông)
  function createCreatures(pixi, container) {
    const flocks = [
      { x: 420, y: 520, vx: 22, vy: -3.2, count: 5, scale: 1.0, phase: 0.0 },
      { x: 1120, y: 1560, vx: 18, vy: -2.0, count: 6, scale: 0.92, phase: 1.7 },
      { x: 860, y: 2820, vx: 24, vy: -3.8, count: 5, scale: 1.05, phase: 3.1 },
    ].map((f) => {
      const g = new pixi.Graphics();
      g.eventMode = 'none';
      g.position.set(f.x, f.y);
      container.addChild(g);
      return { ...f, gfx: g };
    });

    const seaCreatures = [
      { x: 1860, y: 980, vx: 5.5, vy: 11.0, scale: 1.0, phase: 0.3 },
      { x: 2140, y: 1860, vx: -4.5, vy: 12.5, scale: 1.15, phase: 1.8 },
      { x: 1780, y: 2560, vx: 6.2, vy: -10.5, scale: 0.95, phase: 3.2 },
      { x: 2220, y: 3040, vx: -5.0, vy: -11.5, scale: 1.05, phase: 4.6 },
    ].map((s) => {
      const g = new pixi.Graphics();
      g.eventMode = 'none';
      g.position.set(s.x, s.y);
      container.addChild(g);
      return { ...s, gfx: g };
    });

    return { flocks, seaCreatures };
  }

  function redrawFlock(flock, t) {
    const g = flock.gfx;
    g.clear();
    const s = flock.scale;
    for (let i = 0; i < flock.count; i++) {
      const side = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;
      const rank = i === 0 ? 0 : Math.ceil(i / 2);
      const bx = -rank * 12 * s;
      const by = side * rank * 8 * s;
      const flap = Math.sin(t * 5.2 + flock.phase + i * 0.55) * 3.2 * s;

      g.moveTo(bx - 5.5 * s, by - flap)
        .quadraticCurveTo(bx - 2.2 * s, by - 2.5 * s, bx, by)
        .quadraticCurveTo(bx + 2.2 * s, by - 2.5 * s, bx + 5.5 * s, by - flap)
        .stroke({ width: 1.35 * s, color: 0x3f362c, alpha: 0.52 });
    }
  }

  function redrawSeaCreature(sc, t) {
    const g = sc.gfx;
    g.clear();
    const s = sc.scale;
    const angle = Math.atan2(sc.vy, sc.vx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const sway = Math.sin(t * 2.2 + sc.phase) * 3.0 * s;

    const px = (lx, ly) => lx * cos - ly * sin;
    const py = (lx, ly) => lx * sin + ly * cos;

    // Bóng sinh vật biển dịu (kình ngư / hải thú)
    g.ellipse(px(0, 0), py(0, 0), 9 * s, 4.2 * s).fill({ color: 0x3b6e75, alpha: 0.24 });

    // Gợn sóng chữ V phía sau
    const wavePulse = 0.5 + 0.5 * Math.sin(t * 2.6 + sc.phase);
    for (let r = 1; r <= 2; r++) {
      const tailX = -9 * r * s;
      const spread = (6 + r * 5) * s + sway * 0.3;
      g.moveTo(px(tailX - 4 * s, -spread), py(tailX - 4 * s, -spread))
        .quadraticCurveTo(px(tailX + 3 * s, 0), py(tailX + 3 * s, 0), px(tailX - 4 * s, spread), py(tailX - 4 * s, spread))
        .stroke({ width: 1.1 * s, color: 0xd9ecee, alpha: (0.28 - r * 0.08) * (0.65 + 0.35 * wavePulse) });
    }
  }

  function createMapEffectsSlot(tt) {
    return {
      id: 'nam_viet_map_effects_layer',
      mount(layer, ttApi) {
        const pixi = resolvePixi(ttApi, tt);
        const mapApi = resolveMapApi(ttApi, tt);
        if (!pixi?.Container || !pixi?.Graphics || !layer) return;

        let destroyed = false;
        let rafId = 0;
        let unsubWorld = null;
        let lastTick = performance.now();
        let simTime = 0;

        layer.eventMode = 'none';
        layer.interactiveChildren = false;
        layer.sortableChildren = true;

        // Thứ tự lớp từ dưới lên trên (nằm dưới screenLayer/slots/labels của game)
        const territoryContainer = createLayerContainer(pixi, 'nam_viet_territory', 10);
        const mistContainer = createLayerContainer(pixi, 'nam_viet_mist', 20);
        const creaturesContainer = createLayerContainer(pixi, 'nam_viet_creatures', 30);
        const atmosphereContainer = createLayerContainer(pixi, 'nam_viet_atmosphere', 40);
        const cloudsContainer = createLayerContainer(pixi, 'nam_viet_clouds', 50);

        layer.addChild(
          territoryContainer,
          mistContainer,
          creaturesContainer,
          atmosphereContainer,
          cloudsContainer
        );

        let territoryDrawn = drawFactionTerritories(pixi, territoryContainer, resolveDiaDanh(ttApi, tt));
        if (!territoryDrawn && typeof ttApi?.subscribe === 'function') {
          unsubWorld = ttApi.subscribe(() => {
            if (destroyed || layer.destroyed || territoryDrawn) return;
            const list = resolveDiaDanh(ttApi, tt);
            if (drawFactionTerritories(pixi, territoryContainer, list)) {
              territoryDrawn = true;
              mapApi?.requestRender?.();
              if (typeof unsubWorld === 'function') {
                unsubWorld();
                unsubWorld = null;
              }
            }
          });
        }

        const clouds = createDriftingClouds(pixi, cloudsContainer);
        const mists = createMountainAndSeaMist(pixi, mistContainer);
        const motes = createAtmosphereMotes(pixi, atmosphereContainer);
        const { flocks, seaCreatures } = createCreatures(pixi, creaturesContainer);

        const computeIsMobilePerf = () => (typeof window !== 'undefined' && ((window.innerWidth || 9999) <= 768 || Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)));
        let cachedIsMobilePerf = computeIsMobilePerf();
        const onViewportChange = () => {
          cachedIsMobilePerf = computeIsMobilePerf();
        };
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          window.addEventListener('resize', onViewportChange, { passive: true });
          window.addEventListener('orientationchange', onViewportChange, { passive: true });
        }
        const isMobilePerf = () => cachedIsMobilePerf;
        let lastOverlayCheck = 0;
        let cachedOverlayOpen = false;
        const hasBlockingOverlay = (now) => {
          if (typeof document === 'undefined') return false;
          if (document.hidden) return true;
          if (now - lastOverlayCheck < 1000) return cachedOverlayOpen;
          lastOverlayCheck = now;
          cachedOverlayOpen = document.querySelector('[role="dialog"]') !== null;
          return cachedOverlayOpen;
        };
        let lastCreatureDraw = 0;

        const updateMotes = (t) => {
          const stageScale = resolveViewportScale(layer, mapApi, ttApi);
          const invScale = 1 / Math.max(0.6, Math.min(4.0, stageScale));
          const compensatedScale = Math.pow(invScale, 0.85);
          const breezeX = Math.sin(t * 0.11) * 7.5;
          const breezeY = Math.cos(t * 0.09 + 0.8) * 4.5;
          const mobile = isMobilePerf();
          const activeCount = mobile ? Math.min(motes.length, 6) : motes.length;
          for (let i = activeCount; i < motes.length; i++) {
            motes[i].gfx.visible = false;
          }

          for (let i = 0; i < activeCount; i++) {
            motes[i].gfx.visible = true;
            const p = motes[i];
            // Chuyển động hữu cơ đa điều hòa + luồng gió nhẹ
            const wx =
              Math.sin(t * p.freq1 + p.phase) * 0.55 +
              Math.cos(t * p.freq2 + p.phase2) * 0.30 +
              Math.sin(t * p.freq3 + p.phase3) * 0.15;
            const wy =
              Math.cos(t * p.freq1 * 0.92 + p.phase2) * 0.52 +
              Math.sin(t * p.freq2 * 1.07 + p.phase3) * 0.33 +
              Math.cos(t * p.freq3 * 0.88 + p.phase) * 0.15;

            p.gfx.x = p.baseX + wx * p.driftX + breezeX * 0.55 + Math.sin(t * 0.08 + p.phase) * p.windBiasX;
            p.gfx.y = p.baseY + wy * p.driftY + breezeY * 0.55 + Math.cos(t * 0.07 + p.phase2) * p.windBiasY;

            // Chu kỳ sáng dần - tắt dần không đồng bộ, có quãng nghỉ tối tự nhiên như đom đóm thật
            const rawWave =
              Math.sin(t * p.twinkleFreq + p.phase) +
              0.42 * Math.sin(t * (p.twinkleFreq * p.twinkleHarmonic) + p.phase2) +
              0.20 * Math.cos(t * (p.twinkleFreq * 2.63) + p.phase3);
            const norm = Math.max(0, Math.min(1, (rawWave + 0.25) / 1.65));
            const glow = Math.pow(norm, 1.85);

            p.gfx.alpha = p.baseAlpha * (0.06 + 0.94 * glow);
            const s = compensatedScale * p.sizeFactor * (0.90 + 0.16 * glow);
            p.gfx.scale.set(s, s);
          }
        };

        // Vẽ khung hình ban đầu
        updateMotes(0);
        for (let i = 0; i < flocks.length; i++) redrawFlock(flocks[i], 0);
        for (let i = 0; i < seaCreatures.length; i++) redrawSeaCreature(seaCreatures[i], 0);
        mapApi?.requestRender?.();

        const step = (now) => {
          if (destroyed || layer.destroyed) return;
          if (layer.visible === false || layer.worldVisible === false) return;
          const mobile = isMobilePerf();
          if (mobile) return;
          if (hasBlockingOverlay(now)) return;

          const frameMs = 75;
          const elapsed = now - lastTick;
          if (elapsed < frameMs) return;

          const dt = Math.min(0.25, elapsed / 1000);
          lastTick = now;
          simTime += dt;

          // 1. Mây trôi ngang & vòng lại ngoài khung 2560x3584
          for (let i = 0; i < clouds.length; i++) {
            const c = clouds[i];
            c.gfx.x += c.vx * dt;
            c.gfx.y = c.baseY + Math.sin(simTime * 0.22 + c.phase) * 8;
            if (c.gfx.x > MAP_WIDTH + c.halfW + 80) {
              c.gfx.x = -c.halfW - 80;
            }
          }

          // 2. Sương núi & biển lơ lửng
          for (let i = 0; i < mists.length; i++) {
            const m = mists[i];
            m.gfx.x = m.baseX + Math.sin(simTime * m.speed + m.phase) * m.ampX;
            m.gfx.alpha = m.baseAlpha * (0.78 + 0.22 * Math.sin(simTime * (m.speed * 1.3) + m.phase));
          }

          // 3. Hạt linh khí / đom đóm tự nhiên (bù trừ zoom + quỹ đạo hữu cơ)
          updateMotes(simTime);

          // 4. Throttle vẽ lại vector g.clear() cho đàn hạc & sinh vật biển
          const redrawEvery = mobile ? 280 : 120;
          const doRedraw = now - lastCreatureDraw >= redrawEvery;
          if (doRedraw) lastCreatureDraw = now;

          // 4a. Đàn hạc bay chữ V
          for (let i = 0; i < flocks.length; i++) {
            const f = flocks[i];
            f.gfx.x += f.vx * dt;
            f.gfx.y += f.vy * dt;
            if (f.gfx.x > MAP_WIDTH + 140) f.gfx.x = -140;
            if (f.gfx.y < -120) f.gfx.y = MAP_HEIGHT + 100;
            else if (f.gfx.y > MAP_HEIGHT + 120) f.gfx.y = -100;
            if (doRedraw) redrawFlock(f, simTime);
          }

          // 4b. Sinh vật & gợn sóng Biển Đông
          for (let i = 0; i < seaCreatures.length; i++) {
            const sc = seaCreatures[i];
            sc.gfx.x += sc.vx * dt;
            sc.gfx.y += sc.vy * dt;
            if (sc.gfx.x < 1620) sc.gfx.x = 2420;
            else if (sc.gfx.x > 2440) sc.gfx.x = 1640;
            if (sc.gfx.y < 620) sc.gfx.y = 3320;
            else if (sc.gfx.y > 3340) sc.gfx.y = 640;
            if (doRedraw) redrawSeaCreature(sc, simTime);
          }

          mapApi?.requestRender?.();
        };

        const ticker = resolveTicker(ttApi, tt, mapApi);
        let tickerFn = null;

        if (ticker && typeof ticker.add === 'function' && typeof ticker.remove === 'function') {
          tickerFn = () => step(performance.now());
          ticker.add(tickerFn);
        } else if (typeof requestAnimationFrame === 'function') {
          const rafLoop = (ts) => {
            if (destroyed || layer.destroyed) return;
            step(ts || performance.now());
            rafId = requestAnimationFrame(rafLoop);
          };
          rafId = requestAnimationFrame(rafLoop);
        }

        return () => {
          destroyed = true;
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('resize', onViewportChange);
            window.removeEventListener('orientationchange', onViewportChange);
          }
          if (ticker && tickerFn && typeof ticker.remove === 'function') {
            try {
              ticker.remove(tickerFn);
            } catch {
              // Bỏ qua nếu ticker đã bị hủy trước đó
            }
          }
          if (rafId && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          if (typeof unsubWorld === 'function') {
            try {
              unsubWorld();
            } catch {
              // Bỏ qua lỗi hủy subscribe
            }
            unsubWorld = null;
          }
          if (!layer.destroyed && typeof layer.removeChildren === 'function') {
            const children = layer.removeChildren();
            for (let i = 0; i < children.length; i++) {
              if (typeof children[i]?.destroy === 'function') {
                children[i].destroy({ children: true });
              }
            }
          }
        };
      },
    };
  }

  function registerMapEffects(mod, tt) {
    if (!mod?.ui?.addSlot) return false;
    mod.ui.addSlot('mapLayer', createMapEffectsSlot(tt));
    return true;
  }

  return {
    MAP_WIDTH,
    MAP_HEIGHT,
    FACTION_STYLES,
    createMapEffectsSlot,
    registerMapEffects,
  };
});

    globalThis.NamVietMapEffects?.registerMapEffects?.(mod, tt);

      mod.ui.addSlot('mapLayer', {
        id: 'nam_viet_world_boss_layer',
        mount(layer, ttApi) {
          const pixi = ttApi?.pixi ?? tt?.pixi;
          const mapApi = ttApi?.map ?? tt?.map;
          if (!pixi?.Graphics) return;

          const gfx = new pixi.Graphics();
          layer.addChild(gfx);

          const fillSoftCircle = (cx, cy, r, color, alpha) => {
            if (typeof gfx.circle === 'function') {
              gfx.circle(cx, cy, r);
              gfx.fill({ color, alpha });
            } else if (typeof gfx.drawCircle === 'function') {
              gfx.beginFill(color, alpha);
              gfx.drawCircle(cx, cy, r);
              gfx.endFill();
            }
          };

          let phase = 0;
          const redraw = () => {
            if (layer.destroyed) return;
            gfx.clear();
            const st = safeState(ttApi ?? tt);
            const bosses = getActiveBosses(st?.run?.modData?.nam_viet?.worldBoss);
            if (!bosses.length) {
              mapApi?.requestRender?.();
              return;
            }
            const world = getWorld(ttApi ?? tt, st);
            const playerRealm = st?.run?.nhanVat?.canhGioi ?? 0;
            const pulse = 1 + 0.06 * Math.sin(phase);

            for (const boss of bosses) {
              const { sl, dd } = getSlotAndPlace(world, boss.slotId, boss.diaDanhId);
              const x = dd?.x ?? sl?.x;
              const y = dd?.y ?? sl?.y;
              if (typeof x !== 'number' || typeof y !== 'number') continue;

              const isDanger = playerRealm <= boss.canhGioi - 2;

              // Vầng linh khí bên ngoài (mềm, không viền tròn cứng)
              const outerColor = isDanger ? 0x9e2a2b : 0xd4a024;
              const outerSteps = [
                [120, 0.014],
                [96, 0.020],
                [76, 0.028],
                [58, 0.038],
                [42, 0.050],
              ];
              for (const [r, a] of outerSteps) {
                fillSoftCircle(x, y, r * pulse, outerColor, a);
              }

              // Lõi linh khí Hoàng Kim hòa tan
              const innerSteps = [
                [30, 0xd4a024, 0.075],
                [21, 0xe6b830, 0.11],
                [13, 0xf2cf5b, 0.17],
                [6.5, 0xfff1b8, 0.34],
              ];
              for (const [r, c, a] of innerSteps) {
                fillSoftCircle(x, y, r * (0.97 + 0.03 * Math.cos(phase)), c, a);
              }

              // Các hạt linh khí lơ lửng quanh tâm
              for (let i = 0; i < 6; i++) {
                const ang = phase * 0.45 + (i * Math.PI * 2) / 6;
                const dist = (18 + (i % 3) * 11) * pulse;
                const mx = x + Math.cos(ang) * dist;
                const my = y + Math.sin(ang) * dist * 0.85;
                const mr = i % 2 === 0 ? 2.8 : 1.9;
                fillSoftCircle(mx, my, mr, i % 3 === 0 && isDanger ? 0xc84b31 : 0xf5cf5b, 0.28);
              }
            }

            mapApi?.requestRender?.();
          };

          const ticker = ttApi?.app?.ticker ?? mapApi?.app?.ticker ?? tt?.app?.ticker;
          let lastTickMs = 0;
          const onTick = () => {
            if (layer.destroyed) return;
            const nowMs = Date.now();
            if (nowMs - lastTickMs < 80) return;
            lastTickMs = nowMs;
            phase += 0.08;
            const st = safeState(ttApi ?? tt);
            if (getActiveBosses(st?.run?.modData?.nam_viet?.worldBoss).length) {
              redraw();
            }
          };
          if (ticker?.add) ticker.add(onTick);

          redraw();
          const unsub = (ttApi?.subscribe ?? tt.subscribe)?.(redraw);
          return () => {
            if (ticker?.remove) ticker.remove(onTick);
            if (typeof unsub === 'function') unsub();
          };
        },
      });

      mod.ui.addSlot('placeInfo', {
        id: 'nam_viet_world_boss_panel',
        title: 'Boss Hoàng Kim',
        mount(el, ttApi) {
          const render = () => {
            const st = safeState(ttApi ?? tt);
            const boss = getActiveBosses(st?.run?.modData?.nam_viet?.worldBoss).find(
              (b) => b.slotId === st?.run?.viTri
            );
            if (!boss) {
              el.innerHTML = '';
              syncPlaceDetailsVisibility(el, false);
              return;
            }
            syncPlaceDetailsVisibility(el, true, true);

            el.innerHTML = '';
            const card = document.createElement('div');
            card.style.cssText = 'padding:8px 10px;border:1px solid #c89b3c;border-radius:6px;background:rgba(212,175,55,0.08);';

            const title = document.createElement('div');
            title.style.cssText = 'font-weight:700;color:#8a5a00;margin-bottom:4px;';
            title.textContent = boss.ten;

            const meta = document.createElement('div');
            meta.style.cssText = 'font-size:12px;opacity:0.85;margin-bottom:8px;';
            meta.textContent = 'Tử chiến: khóa bỏ chạy & vứt đồ';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-act nut-chinh';
            btn.textContent = 'Khiêu chiến Boss Hoàng Kim';
            btn.onclick = async () => {
              const ok = mod.ui?.confirm
                ? await mod.ui.confirm({
                    title: 'Khiêu chiến Boss Hoàng Kim',
                    text: `${boss.ten} đang tọa trấn tại đây. Trong trận Tử Chiến này, mọi đường bỏ chạy (ném đồ, huyết độn, phù độn thổ) và vứt vật phẩm đều bị phong tỏa. Bạn có chắc muốn khiêu chiến?`,
                    ok: 'Tử chiến',
                  })
                : true;
              if (ok) {
                (ttApi?.game ?? tt.game)?.modAction?.('nam_viet', 'challenge_world_boss');
              }
            };

            card.appendChild(title);
            card.appendChild(meta);
            card.appendChild(btn);
            el.appendChild(card);
          };

          render();
          return (ttApi?.subscribe ?? tt.subscribe)?.(render);
        },
      });

      mod.ui.addSlot('mapLayer', {
        id: 'nam_viet_relief_layer',
        mount(layer, ttApi) {
          const pixi = ttApi?.pixi ?? tt?.pixi;
          const mapApi = ttApi?.map ?? tt?.map;
          if (!pixi?.Assets?.load || !pixi?.Sprite) return;

          let destroyed = false;
          const byPath = new Map();
          for (const pt of RELIEF_POINTS) {
            let list = byPath.get(pt.p);
            if (!list) {
              list = [];
              byPath.set(pt.p, list);
            }
            list.push(pt);
          }

          Promise.allSettled(
            Array.from(byPath.entries()).map(async ([path, items]) => {
              try {
                const tex = await pixi.Assets.load(path);
                if (destroyed || !tex || layer.destroyed) return;
                const baseW = tex.width > 0 ? tex.width : 64;
                for (const pt of items) {
                  const sp = new pixi.Sprite(tex);
                  if (sp.anchor?.set) sp.anchor.set(0.5);
                  if (sp.position?.set) {
                    sp.position.set(pt.x, pt.y);
                  } else {
                    sp.x = pt.x;
                    sp.y = pt.y;
                  }
                  sp.alpha = pt.a;
                  const s = pt.w / baseW;
                  if (sp.scale?.set) sp.scale.set(s, s);
                  layer.addChild(sp);
                }
                mapApi?.requestRender?.();
              } catch {
                // Bỏ qua asset lỗi đơn lẻ để không ảnh hưởng các relief khác
              }
            })
          );

          return () => {
            destroyed = true;
          };
        },
      });
    }


    // 9. Mở khóa sinh Gia tộc cho ID địa danh Nam Việt (dd.*) & scale cảnh giới Thế lực / Linh thạch / Ngự linh CG 6-8
    if (typeof mod.patch === 'function') {
      try {
        mod.patch('core/world/faction_gen', 'burgOf', (orig) => (place) => {
          const base = orig(place);
          if (base !== undefined) return base;
          if (!place?.id || typeof place.id !== 'string' || !place.id.startsWith('dd.')) return undefined;
          let h = 2166136261;
          for (let i = 0; i < place.id.length; i++) {
            h ^= place.id.charCodeAt(i);
            h = Math.imul(h, 16777619);
          }
          return (h >>> 0) + 100000;
        });
      } catch {}

      // (core/world/faction.realmRange được gộp chung ở phía dưới)

      (() => {
        const mult = { 6: 2.5, 7: 5.5, 8: 12 };
        const wrapLtg = (orig) => (realm) => {
          const r = Math.floor(realm ?? 0);
          if (r < 6) return orig(realm);
          return Math.round(orig(5) * (mult[r] ?? 12));
        };
        let patched = false;
        try {
          mod.patch('core/kernel/realms', 'linhThachGoc', wrapLtg);
          patched = true;
        } catch {}
        if (!patched) {
          try {
            const p = globalThis.__tuTienPatch?.['core/kernel/realms'];
            if (p && typeof p[0] === 'string' && typeof p[1] === 'function' && Array.isArray(p[2])) {
              const names = p[0].split(',').map((s) => s.trim());
              const idx = names.indexOf('linhThachGoc');
              if (idx >= 0 && typeof p[2][idx] === 'function') {
                const orig = p[1]()[idx];
                if (typeof orig === 'function') {
                  p[2][idx](wrapLtg(orig));
                }
              }
            }
          } catch {}
        }
      })();

      try {
        mod.patch('core/balance/familiar', 'familiarStageExp', (orig) => (realm) => {
          const r = Math.floor(realm ?? 0);
          if (r <= 5) return orig(r);
          return Math.round(orig(5) * Math.pow(2.5, r - 5));
        });
      } catch {}
    }



    // =========================================================================
    // Đội 1 Fixes: Bí cảnh, tenCanhGioi, Tông môn/Hoàng thành, Luận đạo/TalkTo,
    // SeaRoutes (ltCost + minRealm), và Tân thủ UX.
    // =========================================================================
    const patchCore = (modulePath, fnName, wrapperFactory) => {
      try {
        if (typeof mod.patch === 'function') {
          mod.patch(modulePath, fnName, wrapperFactory);
          return true;
        }
      } catch {}
      try {
        const entry = globalThis.__tuTienPatch?.[modulePath];
        if (entry && typeof entry[0] === 'string' && typeof entry[1] === 'function' && Array.isArray(entry[2])) {
          const names = entry[0].split(',').map((s) => s.trim());
          const idx = names.indexOf(fnName);
          if (idx >= 0 && typeof entry[2][idx] === 'function') {
            const orig = entry[1]()[idx];
            if (typeof orig === 'function') {
              entry[2][idx](wrapperFactory(orig));
              return true;
            }
          }
        }
      } catch {}
      return false;
    };

    const getCoreModule = (modulePath) => {
      try {
        if (typeof tt.src === 'function') return tt.src(modulePath);
        if (tt.src && typeof tt.src === 'object') return tt.src[modulePath];
      } catch {}
      try {
        const entry = globalThis.__tuTienPatch?.[modulePath];
        if (entry && typeof entry[0] === 'string' && typeof entry[1] === 'function') {
          const out = {};
          const names = entry[0].split(',').map((s) => s.trim());
          const vals = entry[1]();
          names.forEach((n, i) => { out[n] = vals[i]; });
          return out;
        }
      } catch {}
      return null;
    };

    // --- Fix 3: tenCanhGioi(r, t) fallback t = 0 khi undefined ---
    // --- Wave 37: Mục Dã Lão Nhân dùng hoàn toàn khung encounter native v0.3.3 ---
    for (const fnName of ['enterPlace', 'leavePlace', 'reopenPlace']) {
      patchCore('core/encounter/director', fnName, (orig) => (...args) => {
        const res = orig(...args);
        try { tt.__nvMucDaNative?.syncMapTracker?.(args[0]?.run); } catch {}
        return res;
      });
    }

    patchCore('core/encounter/encounter', 'viewEncounter', (orig) => (env) => {
      const view = orig(env);
      if (view?.id === 'ev.nam_viet_muc_da_lao_nhan' && env?.run?.active && tt?.__nvMucDaNative) {
        try {
          return tt.__nvMucDaNative.buildView(env, env.run.active, view);
        } catch (err) {
          console.warn('[nam_viet] muc_da viewEncounter error:', err);
        }
      } else if (view?.id === 'ev.nam_viet_cuu_trung_huyen_thap_vao' && env?.run?.active && tt?.__nvHuyenThapNative) {
        try {
          tt.__nvMucDaNative?.syncPortraitDom?.(false);
          return tt.__nvHuyenThapNative.buildView(env, env.run.active, view);
        } catch (err) {
          console.warn('[nam_viet] huyen_thap viewEncounter error:', err);
        }
      } else if (tt?.__nvMucDaNative) {
        tt.__nvMucDaNative.syncPortraitDom?.(false);
        tt.__nvMucDaNative.syncMapTracker?.(env?.run);
      }
      return view;
    });

    patchCore('core/encounter/encounter', 'choose', (orig) => (env, index, ...rest) => {
      const active = env?.run?.active;
      if (active?.id === 'ev.nam_viet_muc_da_lao_nhan' && tt?.__nvMucDaNative) {
        if (index === 0 && !active.__nvClosed) {
          // Chặn mo_thang tự gọi tu(e, 0) (effects: []) gây đẩy text thừa và có thể gọi hy(e) đóng run.active
          active.done = false;
          active.stay = true;
          return undefined;
        }
        if (index >= 100) {
          try {
            tt.__nvMucDaNative.doChoice(env, active, index);
            if (!active.__nvClosed) active.done = false;
            return undefined;
          } catch (err) {
            console.warn('[nam_viet] muc_da choose error:', err);
          }
        }
      }
      if (active?.id === 'ev.nam_viet_cuu_trung_huyen_thap_vao' && tt?.__nvHuyenThapNative) {
        if (index === 0 && !active.__nvClosed) {
          active.done = false;
          active.stay = true;
          return undefined;
        }
        if (index >= 300) {
          try {
            tt.__nvHuyenThapNative.doChoice(env, active, index);
            if (!active.__nvClosed) active.done = false;
            return undefined;
          } catch (err) {
            console.warn('[nam_viet] huyen_thap choose error:', err);
          }
        }
      }
      return orig(env, index, ...rest);
    });

    patchCore('core/kernel/realms', 'tenCanhGioi', (orig) => (r, t) => {
      const sub = (t === undefined || t === null || Number.isNaN(Number(t)))
        ? 0
        : Math.max(0, Math.min(3, Math.floor(Number(t))));
      return orig(r, sub);
    });

    // --- Fix 2a & 2b: Bí cảnh realmTripView().moves, moveInRealm, và chống lặp combat ---
    patchCore('core/realm_trip/view', 'realmTripView', (orig) => (env) => {
      const rt = env?.run?.realmTrip;
      if (!rt) return null;
      let view = null;
      try {
        view = orig(env);
      } catch {
        return null;
      }
      if (!view) return view;

      let out = view;
      // P5-BUG-01: Chỉ fallback khi bí cảnh dạng đồ thị (!rt.land) bị rỗng moves; không ghi đè land-based (như Cổ Tu Động Phủ 0.3.3)
      if (!rt.land && Array.isArray(out.moves) && out.moves.length === 0 && Array.isArray(rt.paths) && Array.isArray(rt.zones)) {
        const seen = new Set();
        const computedMoves = [];
        for (const p of rt.paths) {
          if (!p) continue;
          const otherId = p.a === rt.at ? p.b : p.b === rt.at ? p.a : null;
          if (!otherId || seen.has(otherId)) continue;
          const dest = rt.zones.find((z) => z.id === otherId);
          if (!dest || dest.collapsed) continue;
          seen.add(otherId);
          computedMoves.push({
            zone: otherId,
            days: p.days ?? 1,
            locked: !!p.locked,
            link: p.link ?? 'path',
          });
        }
        if (computedMoves.length > 0) {
          out = { ...out, moves: computedMoves };
        }
      }

      // P5-BUG-02: Nếu khu hiện tại đã done === true, ẩn hẳn action 'main' để tránh lặp vô hạn
      const curZone = Array.isArray(rt.zones) ? rt.zones.find((z) => z.id === rt.at) : null;
      if (curZone?.done && Array.isArray(out.actions)) {
        const filtered = out.actions.filter((a) => a && a.action !== 'main');
        if (filtered.length !== out.actions.length) {
          out = { ...out, actions: filtered };
        }
      }
      return out;
    });

    patchCore('core/realm_trip/trip', 'moveInRealm', (orig) => (env, targetId) => {
      const rtPre = env?.run?.realmTrip;
      if (rtPre) {
        if (!Array.isArray(rtPre.paths)) rtPre.paths = [];
        if (!Array.isArray(rtPre.zones)) rtPre.zones = [];
        if (!Array.isArray(rtPre.visited)) rtPre.visited = [];
        if (rtPre.land && !Array.isArray(rtPre.land.revealed)) rtPre.land.revealed = [];
      }
      try {
        return orig(env, targetId);
      } catch (err) {
        const rt = env?.run?.realmTrip;
        if (!rt || rt.land || !(err instanceof TypeError) || rt.task || env?.run?.active || rt.scene || !targetId || targetId === rt.at) {
          throw err;
        }
        const path0 = Array.isArray(rt.paths)
          ? rt.paths.find((p) => p && !p.locked && ((p.a === rt.at && p.b === targetId) || (p.b === rt.at && p.a === targetId)))
          : null;
        const dest0 = Array.isArray(rt.zones) ? rt.zones.find((z) => z.id === targetId && !z.collapsed) : null;
        if (!path0 || !dest0) throw new Error('Không có đường tới đó.');
        rt.prev = rt.at;
        rt.at = targetId;
        if (Array.isArray(rt.visited) && !rt.visited.includes(targetId)) rt.visited.push(targetId);
        dest0.revealed = true;
      }
    });

    patchCore('core/realm_trip/trip', 'realmAct', (orig) => (env, action) => {
      if (action === 'main') {
        const rt = env?.run?.realmTrip;
        const curZone = rt && Array.isArray(rt.zones) ? rt.zones.find((z) => z.id === rt.at) : null;
        if (curZone?.done) {
          throw new Error('Đã xong.');
        }
      }
      return orig(env, action);
    });

    // Bảo đảm sau khi thắng trận trong bí cảnh & theo dõi Boss Hoàng Kim
    const isWorldBossCombat = (envOrCombat) => {
      try {
        const st = envOrCombat?.run ? envOrCombat : safeState(tt);
        const bosses = getActiveBosses(st?.run?.modData?.nam_viet?.worldBoss);
        if (bosses.some((b) => b.inCombat)) return true;
        if (st?.run?.active?.id && bosses.some((b) => b.encounterId === st.run.active.id)) return true;
        const dich = envOrCombat?.dich ?? st?.run?.tran?.dich;
        if (Array.isArray(dich) && dich.some((u) => typeof u?.id === 'string' && u.id.startsWith('enemy.nam_viet_hk_'))) {
          return true;
        }
      } catch {}
      return false;
    };

    if (typeof tt.on === 'function') {
      let lastCombatResult = null;
      try {
        tt.on('runStart', () => {
          tt.game?.modAction?.('nam_viet', 'world_boss_tick');
        });
        tt.on('timePass', () => {
          tt.game?.modAction?.('nam_viet', 'world_boss_tick');
        });
        tt.on('encounterStart', ({ id }) => {
          lastCombatResult = null;
          const boss = getActiveBosses(safeState(tt)?.run?.modData?.nam_viet?.worldBoss).find((b) => b.encounterId === id);
          if (boss) {
            tt.game?.modAction?.('nam_viet', 'world_boss_combat_state', { encounterId: id, inCombat: true });
          }
        });
        tt.on('combatEnd', ({ result }) => {
          lastCombatResult = result ?? null;
        });
        tt.on('encounterEnd', ({ id }) => {
          const won = lastCombatResult === 'win';
          lastCombatResult = null;
          const boss = getActiveBosses(safeState(tt)?.run?.modData?.nam_viet?.worldBoss).find((b) => b.encounterId === id);
          if (boss) {
            tt.game?.modAction?.('nam_viet', 'world_boss_combat_state', { encounterId: id, inCombat: false, victory: won });
          }
          if (!won) return;
          const rt = safeState(tt)?.run?.realmTrip;
          if (!rt || !Array.isArray(rt.zones)) return;
          const curId = rt.cur ?? rt.at;
          const curZone = Array.isArray(rt.zones) ? rt.zones.find((z) => z.id === curId) : rt.zones?.[curId];
          if (curZone && curZone.event === id && !curZone.done) {
            tt.game?.modAction?.('nam_viet', 'mark_realm_zone_done', { zoneId: curZone.id });
          }
        });
      } catch {}
    }

    // --- Tử Chiến Locks: Chặn bỏ chạy (ném đồ, huyết độn, phù độn thổ) & vứt vật phẩm ---
    patchCore('core/combat/actions', 'escapeBlock', (orig) => (e) => {
      if (isWorldBossCombat(e)) {
        return 'Uy áp Boss Hoàng Kim khóa chặt thiên địa, không đường bỏ chạy!';
      }
      return orig(e);
    });
    patchCore('core/combat/actions', 'escapeRealmBlock', (orig) => (e) => {
      if (isWorldBossCombat(e)) {
        return 'Uy áp Boss Hoàng Kim khóa chặt địa mạch, không thể độn thổ!';
      }
      return orig(e);
    });
    patchCore('core/character/tui_do', 'vutVatPham', (orig) => (env, ...rest) => {
      if (isWorldBossCombat(env)) {
        return 'Đang tử chiến Boss Hoàng Kim, không thể vứt bỏ vật phẩm!';
      }
      return orig(env, ...rest);
    });

    // --- No-overlevel Loot Cap cho Boss Hoàng Kim ---
    patchCore('core/combat/loot', 'drawJackpot', (orig) => (e, n, t, i, r, o, a) => {
      const bosses = getActiveBosses(e?.run?.modData?.nam_viet?.worldBoss);
      const boss = bosses.find((b) => b.inCombat || e?.run?.active?.id === b.encounterId) || bosses[0];
      const inBossFight = isWorldBossCombat(e) || Boolean(boss && e?.run?.active?.id === boss.encounterId);
      if (!inBossFight) return orig(e, n, t, i, r, o, a);
      const lootBalance = getCoreModule('core/balance/loot');
      const prevUp = lootBalance?.LOOT_JACKPOT_UP_CHANCE;
      const setUp = lootBalance?.lootBalanceSetters?.LOOT_JACKPOT_UP_CHANCE;
      if (typeof setUp === 'function') setUp(0);
      try {
        const res = orig(e, n, t, i, r, o, a);
        if (res && boss) {
          const it = e?.content?.items?.get?.(res.id);
          if (it && typeof it.canh_gioi === 'number' && it.canh_gioi > boss.canhGioi) {
            return undefined;
          }
        }
        return res;
      } finally {
        if (typeof setUp === 'function' && prevUp !== undefined) setUp(prevUp);
      }
    });

    patchCore('core/combat/loot', 'grantFightLoot', (orig) => (e, n, t, ...rest) => {
      const isHk = (typeof n?.id === 'string' && n.id.startsWith('enemy.nam_viet_hk_')) || isWorldBossCombat(e);
      if (!isHk) return orig(e, n, t, ...rest);
      const lootBalance = getCoreModule('core/balance/loot');
      const prevUp = lootBalance?.LOOT_JACKPOT_UP_CHANCE;
      const setUp = lootBalance?.lootBalanceSetters?.LOOT_JACKPOT_UP_CHANCE;
      if (typeof setUp === 'function') setUp(0);
      try {
        return orig(e, n, t, ...rest);
      } finally {
        if (typeof setUp === 'function' && prevUp !== undefined) setUp(prevUp);
      }
    });

    // --- Shop / Auction Exclusion: item.nam_viet_hk_* không bao giờ xuất hiện để bán ---
    const isHkItemId = (id) => typeof id === 'string' && id.startsWith('item.nam_viet_hk_');
    patchCore('core/encounter/shop/market', 'shelfPool', (orig) => (...args) => {
      const res = orig(...args);
      return Array.isArray(res) ? res.filter((it) => !isHkItemId(it?.id)) : res;
    });
    patchCore('core/encounter/shop/market', 'shelfCandidates', (orig) => (...args) => {
      const res = orig(...args);
      return Array.isArray(res) ? res.filter((it) => !isHkItemId(it?.id)) : res;
    });
    patchCore('core/encounter/shop/market', 'drawShelves', (orig) => (...args) => {
      const res = orig(...args);
      return Array.isArray(res) ? res.filter((x) => !isHkItemId(x?.itemId)) : res;
    });
    patchCore('core/encounter/auction', 'topGradeLot', (orig) => (...args) => {
      const res = orig(...args);
      return isHkItemId(res) ? undefined : res;
    });
    patchCore('core/encounter/auction', 'buildAuction', (orig) => (...args) => {
      const res = orig(...args);
      if (res && Array.isArray(res.lots)) {
        res.lots = res.lots.filter((lot) => !isHkItemId(lot?.itemId));
      }
      return res;
    });

    // --- Fix 4a: Toàn bộ 10/10 NPC loai: su_mon ngồi ghế leader.0 ---
    patchCore('core/world/faction', 'defaultRank', (orig) => (env, npc, ...rest) => {
      const def = env?.content?.npc?.get?.(npc?.goc);
      if (def?.loai === 'su_mon') return 'leader';
      return orig(env, npc, ...rest);
    });

    patchCore('core/world/faction', 'seatFixedNpc', (orig) => (env, npcId) => {
      const npc = env?.run?.npc?.[npcId];
      const def = npc ? env?.content?.npc?.get?.(npc.goc) : null;
      if (def?.loai === 'su_mon' && npc?.theLuc && !npc.seat) {
        try {
          const factionMod = getCoreModule('core/world/faction');
          const sectKey = factionMod?.canonKey?.(env, npc.theLuc) ?? npc.theLuc;
          const allNpcs = env?.run?.npc ?? {};
          // Nếu ghế leader.0 đang bị NPC không phải su_mon chiếm, nhường ghế leader.0 cho su_mon
          for (const [otherId, other] of Object.entries(allNpcs)) {
            if (!other || otherId === npcId || other.seat !== 'leader.0') continue;
            const otherKey = factionMod?.canonKey?.(env, other.theLuc) ?? other.theLuc;
            if (otherKey !== sectKey) continue;
            const otherDef = env?.content?.npc?.get?.(other.goc);
            if (otherDef?.loai !== 'su_mon') {
              const taken = new Set(
                Object.values(allNpcs)
                  .filter((o) => o && (factionMod?.canonKey?.(env, o.theLuc) ?? o.theLuc) === sectKey && o.seat)
                  .map((o) => o.seat)
              );
              let idx = 0;
              while (taken.has(`elder.${idx}`)) idx++;
              other.seat = `elder.${idx}`;
              other.role = 'elder';
            }
          }
        } catch {}
      }
      return orig(env, npcId);
    });

    // --- Fix 4b: ancestor.0 & leader.0 tại dai_tong_mon (cap_nen >= 6 hoặc có su_mon) đạt CG 6-8 ---
    const getSuMonMaxRealmByPlace = (placeId) => {
      if (!placeId || !tt.content?.npc) return 0;
      let maxCg = 0;
      for (const npcDef of tt.content.npc.values()) {
        if (npcDef?.loai === 'su_mon' && npcDef.the_luc_id === placeId) {
          const cgList = Array.isArray(npcDef.canh_gioi) ? npcDef.canh_gioi : [npcDef.canh_gioi];
          for (const v of cgList) {
            const n = Number(v);
            if (Number.isFinite(n) && n > maxCg) maxCg = n;
          }
        }
      }
      return maxCg;
    };

    patchCore('core/world/faction', 'realmRange', (orig) => (info, rank) => {
      const base = orig(info, rank);
      if (!info?.place) return base;
      const capNen = Number(info.place.cap_nen ?? info.cap_nen ?? 0);
      const isDai = info.tier === 'dai_tong_mon';
      if (isDai) {
        const suMonMax = getSuMonMaxRealmByPlace(info.place.id);
        if (capNen >= 6 || suMonMax >= 6) {
          const floorCap = Math.min(8, Math.max(6, Math.floor(capNen), suMonMax));
          if (rank === 'ancestor') {
            const minA = Math.min(8, Math.max(7, (capNen >= 7.5 || suMonMax >= 8) ? 8 : floorCap));
            return [minA, 8];
          }
          if ((rank === 'leader' || rank === 'guardian' || rank === 'vice_leader') && capNen >= 6) {
            return [6, Math.min(7, Math.max(6, Math.floor(capNen)))];
          }
        }
      }
      const cap = Math.floor(capNen);
      if (cap < 6) return base;
      const offsetByRank = {
        ancestor: isDai ? 1 : 0,
        guardian: isDai ? 0 : -1,
        leader: isDai ? 0 : -1,
        vice_leader: -1,
        elder: -1,
        core_disciple: -2,
        inner_disciple: -3,
      };
      const off = offsetByRank[rank];
      if (off === undefined) return base;
      let maxR = Math.min(8, Math.max(base[1], cap + off));
      let minR = Math.min(maxR, Math.max(base[0], maxR - 1));
      if (isDai && (rank === 'ancestor' || rank === 'leader')) {
        minR = Math.max(minR, Math.min(8, Math.max(6, cap)));
        maxR = Math.max(minR, Math.min(8, rank === 'ancestor' ? cap + 1 : cap));
      }
      return [minR, maxR];
    });

    // --- Fix 4c: Hoàng thành ưu tiên chọn tông môn bảo hộ cùng thế lực trên đất liền, tránh đảo xa ---
    const REMOTE_ISLAND_KEYS = [
      'bach_long_vi', 'hoang_sa', 'truong_sa', 'con_lon', 'con_dao',
      'phu_quoc', 'tho_chu', 'ly_son', 'cat_ba', 'hai_trinh',
    ];
    const isRemoteIslandSlot = (env, slotId) => {
      if (!slotId) return false;
      try {
        const sl = env?.world?.slots?.find?.((s) => s.id === slotId);
        const ddId = String(sl?.dia_danh ?? sl?.diaDanh ?? '').toLowerCase();
        if (REMOTE_ISLAND_KEYS.some((k) => ddId.includes(k))) return true;
        if (typeof env?.world?.onSmallLand === 'function' && env.world.onSmallLand(slotId)) return true;
      } catch {}
      return false;
    };

    patchCore('core/world/royal', 'protectorCandidates', (orig) => (env, royalId, exclude = [], limit = 3) => {
      const base = orig(env, royalId, exclude, Math.max(limit, 12));
      if (!Array.isArray(base) || base.length <= 1) return base;
      const overlay = env?.run?.factionOverlay?.[royalId];
      if (!overlay) return base.slice(0, limit);
      if (!env?.content?.factionLife) return base.slice(0, limit);
      const factionMod = getCoreModule('core/world/faction');
      const royalMod = getCoreModule('core/world/royal');
      const defs = royalMod?.royalDefs?.(env.content);
      const matchedDef = Array.isArray(defs)
        ? defs.find((d) => `royal:${d.country}` === royalId)
        : defs?.[royalId];
      const royalCountry = matchedDef?.country ?? royalId.replace(/^royal:/, '');
      const capitalIsIsland = isRemoteIslandSlot(env, overlay.slot) || royalCountry === 'nam_hai';

      const scored = base.map((fid) => {
        const sect = factionMod?.sectInfo?.(env, fid);
        const homeSlot = sect?.home;
        const info = homeSlot && typeof env?.world?.info === 'function' ? env.world.info(homeSlot) : null;
        const sameCountry = info?.quocGia === royalCountry ? 1 : 0;
        const remote = !capitalIsIsland && isRemoteIslandSlot(env, homeSlot) ? 1 : 0;
        const dist = homeSlot && typeof env?.world?.distance === 'function'
          ? env.world.distance(overlay.slot, homeSlot)
          : 99999;
        return { fid, sameCountry, remote, dist };
      });

      scored.sort((a, b) => {
        if (a.remote !== b.remote) return a.remote - b.remote;
        if (a.sameCountry !== b.sameCountry) return b.sameCountry - a.sameCountry;
        if (a.dist !== b.dist) return a.dist - b.dist;
        return a.fid.localeCompare(b.fid);
      });
      return scored.slice(0, limit).map((x) => x.fid);
    });

    // --- Fix 5a: Scale exp Luận đạo (debateWith) theo cảnh giới ---
    patchCore('core/character/place_social', 'debateWith', (orig) => (env, target, opts = {}) => {
      const res = orig(env, target, opts);
      if (!res?.ok || !Array.isArray(res.effects)) return res;
      const expEff = res.effects.find((e) => e && e.type === 'exp' && typeof e.value === 'number' && e.value > 0);
      if (!expEff) return res;
      try {
        const realmsMod = getCoreModule('core/kernel/realms');
        const nv = env?.run?.nhanVat;
        const cg = nv?.canhGioi ?? 0;
        const perSub = realmsMod?.canhGioi?.(cg)?.tuViMoiTieu ?? 12;
        const ratio = expEff.value >= 3 ? 0.18 : 0.12;
        const scaled = Math.max(expEff.value, Math.round(perSub * ratio));
        const extra = scaled - expEff.value;
        if (extra > 0 && nv) {
          nv.tuVi = (nv.tuVi ?? 0) + extra;
          expEff.value = scaled;
        }
      } catch {}
      return res;
    });

    // --- Fix 5b: Hook loi_gap / bi_mat của 65 NPC Nam Việt vào talkTo ---
    patchCore('core/character/place_social', 'talkTo', (orig) => (env, target) => {
      const res = orig(env, target);
      if (!res?.ok || !res.npcId) return res;
      try {
        const npcState = env?.run?.npc?.[res.npcId];
        const def = npcState ? env?.content?.npc?.get?.(npcState.goc) : null;
        if (!def) return res;

        const pickLine = (val) => {
          if (Array.isArray(val) && val.length > 0) {
            const idx = (npcState.talkCount ?? 0) % val.length;
            return String(val[idx]);
          }
          if (typeof val === 'string' && val.trim()) return val.trim();
          return null;
        };

        const loiGap = pickLine(def.loi_gap);
        const biMat = (npcState.haoCam ?? 0) >= 30 ? pickLine(def.bi_mat) : null;
        const customLines = [];
        if (loiGap) customLines.push(loiGap);
        if (biMat && ((npcState.talkCount ?? 0) % 2 === 1 || !loiGap)) customLines.push(biMat);

        if (customLines.length > 0) {
          return {
            ...res,
            lines: [...customLines, ...(Array.isArray(res.lines) ? res.lines.slice(0, 1) : [])],
          };
        }
      } catch {}
      return res;
    });

    // --- Fix 6a: Đồng bộ seaRoutes từ TUYEN_THUYEN / mod.yaml và trừ lộ phí khi travel thực tế ---
    const seaRules = SEA_ROUTE_RULES;
    const tuyenThuyen = tt.core?.['world/bien']?.TUYEN_THUYEN;
    if (tuyenThuyen && typeof tuyenThuyen === 'object') {
      for (const r of seaRules) {
        const def = tuyenThuyen[r.id];
        if (def && Array.isArray(def.ben) && def.ben.length >= 2) {
          r.ben = [def.ben[0], def.ben[1]];
        }
      }
    }
    // Wave 26: Đã có metadata seaRules inline, bỏ fetch(mod.yaml) thừa lúc boot


    patchCore('core/world/bien', 'chanVuotBien', (orig) => (env, run, fromSlot, toSlot) => {
      const base = orig(env, run, fromSlot, toSlot);
      if (base) return base;
      const route = matchSeaRouteWith(tt, env, fromSlot, toSlot);
      if (!route) return base;
      const nv = run?.nhanVat;
      if (!nv) return base;
      if ((nv.canhGioi ?? 0) < route.minRealm) {
        const tenCg = getRealmName(tt, route.minRealm);
        return `Hải trình này sóng gió hiểm trở, cần đạt ${tenCg} mới đủ sức vượt biển.`;
      }
      if ((nv.linhThach ?? 0) < route.ltCost) {
        return `Vượt hải trình này cần ${route.ltCost} linh thạch lộ phí (hiện có ${nv.linhThach ?? 0}).`;
      }
      return undefined;
    });

    if (typeof tt.on === 'function') {
      try {
        tt.on('travel', ({ from, to }) => {
          const st = safeState(tt);
          const route = matchSeaRouteWith(tt, st, from, to);
          if (route && route.ltCost > 0) {
            tt.game?.modAction?.('nam_viet', 'deduct_sea_fare', { ltCost: route.ltCost });
          }

          const wb = st?.run?.modData?.nam_viet?.worldBoss;
          const bosses = getActiveBosses(wb);
          const playerRealm = st?.run?.nhanVat?.canhGioi ?? 0;
          if (!bosses.length) return;

          const hitBoss = bosses.find((b) => b.slotId === to && playerRealm <= b.canhGioi - 2);
          if (hitBoss) {
            tt.game?.modAction?.('nam_viet', 'world_boss_aura_hit', { from, to });
            return;
          }

          const world = getWorld(tt, st);
          for (const boss of bosses) {
            if (playerRealm > boss.canhGioi - 2 || (boss.notifiedPhase ?? 0) >= 2) continue;
            let dist = Infinity;
            if (typeof world?.distance === 'function') {
              dist = world.distance(to, boss.slotId);
            } else {
              const { sl: sTo, dd: dTo } = getSlotAndPlace(world, to);
              const { sl: sBoss, dd: dBoss } = getSlotAndPlace(world, boss.slotId, boss.diaDanhId);
              const x1 = dTo?.x ?? sTo?.x;
              const y1 = dTo?.y ?? sTo?.y;
              const x2 = dBoss?.x ?? sBoss?.x;
              const y2 = dBoss?.y ?? sBoss?.y;
              if (typeof x1 === 'number' && typeof y1 === 'number' && typeof x2 === 'number' && typeof y2 === 'number') {
                dist = Math.hypot(x1 - x2, y1 - y2);
              }
            }
            if (Number.isFinite(dist) && dist <= 180) {
              tt.game?.modAction?.('nam_viet', 'world_boss_outer_warn', { slotId: boss.slotId });
              break;
            }
          }
        });
      } catch {}
    }

    // --- Tab Boss Hoàng Kim trong mục Thế cục (kế bên Lễ hội) ---
    if (typeof document !== 'undefined') {
      let bossTabActive = false;
      let isSyncingTheCuc = false;
      let lastTheCucSig = '';
      const syncTheCucBossTab = () => {
        if (isSyncingTheCuc) return;
        const panel = document.querySelector('.hud-the-cuc');
        if (!panel) {
          bossTabActive = false;
          lastTheCucSig = '';
          return;
        }
        const st0 = safeState(tt);
        const bosses0 = getActiveBosses(st0?.run?.modData?.nam_viet?.worldBoss);
        const sig = `${bossTabActive ? '1' : '0'}|${bosses0.map((b) => `${b.enemyId}@${b.slotId}`).join(',')}|${panel.querySelectorAll('button:not([data-nv-wb-tab])').length}`;
        if (sig === lastTheCucSig && panel.querySelector('button[data-nv-wb-tab]')) return;
        isSyncingTheCuc = true;
        try {
          lastTheCucSig = sig;
        const st = safeState(tt);
        const bosses = getActiveBosses(st?.run?.modData?.nam_viet?.worldBoss);
        const cuon = panel.querySelector(':scope > .cuon');
        if (!cuon) return;
        let tabBar = panel.firstElementChild;
        if (!tabBar || tabBar === cuon) {
          tabBar = panel.querySelector(':scope > .nv-the-cuc-fallback-tabs');
          if (!tabBar) {
            tabBar = document.createElement('div');
            tabBar.className = 'nv-the-cuc-fallback-tabs';
            tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;padding:6px 10px;border-bottom:1px solid rgba(120,85,45,0.2);';
            panel.insertBefore(tabBar, cuon);
          }
        }

        const nativeBtns = Array.from(tabBar.querySelectorAll('button:not([data-nv-wb-tab])'));
        for (const nb of nativeBtns) {
          if (!nb.dataset.nvWbBound) {
            nb.dataset.nvWbBound = '1';
            nb.addEventListener('click', () => {
              bossTabActive = false;
              setTimeout(syncTheCucBossTab, 0);
            });
          }
        }

        let wbTab = tabBar.querySelector('button[data-nv-wb-tab]');
        if (!wbTab) {
          wbTab = document.createElement('button');
          wbTab.type = 'button';
          wbTab.dataset.nvWbTab = '1';
          const sample = nativeBtns[nativeBtns.length - 1];
          if (sample) wbTab.className = sample.className;
          wbTab.addEventListener('click', () => {
            bossTabActive = true;
            syncTheCucBossTab();
          });
          tabBar.appendChild(wbTab);
        }

        const sampleInactive = nativeBtns.find((b) => b.getAttribute('aria-selected') === 'false' || b.getAttribute('aria-pressed') === 'false') || nativeBtns[0];
        const sampleActive = nativeBtns.find((b) => b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true');
        wbTab.textContent = `Boss Hoàng Kim · ${bosses.length}`;

        let bossList = panel.querySelector(':scope > .nv-the-cuc-boss-cuon');
        if (bossTabActive) {
          if (sampleActive) {
            wbTab.className = sampleActive.className;
            for (const nb of nativeBtns) {
              if (nb === sampleActive && sampleInactive) {
                nb.dataset.nvPrevClass = nb.className;
                nb.className = sampleInactive.className;
                nb.setAttribute('aria-selected', 'false');
              }
            }
          } else {
            wbTab.style.fontWeight = '700';
            wbTab.style.color = '#7a1f1a';
          }
          wbTab.setAttribute('aria-selected', 'true');
          cuon.style.display = 'none';
          if (!bossList) {
            bossList = document.createElement('div');
            bossList.className = 'cuon nv-the-cuc-boss-cuon';
            panel.appendChild(bossList);
          }
          bossList.style.display = '';
          const bossListSig = bosses.map((b) => `${b.enemyId}@${b.slotId}`).join(',');
          if (bossList.dataset.nvSig !== bossListSig) {
            bossList.dataset.nvSig = bossListSig;
            bossList.innerHTML = '';
          if (!bosses.length) {
            const empty = document.createElement('div');
            empty.className = 'hud-phu';
            empty.textContent = 'Hiện chưa có Boss Hoàng Kim nào xuất thế.';
            bossList.appendChild(empty);
          } else {
            for (const b of bosses) {
              const row = document.createElement('div');
              row.className = 'hud-the-cuc-dong';
              const ten = document.createElement('span');
              ten.className = 'ten';
              const strong = document.createElement('b');
              strong.textContent = b.ten;
              ten.appendChild(strong);
              const loc = document.createElement('span');
              loc.className = 'hud-phu';
              loc.textContent = b.vungTen
                ? `Xuất hiện tại ${b.diaDanhTen}, vùng ${b.vungTen}`
                : `Xuất hiện tại ${b.diaDanhTen}`;
              row.appendChild(ten);
              row.appendChild(loc);
              bossList.appendChild(row);
            }
          }
          }
        } else {
          if (sampleInactive) wbTab.className = sampleInactive.className;
          wbTab.style.fontWeight = '';
          wbTab.style.color = '';
          wbTab.setAttribute('aria-selected', 'false');
          for (const nb of nativeBtns) {
            if (nb.dataset.nvPrevClass) {
              nb.className = nb.dataset.nvPrevClass;
              delete nb.dataset.nvPrevClass;
              nb.setAttribute('aria-selected', 'true');
            }
          }
          cuon.style.display = '';
          if (bossList) bossList.style.display = 'none';
        }
        } finally {
          isSyncingTheCuc = false;
        }
      };

      const startTheCucObserver = () => {
        const root = document.getElementById('hud') || document.body;
        if (!root) return;
        let theCucTimer = 0;
        const scheduleTheCucSync = () => {
          if (theCucTimer) return;
          theCucTimer = setTimeout(() => {
            theCucTimer = 0;
            syncTheCucBossTab();
          }, 250);
        };
        const obs = new MutationObserver(scheduleTheCucSync);
        obs.observe(root, { childList: true, subtree: true });
        tt.subscribe?.(scheduleTheCucSync);
        syncTheCucBossTab();
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startTheCucObserver, { once: true });
      } else {
        setTimeout(startTheCucObserver, 300);
      }
    }

    // --- Fix 6b: Không cho nhân vật CG 0 xuất phát trên hải đảo/biển Đông (nam_hai / tho === 'dong') ---
    const isIsolatedSeaStart = (env, sl) => {
      if (!sl) return false;
      try {
        if (sl.tho === 'dong' || sl.dao) return true;
        if (typeof env?.world?.tho === 'function' && env.world.tho(sl.id) === 'dong') return true;
        const info = typeof env?.world?.info === 'function' ? env.world.info(sl.id) : null;
        if (info?.quocGia === 'nam_hai' || info?.theLuc === 'nam_hai') return true;
        const dd = info?.diaDanh;
        if (dd && (dd.the_luc === 'nam_hai' || dd.tho === 'dong')) return true;
        const ddId = String(sl.dia_danh || dd?.id || '');
        if (/hoang_sa|truong_sa|phu_quy|con_dao|ly_son|bach_long_vi|co_to|cat_ba/.test(ddId)) return true;
        if (typeof sl.x === 'number' && typeof sl.y === 'number' && sl.x >= 1650 && sl.y >= 1350) return true;
      } catch {}
      return false;
    };

    const START_SETTLEMENT_KINDS = new Set(['thon', 'tran', 'thanh', 'kinh_do']);
    const getStartSlotCap = (env, sl) => {
      const info = typeof env?.world?.info === 'function' ? env.world.info(sl.id) : null;
      const raw = sl?.cap_nen ?? info?.capNen ?? info?.diaDanh?.cap_nen ?? 0;
      const n = Number(raw);
      return Number.isFinite(n) ? n : 0;
    };
    const getStartSlotLoai = (env, sl) => {
      const info = typeof env?.world?.info === 'function' ? env.world.info(sl.id) : null;
      return info?.diaDanh?.loai ?? sl?.loai ?? '';
    };
    const isUnsafeTuDiaStart = (env, sl) => {
      if (!sl) return false;
      try {
        if (sl.tu_dia === true) return true;
        if (typeof env?.world?.haven === 'function' && env.world.haven(sl.id)) return true;
        if (typeof env?.world?.tuDia === 'function' && env.world.tuDia(sl.id)) return true;
        const info = typeof env?.world?.info === 'function' ? env.world.info(sl.id) : null;
        const dd = info?.diaDanh;
        if (dd && (dd.tu_dia === true || dd.loai === 'tu_dia')) return true;
        const capNen = getStartSlotCap(env, sl);
        if (capNen > 1.5) return true;
      } catch {}
      return false;
    };
    const pickSafeSettlementPool = (env, slots, maxCap) => slots.filter(
      (s) => !s.an && s.dia_danh && !isIsolatedSeaStart(env, s) && !isUnsafeTuDiaStart(env, s)
        && getStartSlotCap(env, s) <= maxCap
        && START_SETTLEMENT_KINDS.has(getStartSlotLoai(env, s))
    );

    patchCore('core/kernel/run', 'startCandidates', (orig) => (env, originId, meta) => {
      const base = orig(env, originId, meta);
      if (!Array.isArray(base) || base.length === 0) return base;
      const ideal = base.filter(
        (sl) => !isIsolatedSeaStart(env, sl) && !isUnsafeTuDiaStart(env, sl)
          && getStartSlotCap(env, sl) <= 1.2
          && START_SETTLEMENT_KINDS.has(getStartSlotLoai(env, sl))
      );
      if (ideal.length > 0) return ideal;
      const fallbackCap = base.filter(
        (sl) => !isIsolatedSeaStart(env, sl) && !isUnsafeTuDiaStart(env, sl)
          && getStartSlotCap(env, sl) <= 1.5
      );
      if (fallbackCap.length > 0) return fallbackCap;
      const mainland = base.filter((sl) => !isIsolatedSeaStart(env, sl));
      return mainland.length > 0 ? mainland : base;
    });

    patchCore('core/kernel/run', 'pickStart', (orig) => (env, meta, rng, originId, country, difficulty) => {
      const safeCountry = country === 'nam_hai' ? undefined : country;
      const pickedId = orig(env, meta, rng, originId, safeCountry, difficulty);
      try {
        const slots = env?.world?.slots || [];
        const pickedSlot = slots.find((s) => s.id === pickedId) || { id: pickedId };
        const pickedCap = getStartSlotCap(env, pickedSlot);
        const pickedLoai = getStartSlotLoai(env, pickedSlot);
        const needsReroll = isIsolatedSeaStart(env, pickedSlot)
          || isUnsafeTuDiaStart(env, pickedSlot)
          || pickedCap > 1.5
          || !START_SETTLEMENT_KINDS.has(pickedLoai);
        if (needsReroll) {
          const pickedInfo = typeof env?.world?.info === 'function' ? env.world.info(pickedId) : null;
          const targetCountry = safeCountry || pickedInfo?.quocGia || pickedSlot?.quocGia;
          const filterRegion = (arr) => {
            if (!targetCountry) return arr;
            const reg = arr.filter((s) => (typeof env?.world?.info === 'function' ? env.world.info(s.id)?.quocGia : s.quocGia) === targetCountry);
            return reg.length > 0 ? reg : arr;
          };
          let pool = filterRegion(pickSafeSettlementPool(env, slots, 1.2));
          if (pool.length === 0) pool = filterRegion(pickSafeSettlementPool(env, slots, 1.5));
          if (pool.length === 0) {
            pool = filterRegion(slots.filter(
              (s) => !s.an && s.dia_danh && !isIsolatedSeaStart(env, s) && !isUnsafeTuDiaStart(env, s)
            ));
          }
          if (pool.length > 0) {
            if (typeof pickedSlot.x === 'number' && typeof pickedSlot.y === 'number') {
              pool.sort((a, b) => {
                const da = ((a.x ?? 0) - pickedSlot.x) ** 2 + ((a.y ?? 0) - pickedSlot.y) ** 2;
                const db = ((b.x ?? 0) - pickedSlot.x) ** 2 + ((b.y ?? 0) - pickedSlot.y) ** 2;
                return da - db;
              });
              return pool[0].id;
            }
            const safeSlot = typeof rng?.pick === 'function' ? rng.pick(pool) : pool[0];
            return safeSlot.id;
          }
        }
      } catch {}
      return pickedId;
    });

    // --- Fix 6c: Gợi ý nhẹ nhàng cho tân thủ CG 0 (ngoài đường & Vô Linh Căn) ---
    const appendIndoorHint = (msg) => (
      typeof msg === 'string' && msg.includes('Chưa vào bên trong') && !msg.includes('Phòng trọ')
        ? `${msg} (Gợi ý: hãy vào Phòng trọ hoặc động phủ rồi hãy tĩnh tâm tu luyện.)`
        : msg
    );
    patchCore('core/progress/be_quan', 'chuanBiBeQuan', (orig) => (env, ...rest) => {
      const res = orig(env, ...rest);
      if (res && typeof res === 'object' && typeof res.chan === 'string') {
        const nextChan = appendIndoorHint(res.chan);
        if (nextChan !== res.chan) return { ...res, chan: nextChan };
      }
      return res;
    });
    patchCore('core/progress/dot_pha', 'lyDoChan', (orig) => (env, ...rest) => appendIndoorHint(orig(env, ...rest)));
    patchCore('core/progress/dot_pha', 'chuanBiDotPha', (orig) => (env, ...rest) => {
      const res = orig(env, ...rest);
      if (res && typeof res === 'object' && typeof res.chan === 'string') {
        const nextChan = appendIndoorHint(res.chan);
        if (nextChan !== res.chan) return { ...res, chan: nextChan };
      }
      return res;
    });

    // --- Fix 7: Gia tộc trong thành trấn (burgOf + giaTocGoc) ---
    patchCore('core/world/faction_gen', 'burgOf', (orig) => (dd) => {
      if (!dd) return undefined;
      if (typeof dd.burg === 'number') return dd.burg;
      return orig(dd);
    });

    const NAM_VIET_CLAN_SURNAMES = [
      'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ',
      'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Đào', 'Đinh',
      'Trịnh', 'Cao', 'Tạ', 'Mai', 'Lưu', 'Chu', 'Tô', 'Hà', 'Vương', 'Trương',
      'Lâm', 'Đoàn', 'Tăng', 'Kiều', 'Nghiêm', 'Quách', 'Lương', 'Thái',
    ];
    patchCore('core/world/faction_gen', 'surnames', () => () => NAM_VIET_CLAN_SURNAMES);

    const giaTocByBurgCache = new WeakMap();
    patchCore('core/world/dac_trung', 'giaTocGoc', (orig) => (env, slotId) => {
      const base = orig(env, slotId);
      try {
        const dd = env?.world?.info?.(slotId)?.diaDanh;
        if (!dd || typeof dd.burg !== 'number') return base;
        let byBurg = giaTocByBurgCache.get(env.world);
        if (!byBurg) {
          byBurg = new Map();
          for (const item of env.world?.data?.diaDanh || []) {
            if (item.loai !== 'gia_toc' || typeof item.burg !== 'number') continue;
            const list = byBurg.get(item.burg) || [];
            list.push(item);
            byBurg.set(item.burg, list);
          }
          giaTocByBurgCache.set(env.world, byBurg);
        }
        const extra = byBurg.get(dd.burg) || [];
        if (!extra.length) return base;
        const seen = new Set((base || []).map((x) => x.id));
        return [...(base || []), ...extra.filter((x) => !seen.has(x.id))];
      } catch {}
      return base;
    });

    const namVietBurgSlotCache = new WeakMap();
    patchCore('core/world/faction', 'sectInfo', (orig) => (env, key) => {
      const base = orig(env, key);
      if (base) return base;
      const world = env?.world;
      if (!world || typeof world.diaDanh !== 'function') return base;
      const r = world.diaDanh(key);
      if (!r || r.loai !== 'gia_toc' || !r.ho || r.burg === undefined) return base;
      let byBurg = namVietBurgSlotCache.get(world);
      if (!byBurg) {
        byBurg = new Map();
        for (const sl of world.data?.slot || []) {
          if (!sl?.id || !sl.dia_danh) continue;
          const dd = world.diaDanh(sl.dia_danh);
          if (dd && typeof dd.burg === 'number' && !byBurg.has(dd.burg)) {
            byBurg.set(dd.burg, sl.id);
          }
        }
        namVietBurgSlotCache.set(world, byBurg);
      }
      const home = byBurg.get(r.burg);
      if (!home) return base;
      const tier = env?.run?.factionLive?.[key]?.tier
        || (r.tang === 'tieu_gia_toc' ? 'tieu_gia_toc' : 'gia_toc');
      return {
        slot: key,
        place: r,
        tier,
        evil: false,
        clan: true,
        home,
      };
    });

    const ensureHoangToc = (content) => {
      try {
        const fl = content?.factionLife;
        if (!fl || typeof fl.set !== 'function') return;
        const dynasties = [
          { id: 'the_luc.hoang_toc.dai_viet', ho: 'Lý', ten_trieu: 'Triều Lý – Trần', chinh_ma: 'chinh', net: ['le', 'vo'], mo_ta: 'Đóng đô tại Thăng Long – Cổ Loa, giữ Tứ Trấn linh mạch Bắc Bộ và Thanh Hoa.' },
          { id: 'the_luc.hoang_toc.hoan_thuan', ho: 'Nguyễn', ten_trieu: 'Triều Phú Xuân', chinh_ma: 'chinh', net: ['le', 'buon'], mo_ta: 'Trị vì dải đất Hoan Châu – Thuận Quảng từ kinh thành Phú Xuân, nắm giữ thương cảng Hoài Phố.' },
          { id: 'the_luc.hoang_toc.tay_nguyen', ho: 'Đăm', ten_trieu: 'Vương Triều Đại Ngàn', chinh_ma: 'trung_lap', net: ['bi', 'vo'], mo_ta: 'Liên minh tù trưởng và các cổ tông ẩn mình giữa đại ngàn Tây Nguyên.' },
          { id: 'the_luc.hoang_toc.gia_dinh', ho: 'Mạc', ten_trieu: 'Phủ Chúa Cửu Long', chinh_ma: 'chinh', net: ['buon', 'tran'], mo_ta: 'Khai khẩn vùng đất phương Nam từ Gia Định thành tới Hà Tiên – Thất Sơn.' },
          { id: 'the_luc.hoang_toc.nam_hai', ho: 'Giao', ten_trieu: 'Hải Vương Đình', chinh_ma: 'trung_lap', net: ['tran', 'bi'], mo_ta: 'Hoàng tộc hải đảo trấn giữ Hoàng Sa và Nam Hải Long Cung Trường Sa.' },
        ];
        for (const d of dynasties) {
          if (!fl.has(d.id)) fl.set(d.id, d);
        }
      } catch {}
    };
    ensureHoangToc(tt.content);

    // Wave 22: Giới hạn facility "Xuống đáy biển" (ev.trieu_khu) chỉ hiện ở slot ven biển/đảo (diaHinh: 'hai_dao')
    try {
      const tkEnc = tt.content?.encounters?.get?.('ev.trieu_khu');
      if (tkEnc) {
        const curTags = tkEnc.tags && typeof tkEnc.tags === 'object' ? tkEnc.tags : {};
        const nextDh = Array.isArray(curTags.dia_hinh)
          ? (curTags.dia_hinh.includes('hai_dao') ? curTags.dia_hinh : [...curTags.dia_hinh, 'hai_dao'])
          : ['hai_dao'];
        tt.content.encounters.set('ev.trieu_khu', {
          ...tkEnc,
          tags: { ...curTags, dia_hinh: nextDh },
        });
      }
    } catch {}

    let lastDockCg = '__init__';
    let lastKmSeed = null;
    let lastKmLen = -1;
    tt.subscribe((s) => {
      const run = s?.run;
      const nv = run?.nhanVat;
      if (!nv) {
        if (lastDockCg !== '') {
          lastDockCg = '';
          try { dock?.setValue?.(''); } catch {}
        }
        return;
      }
      try {
        if ((nv.canhGioi ?? 0) === 0 && (nv.linhCan === 'linh_can.vo' || nv.linhCan?.pham === 'vo') && !run.__nvVoLinhCanHinted) {
          run.__nvVoLinhCanHinted = true;
          if (!run.thongBao) {
            run.thongBao = 'Gợi ý tân thủ: Bạn mang Vô Linh Căn — hãy tìm công pháp rèn thể / cơ duyên tẩy tủy trong thành hoặc kỳ ngộ để mở lối Luyện Khí.';
          }
        }
      } catch {}
      try {
        const curSeed = run.seed ?? '';
        const kmLen = nv.kinhMach?.trangThai?.length ?? -1;
        if (nv.kinhMach && (curSeed !== lastKmSeed || kmLen !== lastKmLen) && meridianHelper?.migrateKinhMachIfNeeded && tt.content) {
          lastKmSeed = curSeed;
          lastKmLen = kmLen;
          const kmCore = tt.core?.['character/kinh_mach'];
          const khuon = kmCore?.khuonCua?.(tt.content, nv);
          if (khuon && nv.kinhMach.trangThai?.length < khuon.vung.length) {
            meridianHelper.migrateKinhMachIfNeeded(nv, khuon);
            lastKmLen = nv.kinhMach.trangThai?.length ?? -1;
          }
        }
      } catch {
        // Bỏ qua khi state chưa sẵn sàng
      }
      try {
        const cg = nv.canhGioi;
        const dockTxt = cg !== undefined ? `CG ${cg}` : '';
        if (dockTxt !== lastDockCg) {
          lastDockCg = dockTxt;
          dock?.setValue?.(dockTxt);
        }
      } catch {
        // Bỏ qua khi dock chưa sẵn sàng
      }
    });
  },
});

})();
