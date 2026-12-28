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
function taoBo(n) {
    return Array.from({ length: n * 7 }, (_, i) => ({ loai: Object.keys(LOAI)[i % 7], x: (NGANG ? W : 0) + 2 + (i % 4) * 4, y: (NGANG ? 0 : KHAY) + 2 + Math.floor(i / 4) * 3, goc: 0, lat: false }));
}
function ve(svg, tag, attr) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attr) e.setAttribute(k, attr[k]);
    svg.appendChild(e); return e;
}
function Bang(svg, manh, bong = [], xong = () => { }) {
    let chon = null, keo = null;
    const day = 3 * Math.ceil(manh.length / 4) + 1, H = NGANG ? Math.max(KHAY, day) : KHAY + day, Wv = NGANG ? 2 * W : W;
    svg.setAttribute('viewBox', `0 0 ${Wv} ${H}`);
    const vitri = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    function paint() {
        svg.innerHTML = '';
        ve(svg, 'line', { x1: NGANG ? W : 0, x2: W, y1: NGANG ? 0 : KHAY, y2: NGANG ? H : KHAY, stroke: '#bbb', 'stroke-width': .05, 'stroke-dasharray': '.3' });
        bong.forEach(m => ve(svg, 'polygon', { points: dinh(m).join(' '), fill: '#2b3a5c', stroke: '#2b3a5c', 'stroke-width': .08 }));
        manh.forEach(m => {
            const el = ve(svg, 'polygon', { points: dinh(m).join(' '), fill: LOAI[m.loai].mau, stroke: m === chon ? '#222' : '#fff', 'stroke-width': m === chon ? .14 : .06 });
            el.onpointerdown = e => {
                chon = m; const p = vitri(e); keo = { dx: m.x - p.x, dy: m.y - p.y, cx: e.clientX, cy: e.clientY, di: false };
                manh.push(...manh.splice(manh.indexOf(m), 1));
                svg.setPointerCapture(e.pointerId); paint();
            };
        });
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
    svg.onpointercancel = () => { keo = null };
    paint();
    return {
        lat() { if (chon) { chon.lat = !chon.lat; hit(); paint(); xong() } }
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