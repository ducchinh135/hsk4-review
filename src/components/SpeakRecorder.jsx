import { useEffect, useRef, useState } from 'react';
import { SPEAK_SECONDS, clock } from '../output.js';
import Icon from './Icon.jsx';

// A 2-minute timer with an optional voice recording. The recording stays in the page only (never uploaded)
// and is dropped when the learner records again or leaves.
export default function SpeakRecorder() {
  const [state, setState] = useState('idle'); // idle | asking (waiting for the micro permission) | running | done
  const [left, setLeft] = useState(SPEAK_SECONDS);
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const rec = useRef(null);
  const stream = useRef(null);
  const chunks = useRef([]);
  const timer = useRef(null);
  const canRecord = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

  const stopTimer = () => {
    clearInterval(timer.current);
    timer.current = null;
  };
  const releaseMic = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(
    () => () => {
      stopTimer();
      releaseMic();
      if (rec.current && rec.current.state !== 'inactive') {
        rec.current.onstop = null;
        rec.current.stop();
      }
    },
    []
  );
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const finish = () => {
    stopTimer();
    setState('done');
    if (rec.current && rec.current.state !== 'inactive') rec.current.stop();
    else releaseMic();
  };

  const run = () => {
    setLeft(SPEAK_SECONDS);
    setState('running');
    timer.current = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          // the interval callback must not call finish() inside a state updater: do it on the next tick
          setTimeout(finish, 0);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const start = async (withMic) => {
    setNote('');
    setUrl('');
    if (withMic) {
      const before = state;
      setState('asking');
      try {
        stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks.current = [];
        const r = new MediaRecorder(stream.current);
        r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
        r.onstop = () => {
          releaseMic();
          if (chunks.current.length) setUrl(URL.createObjectURL(new Blob(chunks.current, { type: r.mimeType || 'audio/webm' })));
        };
        r.start();
        rec.current = r;
      } catch {
        releaseMic();
        rec.current = null;
        setNote('Không mở được micro (chưa cho phép hoặc không có micro). Bạn vẫn có thể bấm giờ không thu âm.');
        setState(before);
        return;
      }
    } else {
      rec.current = null;
    }
    run();
  };

  return (
    <div className="sp-recorder">
      <div className={'sp-clock' + (state === 'running' && left <= 15 ? ' low' : '')} role="timer" aria-live="off">
        {clock(left)}
      </div>
      {state === 'running' ? (
        <button type="button" className="btn" onClick={finish}>
          <Icon name="stop" /> Xong
        </button>
      ) : (
        <div className="sp-rec-actions">
          {canRecord && (
            <button type="button" className="btn" disabled={state === 'asking'} onClick={() => start(true)}>
              {state === 'asking' ? 'Đang chờ cho phép micro…' : state === 'done' ? <><Icon name="mic" /> Thu lại</> : <><Icon name="mic" /> Bấm giờ và thu âm</>}
            </button>
          )}
          <button type="button" className="btn secondary" disabled={state === 'asking'} onClick={() => start(false)}>
            <Icon name="time" /> Chỉ bấm giờ
          </button>
        </div>
      )}
      {state === 'running' && rec.current && <div className="sp-note"><Icon name="mic" /> Đang thu âm… nói xong thì bấm Xong.</div>}
      {!canRecord && <div className="sp-note">Trình duyệt này không hỗ trợ thu âm, nên chỉ có đồng hồ.</div>}
      {note && <div className="sp-note">{note}</div>}
      {url && (
        <div className="sp-playback">
          <div className="wd-label">Bản thu của bạn (chỉ lưu tạm trong trang này)</div>
          <audio controls src={url} />
        </div>
      )}
    </div>
  );
}
