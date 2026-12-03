import { createSlice, nanoid } from "@reduxjs/toolkit";

const initialState = {
    cartitem: [],
    totalprice: 0
}
export const cartItem = createSlice({
    name: "cartitem",
    initialState,
    reducers: {
        addTocart: (state, action) => {
            const productId = action.payload._id ?? action.payload.id;
            const existingItem = productId
                ? state.cartitem.find((item) => String(item._id ?? item.id) === String(productId))
                : undefined;

            if (existingItem) {
                const addedQuantity = Number(action.payload.quantity);
                const nextQuantity = Number(existingItem.quantity) + addedQuantity;
                const stock = Number(existingItem.stock);
                if (!Number.isInteger(addedQuantity) || addedQuantity < 1
                    || (Number.isFinite(stock) && nextQuantity > stock)) {
                    return;
                }

                existingItem.quantity = nextQuantity;
                existingItem.itemPrice = (Number(existingItem.price) * nextQuantity).toFixed(2);
            } else {
                state.cartitem.push({
                    newid: nanoid(),
                    ...action.payload,
                });
            }

            state.totalprice = Math.round(
                state.cartitem.reduce((total, item) => total + Number(item.itemPrice), 0) * 100
            ) / 100;
        },
        removeCart: (state, action) => {
            const itemExists = state.cartitem.some(item => item.newid === action.payload.id);
            state.cartitem = state.cartitem.filter(item => (
                item.newid !== action.payload.id
            ));
            if (itemExists) {
                state.totalprice = Math.round(
                    state.cartitem.reduce((total, item) => total + Number(item.itemPrice), 0) * 100
                ) / 100;
            }
        },
        updateCartQuantity: (state, action) => {
            const item = state.cartitem.find((cartItem) => cartItem.newid === action.payload.id);
            const quantity = Number(action.payload.quantity);
            if (!item || !Number.isInteger(quantity) || quantity < 1 || quantity > Number(item.stock)) {
                return;
            }

            item.quantity = quantity;
            item.itemPrice = (Number(item.price) * quantity).toFixed(2);
            state.totalprice = Math.round(
                state.cartitem.reduce((total, cartItem) => total + Number(cartItem.itemPrice), 0) * 100
            ) / 100;
        },
        clearCart: (state) => {
            state.cartitem = [];
            state.totalprice = 0;
        }
    }
})

export const { addTocart, removeCart, updateCartQuantity, clearCart } = cartItem.actions;
export default cartItem.reducer;