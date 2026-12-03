import { useSelector, useDispatch } from 'react-redux';
import { removeCart, updateCartQuantity } from '../features/yourCart';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import './Addcart.css';

function Addcart() {
    const dispatch = useDispatch();
    const showToast = useToast();
    const cartItems = useSelector(state => state.cart.cartitem);
    const navigate = useNavigate();
    const itemCount = cartItems.reduce((count, item) => count + Number(item.quantity), 0);
    const subtotal = cartItems.reduce((sum, item) => sum + Number(item.itemPrice), 0);
    const shipping = 0;
    const total = subtotal + shipping;
    const formatPrice = (price) => new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
    }).format(price);

    const handlecart = (item) => {
        dispatch(removeCart({ id: item.newid }));
        showToast(`${item.title} removed from your cart.`);
    };

    const changeQuantity = (item, quantity) => {
        dispatch(updateCartQuantity({ id: item.newid, quantity }));
        showToast(`${item.title} quantity updated to ${quantity}.`);
    };

    return (
        <div className="cart-page">
            <div className="cart-container">
                {/* Left Section: Item List */}
                <div className="cart-items-section">
                    <h2 className="section-title">
                        Shopping Cart ({itemCount} {itemCount === 1 ? "item" : "items"})
                    </h2>

                    {cartItems.length === 0 ? (
                        <div className="empty-cart">Your cart is currently empty.</div>
                    ) : (
                        cartItems.map((item) => (
                            <div key={item.newid} className="cart-card">
                                <div className="card-image-wrapper">
                                    <img src={item.images[0]} alt={item.title} className="card-img" />
                                </div>

                                <div className="card-content">
                                    <div className="card-header">
                                        <div>
                                            <h3 className="card-title">{item.title}</h3>
                                            <p className="card-brand">Premium Collection</p>
                                        </div>
                                        <p className="card-price">{formatPrice(Number(item.itemPrice))}</p>
                                    </div>

                                    <div className="card-details">
                                        <div className="cart-quantity-control" aria-label={`Quantity for ${item.title}`}>
                                            <button
                                                aria-label={`Decrease ${item.title} quantity`}
                                                disabled={item.quantity <= 1}
                                                onClick={() => changeQuantity(item, item.quantity - 1)}
                                                type="button"
                                            >
                                                −
                                            </button>
                                            <span>Qty: <strong>{item.quantity}</strong></span>
                                            <button
                                                aria-label={`Increase ${item.title} quantity`}
                                                disabled={item.quantity >= Number(item.stock)}
                                                onClick={() => changeQuantity(item, item.quantity + 1)}
                                                type="button"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>

                                    <div className="card-actions">
                                        <button
                                            className="btn-remove"
                                            onClick={() => handlecart(item)}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Right Section: Order Summary */}
                <div className="cart-summary-section">
                    <div className="summary-box">
                        <h3 className="summary-title">Order Summary</h3>
                        <div className="summary-row">
                            <span>Subtotal</span>
                            <span>{formatPrice(subtotal)}</span>
                        </div>
                        <div className="summary-row">
                            <span>Shipping</span>
                            <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                        </div>
                        <div className="summary-row total-row">
                            <span>Total</span>
                            <span>{formatPrice(total)}</span>
                        </div>
                        <button
                            className="btn-checkout"
                            disabled={cartItems.length === 0}
                            onClick={() => navigate("/checkout")}
                            type="button"
                        >
                            Proceed to Checkout
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Addcart;