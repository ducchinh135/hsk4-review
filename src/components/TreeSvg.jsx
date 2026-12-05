import Icon from './Icon.jsx';

// The 汉字 tree drawn in SVG for its level: a seed, a sprout, then a trunk and a crown that grows with
// the level. Each known word is a leaf at a fixed place (from a hash of the word); `labelled` of them
// show their character in fixed slots of the crown (a word hashes to a slot; the first word on a slot
// takes it, so labels never overlap), the rest are small dots. Red fruits for real exams passed, a drop when watered.
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const CROWN = [null, null, { r: 70, y: 175 }, { r: 100, y: 160 }, { r: 125, y: 150 }, { r: 145, y: 145 }];

// Label slots: a staggered grid inside the crown ellipse.
function slotsOf(crown) {
  const out = [];
  const rx = crown.r * 1.12;
  const ry = crown.r * 0.86;
  for (let row = 0, y = crown.y - ry + 16; y <= crown.y + ry - 14; row++, y += 32) {
    for (let x = 200 - rx + (row % 2 ? 50 : 26); x <= 200 + rx - 24; x += 50) {
      if (((x - 200) / rx) ** 2 + ((y - crown.y) / ry) ** 2 <= 0.86) out.push([x, y]);
    }
  }
  return out;
}

export default function TreeSvg({ tree, leaves, labelled = 24, onLeaf, selected, className = '' }) {
  const { level, fruits, watered, wilted } = tree;
  const leafFill = wilted ? '#C9A227' : '#3E8E5A';
  const crown = CROWN[level];
  const place = (h, rx, ry, cx, cy) => {
    const a = hash(h);
    const t = ((a & 0xffff) / 0xffff) * Math.PI * 2;
    const u = Math.sqrt((a >>> 16) / 0xffff) * 0.92;
    return [cx + Math.cos(t) * rx * u, cy + Math.sin(t) * ry * u];
  };
  const taken = new Map(); // slot index -> word
  if (crown) {
    const slots = slotsOf(crown);
    for (const h of leaves) {
      if (taken.size >= Math.min(labelled, slots.length)) break;
      if (h.length > 3) continue;
      const i = hash(h) % slots.length;
      if (!taken.has(i)) taken.set(i, h);
    }
  }
  const labelledSet = new Set(taken.values());
  const slotList = crown ? slotsOf(crown) : [];
  return (
    <svg className={'tree-svg ' + className} viewBox="0 0 400 380" role="img" aria-label={`Cây chữ Hán: ${tree.name}, ${leaves.length} lá, ${fruits} quả`}>
      <ellipse cx="200" cy="352" rx="150" ry="16" fill="#EADBC6" />
      {level === 0 && <ellipse cx="200" cy="344" rx="16" ry="11" fill="#8A5A3B" />}
      {level === 1 && (
        <g>
          <path d="M200 350 C198 320 202 300 200 280" stroke="#5C8A3A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <ellipse cx="180" cy="285" rx="22" ry="11" fill={leafFill} transform="rotate(-25 180 285)" />
          <ellipse cx="221" cy="276" rx="22" ry="11" fill={leafFill} transform="rotate(25 221 276)" />
        </g>
      )}
      {crown && (
        <g>
          <path d={`M188 352 L192 ${crown.y + 40} L208 ${crown.y + 40} L212 352 Z`} fill="#8A5A3B" />
          {level >= 3 && <path d={`M200 ${crown.y + 70} L150 ${crown.y + 20} M200 ${crown.y + 90} L255 ${crown.y + 30}`} stroke="#8A5A3B" strokeWidth="8" strokeLinecap="round" />}
          <ellipse cx="200" cy={crown.y} rx={crown.r * 1.25} ry={crown.r} fill={wilted ? '#E9DDB0' : '#CFE6D3'} />
          <ellipse cx="200" cy={crown.y - 6} rx={crown.r * 1.05} ry={crown.r * 0.82} fill={wilted ? '#E2D29A' : '#B5D9BD'} opacity=".7" />
          {leaves.filter((h) => !labelledSet.has(h)).map((h) => {
            const [x, y] = place(h, crown.r * 1.2, crown.r * 0.95, 200, crown.y);
            return <circle key={h} cx={x} cy={y} r="3.2" fill={leafFill} opacity=".75" />;
          })}
          {level >= 4 &&
            [0, 1, 2, 3, 4, 5].map((i) => {
              const [x, y] = place('flower' + i, crown.r * 1.1, crown.r * 0.85, 200, crown.y);
              return <circle key={i} cx={x} cy={y} r="5" fill="#F3B6C2" />;
            })}
          {Array.from({ length: fruits }, (_, i) => {
            const [x, y] = place('fruit' + i, crown.r * 1.05, crown.r * 0.8, 200, crown.y);
            return <circle key={'f' + i} cx={x} cy={y} r="9" fill="#A8201A" stroke="#7A140F" strokeWidth="2" />;
          })}
          {[...taken].map(([i, h]) => {
            const [x, y] = slotList[i];
            const on = selected === h;
            return (
              <g key={h} className={'tree-leaf' + (onLeaf ? ' clickable' : '') + (on ? ' on' : '')} onClick={onLeaf ? () => onLeaf(h) : undefined} role={onLeaf ? 'button' : undefined} aria-label={onLeaf ? h : undefined} tabIndex={onLeaf ? 0 : undefined} onKeyDown={onLeaf ? (e) => (e.key === 'Enter' || e.key === ' ') && onLeaf(h) : undefined}>
                <ellipse cx={x} cy={y} rx={7 + 7 * h.length} ry="13" fill={on ? '#A8201A' : leafFill} />
                <text x={x} y={y + 5} textAnchor="middle" className="tree-leaf-text">
                  {h}
                </text>
              </g>
            );
          })}
        </g>
      )}
      {watered && (
        <Icon name="water" size={34} x={346} y={30} fill style={{ color: '#3B82C4' }} />
      )}
    </svg>
  );
}
