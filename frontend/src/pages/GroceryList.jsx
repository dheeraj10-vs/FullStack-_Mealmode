import { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Circle, Pencil } from "lucide-react";
import api from "../services/api";

const emptyForm = { name: "", quantity: "1", category: "Produce" };

const GroceryList = () => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const fetchItems = async () => {
    try {
      const { data } = await api.get("/groceries");
      setItems(data);
    } catch (err) {
      setError("Failed to load grocery list");
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await api.put(`/groceries/${editingId}`, form);
        setEditingId(null);
      } else {
        await api.post("/groceries", form);
      }
      setForm(emptyForm);
      fetchItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save item");
    }
  };

  const togglePurchased = async (item) => {
    try {
      await api.put(`/groceries/${item._id}`, { purchased: !item.purchased });
      fetchItems();
    } catch (err) {
      setError("Failed to update item");
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setForm({
      name: item.name,
      quantity: item.quantity,
      category: item.category,
    });
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/groceries/${id}`);
      fetchItems();
    } catch (err) {
      setError("Failed to delete item");
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Grocery List</h1>
          <p className="muted">Manage your shopping items and mark them purchased</p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <h2>{editingId ? "Edit Grocery Item" : "Add Grocery Item"}</h2>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label>Item Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Greek Yogurt"
              required
            />
          </div>

          <div className="form-group">
            <label>Quantity</label>
            <input
              type="text"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              placeholder="e.g. 500g"
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="Produce">Produce</option>
              <option value="Protein">Protein</option>
              <option value="Dairy">Dairy</option>
              <option value="Grains">Grains</option>
              <option value="Pantry">Pantry</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-actions full-span">
            <button type="submit" className="btn-primary">
              <Plus size={16} />
              <span>{editingId ? "Update Item" : "Add Item"}</span>
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <h2>Shopping Items ({items.length})</h2>
        {items.length === 0 ? (
          <p className="muted">Your grocery list is empty.</p>
        ) : (
          <div className="grocery-list">
            {items.map((item) => (
              <div
                key={item._id}
                className={`grocery-row ${item.purchased ? "purchased" : ""}`}
              >
                <button
                  className="grocery-check"
                  onClick={() => togglePurchased(item)}
                  title="Toggle purchased"
                >
                  {item.purchased ? (
                    <CheckCircle2 size={20} className="check-done" />
                  ) : (
                    <Circle size={20} />
                  )}
                </button>
                <div className="grocery-info">
                  <strong>{item.name}</strong>
                  <span className="muted-sm">
                    {item.quantity} &bull; {item.category}
                  </span>
                </div>
                <div className="card-actions">
                  <button className="icon-btn" onClick={() => handleEdit(item)}>
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => handleDelete(item._id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default GroceryList;
