import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { apiRequest } from "../lib/api";
import { SkeletonList } from "./Skeletons";
import "./SalesProducts.css";

const emptyForm = {
    name: "",
    description: "",
    category: "",
    price: "",
    quantityForSale: "",
    imageFile: null,
};

function formatPrice(price) {
    return `$${Number(price).toFixed(2)}`;
}

function SalesProducts() {
    const navigate = useNavigate();
    const showToast = useToast();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const imageInputRef = useRef(null);

    const loadProducts = useCallback(async () => {
        setIsLoading(true);
        setError("");

        try {
            const result = await apiRequest("/api/products/mine");
            setProducts(Array.isArray(result.products) ? result.products : []);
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
        let isActive = true;
        const controller = new AbortController();

        const fetchProducts = async () => {
            try {
                const result = await apiRequest("/api/products/mine", {
                    signal: controller.signal,
                });
                if (isActive) {
                    setProducts(Array.isArray(result.products) ? result.products : []);
                }
            } catch (requestError) {
                if (isActive) {
                    setError(
                        requestError instanceof Error
                            ? requestError.message
                            : "Unable to load your products."
                    );
                }
            } finally {
                if (isActive) setIsLoading(false);
            }
        };

        void fetchProducts();
        return () => {
            isActive = false;
            controller.abort();
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        apiRequest("/api/categories", { signal: controller.signal })
            .then((result) => {
                if (!controller.signal.aborted) {
                    setCategories(Array.isArray(result.categories) ? result.categories : []);
                }
            })
            .catch((requestError) => {
                if (requestError.name !== "AbortError") {
                    setError(
                        requestError instanceof Error
                            ? requestError.message
                            : "Unable to load product categories."
                    );
                }
            });

        return () => controller.abort();
    }, []);

    const updateField = (event) => {
        const { name, value, files } = event.target;
        setForm((current) => ({
            ...current,
            [name]: event.target.type === "file" ? files?.[0] || null : value,
        }));
    };

    const resetForm = () => {
        setForm(emptyForm);
        setEditingId("");
        if (imageInputRef.current) imageInputRef.current.value = "";
    };

    const startEditing = (product) => {
        setForm({
            name: product.name || "",
            description: product.description || "",
            category: product.category || "",
            price: String(product.price ?? ""),
            quantityForSale: String(product.quantityForSale ?? product.stock ?? 0),
            imageFile: null,
        });
        setEditingId(product._id);
        if (imageInputRef.current) imageInputRef.current.value = "";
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
            ? `/api/products/${encodeURIComponent(editingId)}`
            : "/api/products";
        const body = new FormData();
        body.append("name", form.name.trim());
        body.append("description", form.description.trim());
        body.append("category", form.category.trim() || "Other");
        body.append("price", form.price);
        body.append("quantityForSale", form.quantityForSale);
        if (form.imageFile) body.append("image", form.imageFile);

        try {
            const result = await apiRequest(path, {
                method: editingId ? "PUT" : "POST",
                body,
            });
            const successMessage = result.message || (editingId ? "Product updated." : "Product added.");
            setNotice(successMessage);
            showToast(successMessage);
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
        if (!window.confirm(`Remove "${product.name}" from your inventory?`)) return;
        setError("");
        setNotice("");

        try {
            const result = await apiRequest(
                `/api/products/${encodeURIComponent(product._id)}`,
                { method: "DELETE" }
            );
            setNotice(result.message || "Product removed.");
            showToast(result.message || "Product removed.");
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

    const categoryOptions = Array.from(new Set([
        "Other",
        ...categories.map((category) => category.name),
        form.category,
    ].filter(Boolean)));
    const editingProductHasImage = editingId
        ? Boolean(products.find((product) => product._id === editingId)?.imageUrl)
        : false;

    return (
        <main className="sales-products-page">
            <div className="sales-products-heading">
                <button
                    className="sales-back-link"
                    onClick={() => navigate("/dashboard")}
                    type="button"
                >
                    ← Workspace
                </button>
                <span className="workspace-eyebrow">Seller tools</span>
                <h1>My products</h1>
                <p>Manage your catalog and keep an eye on available inventory.</p>
            </div>

            <div className="sales-products-layout">
                <section className="sales-product-form-card">
                    <h2>{editingId ? "Update product" : "Add a product"}</h2>
                    <form onSubmit={submitProduct}>
                        <label htmlFor="seller-product-name">Product name</label>
                        <input
                            id="seller-product-name"
                            maxLength={120}
                            name="name"
                            onChange={updateField}
                            required
                            value={form.name}
                        />

                        <label htmlFor="seller-product-description">Description</label>
                        <textarea
                            id="seller-product-description"
                            maxLength={2000}
                            name="description"
                            onChange={updateField}
                            rows={3}
                            value={form.description}
                        />

                        <div className="sales-form-row">
                            <div className="sales-form-field">
                                <label htmlFor="seller-product-category">Category</label>
                                <select
                                    id="seller-product-category"
                                    name="category"
                                    onChange={updateField}
                                    required
                                    value={form.category}
                                >
                                    <option value="" disabled>Select a category</option>
                                    {categoryOptions.map((category) => (
                                        <option key={category} value={category}>{category}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="sales-form-field">
                                <label htmlFor="seller-product-price">Price</label>
                                <input
                                    id="seller-product-price"
                                    min="0.01"
                                    name="price"
                                    onChange={updateField}
                                    required
                                    step="0.01"
                                    type="number"
                                    value={form.price}
                                />
                            </div>
                        </div>

                        <label htmlFor="seller-product-quantity">Quantity for sale</label>
                        <input
                            id="seller-product-quantity"
                            min="0"
                            name="quantityForSale"
                            onChange={updateField}
                            required
                            step="1"
                            type="number"
                            value={form.quantityForSale}
                        />

                        <label htmlFor="seller-product-image">
                            Product image <span>({editingProductHasImage ? "optional" : "required"}, max 5 MB)</span>
                        </label>
                        <input
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            id="seller-product-image"
                            name="imageFile"
                            onChange={updateField}
                            ref={imageInputRef}
                            required={!editingProductHasImage}
                            type="file"
                        />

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
                        <button
                            className="sales-secondary-button"
                            disabled={isLoading}
                            onClick={loadProducts}
                            type="button"
                        >
                            {isLoading ? "Refreshing…" : "Refresh"}
                        </button>
                    </div>

                    {isLoading ? (
                        <SkeletonList className="skeleton-inventory-list" count={4} label="Loading your inventory" />
                    ) : products.length === 0 ? (
                        <p className="sales-list-message">No products in your inventory yet.</p>
                    ) : (
                        <div className="sales-product-items">
                            {products.map((product) => {
                                const quantityForSale = product.quantityForSale ?? product.stock ?? 0;
                                const quantitySold = product.quantitySold ?? 0;
                                const remaining = product.stock ?? quantityForSale;

                                return (
                                    <article className="sales-product-item" key={product._id}>
                                        {product.imageUrl ? (
                                            <img
                                                alt=""
                                                className="sales-product-image"
                                                loading="lazy"
                                                src={product.imageUrl}
                                            />
                                        ) : (
                                            <div className="sales-product-image sales-product-placeholder" aria-hidden="true">
                                                YM
                                            </div>
                                        )}
                                        <div className="sales-product-copy">
                                            <div className="sales-product-summary">
                                                <div>
                                                    <h3>{product.name}</h3>
                                                    <p>{product.category || "Other"}</p>
                                                </div>
                                                <strong>{formatPrice(product.price)}</strong>
                                            </div>
                                            <dl className="sales-product-inventory">
                                                <div>
                                                    <dt>For sale</dt>
                                                    <dd>{quantityForSale}</dd>
                                                </div>
                                                <div>
                                                    <dt>Sold</dt>
                                                    <dd>{quantitySold}</dd>
                                                </div>
                                                <div>
                                                    <dt>Remaining</dt>
                                                    <dd>{remaining}</dd>
                                                </div>
                                            </dl>
                                            <div className="sales-product-actions">
                                                <button onClick={() => startEditing(product)} type="button">Edit</button>
                                                <button onClick={() => deleteProduct(product)} type="button">Remove</button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

export default SalesProducts;
