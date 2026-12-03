import { SECTION_NAME, isAnswered, sectionQuestions } from '../exam.js';

const RANGE = { listening: '1–45', reading: '46–85', writing: '86–100' };

// The exam room's question board: every question of the three sections, coloured by state
// (answered, flagged, right / wrong once graded), with the current screen outlined. Sections that
// cannot be opened now (a real exam moves section by section) are greyed out.
export default function ExamNav({ test, answers, flags, current, open, stateOf, onGo }) {
  return (
    <div className="exam-nav">
      {['listening', 'reading', 'writing'].map((sec) => (
        <div key={sec} className={'exam-nav-sec' + (open(sec) ? '' : ' locked')}>
          <div className="exam-nav-title">
            {SECTION_NAME[sec]} <span className="muted">{RANGE[sec]}</span>
          </div>
          <div className="exam-nav-grid">
            {sectionQuestions(test, sec).map((q) => {
              const graded = stateOf(q.no);
              const cls =
                'qn' +
                (graded === true ? ' right' : graded === false ? ' wrong' : isAnswered(q, answers[q.no]) ? ' done' : '') +
                (flags[q.no] ? ' flag' : '') +
                (current.includes(q.no) ? ' cur' : '');
              return (
                <button key={q.no} type="button" className={cls} disabled={!open(sec)} onClick={() => onGo(q.no)} aria-label={`Câu ${q.no}`} aria-current={current.includes(q.no) || undefined}>
                  {q.no}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <div className="exam-nav-legend">
        <span><i className="qn done" /> Đã làm</span>
        <span><i className="qn flag" /> Đánh dấu</span>
        <span><i className="qn" /> Chưa làm</span>
      </div>
    </div>
  );
}
