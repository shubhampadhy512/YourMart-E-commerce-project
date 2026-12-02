import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../lib/api";
import "./SalesProducts.css";

const emptyForm = {
    productname: "",
    barcode: "",
    category: "",
    unit: "piece",
    price: "",
    image: "",
};

const units = ["kg", "litre", "packet", "bag", "piece", "box"];

function SalesProducts() {
    const [products, setProducts] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadProducts = useCallback(async () => {
        setIsLoading(true);
        setError("");

        try {
            const result = await apiRequest("/api/v1/user/getallproducts");
            setProducts(Array.isArray(result.info) ? result.info : []);
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to load your products."
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    const updateField = (event) => {
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    };

    const resetForm = () => {
        setForm(emptyForm);
        setEditingId("");
    };

    const startEditing = (product) => {
        setForm({
            productname: product.productname || "",
            barcode: product.barcode || "",
            category: product.category || "",
            unit: product.unit || "piece",
            price: String(product.price ?? ""),
            image: product.image || "",
        });
        setEditingId(product._id);
        setError("");
        setNotice("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const submitProduct = async (event) => {
        event.preventDefault();
        setIsSaving(true);
        setError("");
        setNotice("");

        const path = editingId
            ? `/api/v1/user/updateproduct/${encodeURIComponent(editingId)}`
            : "/api/v1/user/addproduct";

        try {
            const result = await apiRequest(path, {
                method: editingId ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...form,
                    price: Number(form.price),
                }),
            });
            setNotice(result.message || "Product saved.");
            resetForm();
            await loadProducts();
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to save this product."
            );
        } finally {
            setIsSaving(false);
        }
    };

    const deleteProduct = async (product) => {
        if (!window.confirm(`Remove "${product.productname}" from your inventory?`)) return;
        setError("");
        setNotice("");

        try {
            const result = await apiRequest(
                `/api/v1/user/deleteproduct/${encodeURIComponent(product._id)}`,
                { method: "DELETE" }
            );
            setNotice(result.message || "Product removed.");
            if (editingId === product._id) resetForm();
            await loadProducts();
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to remove this product."
            );
        }
    };

    return (
        <main className="sales-products-page">
            <div className="sales-products-heading">
                <Link to="/dashboard" className="sales-back-link">← Workspace</Link>
                <span className="workspace-eyebrow">Sales Person tools</span>
                <h1>My products</h1>
                <p>Manage the inventory associated with your account.</p>
            </div>

            <div className="sales-products-layout">
                <section className="sales-product-form-card">
                    <h2>{editingId ? "Update product" : "Add a product"}</h2>
                    <form onSubmit={submitProduct}>
                        <label>
                            Product name
                            <input
                                name="productname"
                                onChange={updateField}
                                required
                                value={form.productname}
                            />
                        </label>
                        <div className="sales-form-row">
                            <label>
                                Category
                                <input name="category" onChange={updateField} value={form.category} />
                            </label>
                            <label>
                                Barcode {editingId && <span>(cannot be changed)</span>}
                                <input
                                    disabled={Boolean(editingId)}
                                    name="barcode"
                                    onChange={updateField}
                                    value={form.barcode}
                                />
                            </label>
                        </div>
                        <div className="sales-form-row">
                            <label>
                                Price
                                <input
                                    min="0.01"
                                    name="price"
                                    onChange={updateField}
                                    required
                                    step="0.01"
                                    type="number"
                                    value={form.price}
                                />
                            </label>
                            <label>
                                Unit
                                <select name="unit" onChange={updateField} value={form.unit}>
                                    {units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                                </select>
                            </label>
                        </div>
                        <label>
                            Image URL (optional)
                            <input
                                name="image"
                                onChange={updateField}
                                type="url"
                                value={form.image}
                            />
                        </label>

                        {error && <p className="sales-feedback sales-error" role="alert">{error}</p>}
                        {notice && <p className="sales-feedback sales-notice" role="status">{notice}</p>}

                        <div className="sales-form-actions">
                            <button className="sales-primary-button" disabled={isSaving} type="submit">
                                {isSaving ? "Saving…" : editingId ? "Save changes" : "Add product"}
                            </button>
                            {editingId && (
                                <button className="sales-secondary-button" onClick={resetForm} type="button">
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                <section className="sales-product-list">
                    <div className="sales-list-heading">
                        <h2>Your inventory</h2>
                        <button className="sales-secondary-button" onClick={loadProducts} type="button">
                            Refresh
                        </button>
                    </div>

                    {isLoading ? (
                        <p className="sales-list-message" role="status">Loading your inventory…</p>
                    ) : products.length === 0 ? (
                        <p className="sales-list-message">No products in your inventory yet.</p>
                    ) : (
                        <div className="sales-product-items">
                            {products.map((product) => (
                                <article className="sales-product-item" key={product._id}>
                                    {product.image ? (
                                        <img src={product.image} alt="" className="sales-product-image" />
                                    ) : (
                                        <div className="sales-product-image sales-product-placeholder" aria-hidden="true">
                                            YM
                                        </div>
                                    )}
                                    <div className="sales-product-copy">
                                        <h3>{product.productname}</h3>
                                        <p>{product.category || "Other"} · {product.unit}</p>
                                    </div>
                                    <strong>${Number(product.price).toFixed(2)}</strong>
                                    <div className="sales-product-actions">
                                        <button onClick={() => startEditing(product)} type="button">Edit</button>
                                        <button onClick={() => deleteProduct(product)} type="button">Remove</button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

export default SalesProducts;
