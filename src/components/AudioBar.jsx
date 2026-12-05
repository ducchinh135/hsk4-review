import Icon from './Icon.jsx';

export default function AudioBar({ speech }) {
  if (!speech.supported) return null;
  return (
    <div className="audio-bar">
      <label>
        <input type="checkbox" checked={speech.auto} onChange={(e) => speech.setAutoSpeak(e.target.checked)} /> <Icon name="audio" /> Tự đọc khi chuyển thẻ
      </label>
      {!speech.hasVoice && (
        <div className="audio-note">
          <Icon name="warning" /> Thiết bị chưa có giọng tiếng Trung. Hãy cài giọng Chinese (Mandarin) trong cài đặt hệ thống để nghe tốt hơn.
        </div>
      )}
    </div>
  );
}
