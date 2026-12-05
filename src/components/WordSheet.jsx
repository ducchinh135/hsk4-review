import { useApp } from '../context/AppContext.jsx';
import { WORD_BY_HANZI } from '../lessons.js';
import { Link } from '../router.jsx';
import Sheet from './Sheet.jsx';
import StrokeOrder from './StrokeOrder.jsx';
import WordDetail from './WordDetail.jsx';

// One word over the page the learner is on (flip cards, the word list, a practice question): meaning, marks,
// examples and how to write it, with a link to its full page. Closing it leaves that page as it was.
export default function WordSheet({ hanzi, onClose }) {
  const { marks, speech } = useApp();
  const word = hanzi ? WORD_BY_HANZI[hanzi] : null;
  return (
    <Sheet open={!!word} onClose={onClose} title="Chi tiết từ" wide>
      {word && (
        <>
          <WordDetail word={word} mark={marks.getMark(word[0])} onMark={(s) => marks.toggleMark(word[0], s)} speech={speech} />
          <StrokeOrder key={word[0]} word={word[0]} />
          <p className="wsheet-more">
            <Link to={'/word/' + encodeURIComponent(word[0])} className="link-btn">
              Mở trang đầy đủ (ngữ pháp, từ dễ nhầm, câu trong đề) →
            </Link>
          </p>
        </>
      )}
    </Sheet>
  );
}

