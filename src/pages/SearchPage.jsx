import { useEffect, useMemo, useState } from 'react';
import { searchAll, getIndex } from '../dictionary.js';
import { pairTitle } from '../compare.js';
import { Link, navigate, useSearch } from '../router.jsx';

const SRC = { vocab: 'Từ vựng', grammar: 'Ngữ pháp', exam: 'Đề HSK 2.0 cũ' };

// The text with the query marked, when the query is hanzi.
function Marked({ text, query }) {
  const i = query && /[一-鿿]/.test(query) ? text.indexOf(query) : -1;
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{query}</mark>
      {text.slice(i + query.length)}
    </>
  );
}

// /search?q=… : the results grouped as words, grammar, confusable groups and example sentences.
// A sentence card: a link to where it comes from, or plain text when that page is gone (old 2.0 tests).
const Sentence = ({ to, children }) => (to ? <Link to={to} className="card search-sentence">{children}</Link> : <div className="card search-sentence still">{children}</div>);

export default function SearchPage() {
  const params = useSearch();
  const q = (new URLSearchParams(params).get('q') || '').trim();
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const res = useMemo(() => searchAll(getIndex(), q), [q]);
  const submit = (e) => {
    e.preventDefault();
    navigate('/search?q=' + encodeURIComponent(text.trim()));
  };
  return (
    <div className="search-page">
      <form className="search-form" onSubmit={submit}>
        <input className="search-input" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Chữ Hán, pinyin hoặc tiếng Việt" aria-label="Từ cần tra" autoFocus />
        <button type="submit" className="btn">Tra</button>
      </form>
      {!q && <p className="hint">Gõ chữ Hán, pinyin (không cần dấu thanh) hoặc tiếng Việt không dấu. Ví dụ: <b>经验</b>, <b>jingyan</b>, <b>kinh nghiem</b>.</p>}
      {q && res.total === 0 && (
        <div className="card search-none">
          <p>Không có kết quả cho “{q}”.</p>
          <p className="hint">Từ ngoài danh sách HSK4 thì chưa có trong dữ liệu.</p>
        </div>
      )}
      {res.words.length > 0 && (
        <section className="search-group">
          <h2>Từ vựng <span className="count">{res.words.length}</span></h2>
          <div className="search-words">
            {res.words.map((w) => (
              <Link key={w[0]} to={'/word/' + encodeURIComponent(w[0])} className="card search-word">
                <span className="han sw-hanzi">{w[0]}</span>
                <span className="sw-py">{w[1]}</span>
                <span className="sw-vi">{w[2]}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {res.points.length > 0 && (
        <section className="search-group">
          <h2>Ngữ pháp <span className="count">{res.points.length}</span></h2>
          {res.points.map((p) => (
            <Link key={p.id} to={'/grammar#' + p.id} className="card search-row">
              <b className="han">{p.title}</b>
              <span className="sr-sub">{p.meaning}</span>
            </Link>
          ))}
        </section>
      )}
      {res.pairs.length > 0 && (
        <section className="search-group">
          <h2>Từ dễ nhầm <span className="count">{res.pairs.length}</span></h2>
          {res.pairs.map((p) => (
            <Link key={p.id} to={'/compare#' + p.id} className="card search-row">
              <b className="han">{pairTitle(p)}</b>
              <span className="sr-sub">{p.words.map((w) => w[1]).join(' / ')}</span>
            </Link>
          ))}
        </section>
      )}
      {res.sentences.length > 0 && (
        <section className="search-group">
          <h2>Câu ví dụ <span className="count">{res.sentences.length}</span></h2>
          {res.sentences.map((s, i) => (
            <Sentence key={i} to={s.link}>
              <span className="zh han"><Marked text={s.zh} query={q} /></span>
              {s.vi && <span className="vi">{s.vi}</span>}
              <span className="sr-src">{SRC[s.src]}{s.src === 'exam' ? ` · đề ${s.test} câu ${s.no}` : s.label ? ' · ' + s.label : ''}</span>
            </Sentence>
          ))}
        </section>
      )}
    </div>
  );
}
