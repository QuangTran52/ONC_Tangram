// Đổi màu cho khớp bộ tangram thật tại đây
const LOAI = {
    lon1: { mau: '#d93a2f', p: [[-2, 2 / 3], [2, 2 / 3], [0, -4 / 3]] },
    lon2: { mau: '#1f62b8', p: [[-2, 2 / 3], [2, 2 / 3], [0, -4 / 3]] },
    vua: { mau: '#2e9e4f', p: [[-2 / 3, -2 / 3], [4 / 3, -2 / 3], [-2 / 3, 4 / 3]] },
    nho1: { mau: '#f5c518', p: [[-1, 1 / 3], [1, 1 / 3], [0, -2 / 3]] },
    nho2: { mau: '#ef7d22', p: [[-1, 1 / 3], [1, 1 / 3], [0, -2 / 3]] },
    vuong: { mau: '#7b4bb3', p: [[-.707, -.707], [.707, -.707], [.707, .707], [-.707, .707]] },
    binhhanh: { mau: '#e6559a', p: [[-1.5, -.5], [.5, -.5], [1.5, .5], [-.5, .5]] }
};
const W = 16, KHAY = 14;
let NGANG = false; // màn ngang: bên trái là hình, bên phải là mảnh
function dinh(m) {
    const a = m.goc * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return LOAI[m.loai].p.map(([x, y]) => { if (m.lat) x = -x; return [m.x + x * c - y * s, m.y + x * s + y * c] });
}

// I love AI
// Tạo đề ngẫu nhiên: ghép lần lượt từng mảnh, cạnh áp cạnh, không chồng lên nhau
function taoNgauNhien(n = 1, kho = 'Vừa') {
    const EPS = .02;
    // đề càng khó thì càng ưu tiên ghép khít (đường viền ít lộ hình từng mảnh)
    const uuTien = { 'Dễ': 0, 'Vừa': 1, 'Khó': 2.5 }[kho] ?? 1;
    const tron = a => {
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };
    const canh = P => P.map((a, i) => [a, P[(i + 1) % P.length]]);

    // hai đa giác lồi có chồng nhau không (chạm cạnh thì không tính)
    function chong(P, Q) {
        return [...canh(P), ...canh(Q)].every(([a, b]) => {
            const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
            const chieu = R => R.map(([x, y]) => (y * dx - x * dy) / d);
            const p = chieu(P), q = chieu(Q);
            return Math.min(Math.max(...p), Math.max(...q)) - Math.max(Math.min(...p), Math.min(...q)) > EPS;
        });
    }

    // độ dài đoạn hai cạnh áp vào nhau (0 nếu không áp)
    function ap([a, b], [c, d]) {
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        const lech = ([x, y]) => Math.abs((x - a[0]) * dy - (y - a[1]) * dx) / L;
        if (lech(c) > EPS || lech(d) > EPS) return 0;
        const t = ([x, y]) => ((x - a[0]) * dx + (y - a[1]) * dy) / L;
        return Math.max(0, Math.min(L, Math.max(t(c), t(d))) - Math.max(0, Math.min(t(c), t(d))));
    }

    const gioiHan = dsDinh => {
        const xs = dsDinh.map(p => p[0]), ys = dsDinh.map(p => p[1]);
        return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    };

    function thu() {
        const loai = tron(Array.from({ length: n * 7 }, (_, i) => Object.keys(LOAI)[i % 7]));
        const manh = [], hinh = [];
        for (const l of loai) {
            const ungVien = [];
            for (const lat of l === 'binhhanh' ? [false, true] : [false])
                for (let goc = 0; goc < 360; goc += 45) {
                    const m = { loai: l, x: 0, y: 0, goc, lat };
                    const P = dinh(m);
                    if (!manh.length) { ungVien.push({ m, P, diem: 0 }); continue }
                    // cho đỉnh của mảnh mới trùng với đỉnh của các mảnh đã đặt
                    for (const Q of hinh) for (const q of Q) for (const p of P) {
                        const x = q[0] - p[0], y = q[1] - p[1];
                        ungVien.push({ m: { ...m, x, y }, P: P.map(([u, v]) => [u + x, v + y]) });
                    }
                }
            // xét theo thứ tự ngẫu nhiên, giữ lại vài vị trí hợp lệ rồi chọn
            const hopLe = [];
            for (const u of tron(ungVien)) {
                const [x1, x2, y1, y2] = gioiHan([...hinh.flat(), ...u.P]);
                if (x2 - x1 > W - 1 || y2 - y1 > KHAY - 1) continue;
                if (hinh.some(Q => chong(u.P, Q))) continue;
                let tiepXuc = 0;
                for (const Q of hinh) for (const e of canh(u.P)) for (const f of canh(Q)) tiepXuc += ap(e, f);
                // phải chung một đoạn cạnh, không chỉ chạm nhau ở góc
                if (manh.length && tiepXuc < .5) continue;
                hopLe.push({ ...u, diem: tiepXuc });
                if (hopLe.length >= 25) break;
            }
            if (!hopLe.length) return null;
            const trongSo = hopLe.map(u => Math.exp(uuTien * u.diem));
            let r = Math.random() * trongSo.reduce((a, b) => a + b, 0), i = 0;
            while (i < hopLe.length - 1 && (r -= trongSo[i]) > 0) i++;
            manh.push(hopLe[i].m);
            hinh.push(hopLe[i].P);
        }
        // đưa cả hình vào giữa vùng phía trên vạch nét đứt
        const [x1, x2, y1, y2] = gioiHan(hinh.flat());
        manh.forEach(m => { m.x += (W - x1 - x2) / 2; m.y += (KHAY - y1 - y2) / 2 });
        return manh;
    }

    for (let lan = 0; lan < 50; lan++) {
        const kq = thu();
        if (kq) return kq;
    }
    return taoBo(n); // hầu như không xảy ra
}

function taoBo(n) {
    return Array.from({ length: n * 7 }, (_, i) => ({ loai: Object.keys(LOAI)[i % 7], x: (NGANG ? W : 0) + 2 + (i % 4) * 4, y: (NGANG ? 0 : KHAY) + 2 + Math.floor(i / 4) * 3, goc: 0, lat: false }));
}
function ve(svg, tag, attr) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attr) e.setAttribute(k, attr[k]);
    svg.appendChild(e); return e;
}
function Bang(svg, manh, bong = [], xong = () => { }) {
    let chon = null, keo = null, xemGiai = false, khoiDau = true, moGiai = false;
    const day = 3 * Math.ceil(manh.length / 4) + 1, H = NGANG ? Math.max(KHAY, day) : KHAY + day, Wv = NGANG ? 2 * W : W;
    svg.setAttribute('viewBox', `0 0 ${Wv} ${H}`);
    const vitri = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    function paint() {
        svg.innerHTML = '';
        ve(svg, 'line', { x1: NGANG ? W : 0, x2: W, y1: NGANG ? 0 : KHAY, y2: NGANG ? H : KHAY, stroke: '#bbb', 'stroke-width': .05, 'stroke-dasharray': '.3' });
        if (xemGiai) {
            bong.forEach((m, i) => {
                const el = ve(svg, 'polygon', { points: dinh(m).join(' '), fill: LOAI[m.loai].mau, stroke: '#fff', 'stroke-width': .06, opacity: manh.length ? .55 : 1, class: moGiai ? 'giai-manh' : '' });
                el.style.pointerEvents = 'none';
                if (moGiai) el.style.animationDelay = `${i * .035}s`;
            });
        } else if (bong.length) {
            const g = ve(svg, 'g', khoiDau ? { class: 'vao' } : {});
            g.style.pointerEvents = 'none';
            bong.forEach(m => ve(g, 'polygon', { points: dinh(m).join(' '), fill: '#2b3a5c', stroke: '#2b3a5c', 'stroke-width': .06, 'stroke-linejoin': 'round' }));
        }
        manh.forEach((m, i) => {
            const el = ve(svg, 'polygon', { points: dinh(m).join(' '), fill: LOAI[m.loai].mau, stroke: m === chon ? '#222' : '#fff', 'stroke-width': .06, class: khoiDau ? 'vao' : '' });
            if (khoiDau) el.style.animationDelay = `${(xemGiai ? bong.length + i : i) * .025}s`;
            el.onpointerdown = e => {
                chon = m; const p = vitri(e); keo = { dx: m.x - p.x, dy: m.y - p.y, cx: e.clientX, cy: e.clientY, di: false };
                manh.push(...manh.splice(manh.indexOf(m), 1));
                svg.setPointerCapture(e.pointerId); paint();
            };
        });
        khoiDau = false; moGiai = false;
    }
    function hit() {
        let best = .35, d = null;
        const dich = [...manh.filter(m => m !== chon), ...bong].flatMap(dinh);
        for (const a of dinh(chon)) for (const b of dich) {
            const k = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (k < best) { best = k; d = [b[0] - a[0], b[1] - a[1]] }
        }
        if (d) { chon.x += d[0]; chon.y += d[1] }
    }
    svg.onpointermove = e => {
        if (!keo) return;
        // xê dịch dưới 8px vẫn tính là bấm
        if (!keo.di && Math.hypot(e.clientX - keo.cx, e.clientY - keo.cy) < 8) return;
        keo.di = true; const p = vitri(e);
        chon.x = Math.min(Wv, Math.max(0, p.x + keo.dx));
        chon.y = Math.min(H, Math.max(0, p.y + keo.dy)); paint();
    };
    svg.onpointerup = () => { if (keo) { if (!keo.di) chon.goc = (chon.goc + 45) % 360; keo = null; hit(); paint(); xong() } };
    svg.onpointerdown = e => {
        if (e.target.tagName !== 'polygon') {
            chon = null;
            keo = null;
            paint();
        }
    };
    svg.onpointercancel = () => { keo = null };
    paint();
    return {
        lat() { if (chon) { chon.lat = !chon.lat; hit(); paint(); xong() } },
        giai(bat) {
            xemGiai = bat ?? !xemGiai;
            moGiai = xemGiai;
            paint();
            return xemGiai;
        }
    };
}
function trong(x, y, P) {
    let r = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [a, b] = P[i], [c, d] = P[j];
        if ((b > y) != (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r;
    }
    return r;
}
function daKhop(manh, bong) {
    const A = manh.map(dinh), B = bong.map(dinh); let tong = 0, phu = 0;
    for (let x = .07; x < W; x += .15)for (let y = .07; y < KHAY; y += .15)
        if (B.some(P => trong(x, y, P))) { tong++; if (A.some(P => trong(x, y, P))) phu++ }
    return phu / tong > .95;
}