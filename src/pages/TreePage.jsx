import { useState } from 'react';
import TreeSvg from '../components/TreeSvg.jsx';
import { useApp } from '../context/AppContext.jsx';
import { WORD_BY_HANZI } from '../lessons.js';
import { TREE_LEVELS } from '../progress.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';

// The 汉字 tree, large: every known word a leaf (tap one to see the word), red fruits for real exams
// passed, the level and how far the next one is.
export default function TreePage() {
  const { progress, speech } = useApp();
  const { tree, leafList, goal, todayXp } = progress;
  const [picked, setPicked] = useState(null);
  const w = picked && WORD_BY_HANZI[picked];
  const prevMin = TREE_LEVELS[tree.level][0];
  const pct = tree.next ? Math.round(((tree.leaves - prevMin) / (tree.next - prevMin)) * 100) : 100;

  return (
    <div className="tree-page">
      <section className="card tree-stage">
        <TreeSvg tree={tree} leaves={leafList} labelled={60} onLeaf={setPicked} selected={picked} />
      </section>
      <aside className="tree-side">
        <div className="card side-box">
          <div className="tree-level"><Icon name="tree" /> {tree.name}</div>
          <div className="muted">
            {tree.leaves} lá · {tree.fruits} quả đỏ
          </div>
          {tree.next ? (
            <>
              <div className="bar tree-bar">
                <i style={{ width: pct + '%' }} />
              </div>
              <div className="muted small-text">
                Còn {tree.next - tree.leaves} lá nữa lên cấp <b>{TREE_LEVELS[tree.level + 1][1]}</b>
              </div>
            </>
          ) : (
            <div className="muted small-text">Cây đã ở cấp cao nhất.</div>
          )}
        </div>
        <div className="card side-box">
          {tree.watered ? (
            <div><Icon name="water" /> Hôm nay cây đã được tưới.</div>
          ) : (
            <div>
              Kiếm thêm {Math.max(0, goal - todayXp)} XP hôm nay để tưới cây <Icon name="water" />
            </div>
          )}
          {tree.wilted && <div className="muted small-text">Lá đang ngả vàng vì mấy hôm nay chưa học. Học một lượt là cây xanh lại.</div>}
        </div>
        {w ? (
          <div className="card side-box tree-word">
            <div className="wd-head">
              <div className="wd-hanzi">{w[0]}</div>
              {speech.supported && (
                <button type="button" className="speak-btn mini" aria-label={'Nghe ' + w[0]} onClick={() => speech.speak(w[0], 'tree')}>
                  <Icon name="audio" />
                </button>
              )}
            </div>
            <div className="wd-pinyin">{w[1]}</div>
            <div className="wd-meaning">{w[2]}</div>
            <Link to={'/word/' + encodeURIComponent(w[0])} className="link-btn">Mở trang từ →</Link>
          </div>
        ) : (
          <div className="card side-box muted small-text">
            Mỗi lá là một từ bạn đã thuộc. Bấm vào một lá để xem từ đó. Mỗi quả đỏ là một đề Thi thật đạt từ 180/300.
          </div>
        )}
        {!tree.leaves && (
          <Link to="/vocab/review" className="btn">
            <Icon name="play" /> Ôn thẻ để mọc lá đầu tiên
          </Link>
        )}
      </aside>
    </div>
  );
}
