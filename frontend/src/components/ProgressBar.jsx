const ProgressBar = ({ label, current, target, unit = "g", color = "var(--accent)" }) => {
  const percentage = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0;

  return (
    <div className="progress-item">
      <div className="progress-header">
        <span>{label}</span>
        <span>
          {current} / {target} {unit} ({percentage}%)
        </span>
      </div>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
