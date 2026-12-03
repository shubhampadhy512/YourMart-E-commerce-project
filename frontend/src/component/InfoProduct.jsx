import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import { addTocart } from "../features/yourCart";
import { useToast } from "../context/ToastContext";
import "./InfoProduct.css";

function InfoProduct() {
    const dispatch = useDispatch();
    const showToast = useToast();
    const product = useSelector((state) => state.info.selectedItem);
    const cartItems = useSelector((state) => state.cart.cartitem);
    const [quantitySelection, setQuantitySelection] = useState({ productId: null, value: 1 });
    const [imageSelection, setImageSelection] = useState(null);
    const [cartFeedback, setCartFeedback] = useState(null);
    const productId = product?._id ?? product?.id;
    const stockValue = Number(product?.stock ?? 0);
    const availableStock = Number.isFinite(stockValue) ? Math.max(0, stockValue) : 0;
    const productImages = product?.images?.length
        ? product.images
        : product?.thumbnail
            ? [product.thumbnail]
            : [];
    const firstImage = productImages[0] || "";
    const quantity = quantitySelection.productId === productId
        ? Math.min(quantitySelection.value, availableStock)
        : availableStock > 0 ? 1 : 0;
    const mainImage = imageSelection?.productId === productId
        && productImages.includes(imageSelection.value)
        ? imageSelection.value
        : firstImage;
    const quantityOptions = Array.from(
        { length: Math.min(availableStock, 10) },
        (_, index) => index + 1
    );

    if (!product) {
        return (
            <main className="product-not-found" aria-labelledby="product-not-found-title">
                <div>
                    <span className="brand-link">YOURMART / PRODUCT</span>
                    <h1 id="product-not-found-title">Product not found</h1>
                    <p>We couldn't find this product. It may have been removed or the link may be incomplete.</p>
                    <Link className="product-not-found-link" to="/">Back to shop</Link>
                </div>
            </main>
        );
    }

    const totalPrice = (Number(product.price) * quantity).toFixed(2);
    const handleAddToCart = () => {
        if (quantity < 1 || quantity > availableStock) return;

        const existingItem = cartItems.find(
            (item) => String(item._id ?? item.id) === String(productId)
        );
        const nextQuantity = Number(existingItem?.quantity || 0) + quantity;
        if (nextQuantity > availableStock) {
            setCartFeedback({
                type: "error",
                message: `Only ${availableStock} available. Your cart already has ${existingItem.quantity}.`,
            });
            return;
        }

        dispatch(addTocart({ ...product, quantity, itemPrice: totalPrice }));
        const message = existingItem
            ? `Added ${quantity} more. Cart quantity: ${nextQuantity}.`
            : `${product.title} added to your cart.`;
        setCartFeedback({
            type: "success",
            message,
        });
        showToast(message);
    };

    return (
        <main className="amazon-container">
            <div className="main-layout">
                <section className="image-section" aria-label="Product images">
                    {productImages.length > 1 && (
                        <div className="thumbnails">
                            {productImages.map((image, index) => (
                                <button
                                    aria-label={`View product image ${index + 1}`}
                                    className={mainImage === image ? "thumb-active" : ""}
                                    key={image}
                                    onClick={() => setImageSelection({ productId, value: image })}
                                    type="button"
                                >
                                    <img alt="" src={image} />
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="main-img-container">
                        {mainImage ? (
                            <img alt={product.title} src={mainImage} />
                        ) : (
                            <div className="product-detail-placeholder" aria-hidden="true">YourMart</div>
                        )}
                    </div>
                </section>

                <section className="info-section">
                    <span className="brand-link">{product.category || "Product"}</span>
                    <h1 className="product-title">{product.title}</h1>
                    <p className="product-seller">Sold by {product.brand || "YourMart seller"}</p>
                    <hr />
                    <div className="price-area">
                        <div className="price-row-main">
                            <span className="currency">₹</span>
                            <span className="price-val">{Number(product.price).toLocaleString("en-IN")}</span>
                        </div>
                    </div>
                    <div className="description">
                        <h2>About this item</h2>
                        <p>{product.description || "No description has been provided for this product."}</p>
                    </div>
                </section>

                <aside className="buy-box" aria-label="Purchase options">
                    <div className="total-price-display">
                        <span className="currency-small">₹</span>
                        <span className="total-amount">{Number(totalPrice).toLocaleString("en-IN")}</span>
                    </div>
                    <p className={`stock-status${availableStock === 0 ? " is-out-of-stock" : ""}`}>
                        {availableStock > 0
                            ? `${availableStock} remaining`
                            : "Out of stock"}
                    </p>
                    <div className="qty-row">
                        <label htmlFor="product-quantity">Quantity:</label>
                        <select
                            disabled={availableStock === 0}
                            id="product-quantity"
                            onChange={(event) => setQuantitySelection({
                                productId,
                                value: Number(event.target.value),
                            })}
                            value={quantity}
                        >
                            {availableStock === 0
                                ? <option value={0}>0 available</option>
                                : quantityOptions.map((option) => (
                                    <option key={option} value={option}>{option}</option>
                                ))}
                        </select>
                    </div>
                    <button
                        className="add-cart-btn"
                        disabled={availableStock === 0}
                        onClick={handleAddToCart}
                        type="button"
                    >
                        {availableStock === 0 ? "Unavailable" : "Add to Cart"}
                    </button>
                    {cartFeedback && (
                        <p
                            className={`cart-add-feedback is-${cartFeedback.type}`}
                            role={cartFeedback.type === "error" ? "alert" : "status"}
                        >
                            {cartFeedback.message}
                        </p>
                    )}
                    <div className="footer-info">
                        <p>Sold by <b>{product.brand || "YourMart seller"}</b></p>
                        <p>Category <b>{product.category || "Other"}</b></p>
                    </div>
                </aside>
            </div>

            <section className="review-section">
                <hr />
                <h2>Customer reviews</h2>
                <p className="no-reviews">Reviews are not available for this product yet.</p>
            </section>
        </main>
    );
}

export default InfoProduct;
