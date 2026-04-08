function ActionControls({ actionState, onToggle, onSubmit, loading }) {
  return (
    <div className="card">
      <h2>User Actions</h2>
      <div className="actions-grid">
        {Object.keys(actionState).map((key) => (
          <label key={key} className="checkbox-row">
            <input
              type="checkbox"
              checked={actionState[key]}
              onChange={() => onToggle(key)}
              disabled={loading}
            />
            {key}
          </label>
        ))}
      </div>
      <button onClick={onSubmit} disabled={loading}>
        {loading ? "Running..." : "Run Selected Actions"}
      </button>
    </div>
  );
}

export default ActionControls;
