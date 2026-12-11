const StatCard = ({ title, value, subtitle, icon: Icon, accent = "var(--accent)" }) => {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span className="stat-title">{title}</span>
        {Icon && (
          <div className="stat-icon" style={{ color: accent }}>
            <Icon size={20} />
          </div>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {subtitle && <div className="stat-subtitle">{subtitle}</div>}
    </div>
  );
};

export default StatCard;
