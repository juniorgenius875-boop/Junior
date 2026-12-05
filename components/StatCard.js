export default function StatCard({ label, value, helper, tone = "blue" }) {
  return (
    <div className={`stat-card ${tone} stat-card-modern`}>
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      {helper && <small>{helper}</small>}
    </div>
  );
}
