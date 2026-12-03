require("dotenv").config({ path: require("node:path").resolve(__dirname, "../../.env") });

if (process.env.NODE_ENV !== "production") {
    require("node:dns").setServers(["8.8.8.8", "1.1.1.1"]);
}

const mongoose = require("mongoose");
const connectMongoose = require("../db/connectdb.js");
const User = require("../models/user.model.js");
const CatalogProduct = require("../models/catalogProduct.model.js");

const demoSeller = {
    username: "YourMart Demo Seller",
    storename: "YourMart Demo Store",
    email: "demo.seller@yourmart.test",
    phonenumber: "9000000001",
    addresses: "Demo address, Mumbai",
    password: "DemoSeller@123",
    role: "sales_person",
};

const demoShopper = {
    username: "YourMart Demo Shopper",
    email: "demo.shopper@yourmart.test",
    phonenumber: "9000000002",
    addresses: "Demo address, Mumbai",
    password: "DemoShopper@123",
    role: "user",
};

const demoProducts = [
    {
        name: "Everyday Wireless Headphones",
        description: "Comfortable wireless headphones for music, calls, and daily commutes.",
        price: 2499,
        category: "Electronics",
        imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
        stock: 18,
    },
    {
        name: "Portable Bluetooth Speaker",
        description: "A compact speaker for playlists at home or on the go.",
        price: 1799,
        category: "Electronics",
        imageUrl: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80",
        stock: 12,
    },
    {
        name: "Classic Canvas Backpack",
        description: "A versatile everyday backpack with room for your daily essentials.",
        price: 1299,
        category: "Fashion",
        imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
        stock: 15,
    },
    {
        name: "Insulated Water Bottle",
        description: "Reusable stainless-steel bottle for keeping drinks close throughout the day.",
        price: 599,
        category: "Home",
        imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80",
        stock: 30,
    },
    {
        name: "Fresh Roast Coffee Beans",
        description: "Aromatic whole coffee beans for your morning brew.",
        price: 449,
        category: "Food & Grocery",
        imageUrl: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=900&q=80",
        stock: 25,
    },
    {
        name: "Artisan Pasta Bundle",
        description: "A pantry-friendly bundle of pasta for easy weeknight meals.",
        price: 329,
        category: "Food & Grocery",
        imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=80",
        stock: 20,
    },
    {
        name: "Minimal Ceramic Desk Lamp",
        description: "A clean, modern desk lamp for reading and focused work.",
        price: 1099,
        category: "Home",
        imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
        stock: 9,
    },
    {
        name: "The Little Book of Calm",
        description: "A thoughtful read for slower evenings and fresh inspiration.",
        price: 399,
        category: "Books",
        imageUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=80",
        stock: 14,
    },
    {
        name: "Compact Mechanical Keyboard",
        description: "A tactile, space-saving keyboard for a comfortable home office setup.",
        price: 3299,
        category: "Electronics",
        imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
        stock: 11,
    },
    {
        name: "Wireless Optical Mouse",
        description: "A lightweight wireless mouse for work, study, and everyday browsing.",
        price: 899,
        category: "Electronics",
        imageUrl: "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80",
        stock: 22,
    },
    {
        name: "Fast-Charge Power Bank",
        description: "A pocket-friendly portable charger to keep your devices powered on busy days.",
        price: 1499,
        category: "Electronics",
        imageUrl: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=900&q=80",
        stock: 16,
    },
    {
        name: "Everyday Smart Watch",
        description: "A simple smartwatch for activity reminders and everyday notifications.",
        price: 2899,
        category: "Electronics",
        imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
        stock: 8,
    },
    {
        name: "Leather-Feel Everyday Wallet",
        description: "A slim wallet with practical card slots and a clean, classic look.",
        price: 749,
        category: "Fashion",
        imageUrl: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
        stock: 19,
    },
    {
        name: "Lightweight Running Shoes",
        description: "Comfortable everyday trainers for walks, workouts, and weekend plans.",
        price: 2199,
        category: "Fashion",
        imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
        stock: 10,
    },
    {
        name: "Cotton Weekend T-Shirt",
        description: "A soft cotton crew-neck tee made for easy everyday outfits.",
        price: 499,
        category: "Fashion",
        imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
        stock: 24,
    },
    {
        name: "Polarized Everyday Sunglasses",
        description: "A versatile frame with tinted lenses for bright days outdoors.",
        price: 999,
        category: "Fashion",
        imageUrl: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80",
        stock: 13,
    },
    {
        name: "Speckled Ceramic Mug Set",
        description: "A pair of handmade-look ceramic mugs for coffee, tea, and slow mornings.",
        price: 699,
        category: "Home",
        imageUrl: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80",
        stock: 17,
    },
    {
        name: "Soft Knit Throw Blanket",
        description: "A cozy textured throw for the sofa, reading chair, or end of the bed.",
        price: 1599,
        category: "Home",
        imageUrl: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80",
        stock: 7,
    },
    {
        name: "Indoor Ceramic Planter",
        description: "A minimal planter that brings a little greenery to shelves and desks.",
        price: 549,
        category: "Home",
        imageUrl: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=900&q=80",
        stock: 21,
    },
    {
        name: "Acacia Wood Serving Board",
        description: "A sturdy wood board for meal prep, serving snacks, and hosting friends.",
        price: 899,
        category: "Home",
        imageUrl: "https://images.unsplash.com/photo-1603199506016-b9a594b593c0?auto=format&fit=crop&w=900&q=80",
        stock: 10,
    },
    {
        name: "Single-Origin Green Tea",
        description: "A fragrant loose-leaf green tea for a refreshing everyday cup.",
        price: 299,
        category: "Food & Grocery",
        imageUrl: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=80",
        stock: 28,
    },
    {
        name: "Dark Chocolate Tasting Box",
        description: "A selection of rich dark chocolate squares for an after-dinner treat.",
        price: 549,
        category: "Food & Grocery",
        imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80",
        stock: 16,
    },
    {
        name: "Crunchy Honey Granola",
        description: "Oat and seed granola for quick breakfasts, yogurt bowls, and snacks.",
        price: 379,
        category: "Food & Grocery",
        imageUrl: "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=900&q=80",
        stock: 23,
    },
    {
        name: "Wildflower Honey Jar",
        description: "A pantry staple with a mellow sweetness for toast, tea, and baking.",
        price: 425,
        category: "Food & Grocery",
        imageUrl: "https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=900&q=80",
        stock: 18,
    },
    {
        name: "Daily Hydration Face Serum",
        description: "A lightweight hydrating serum for a simple morning or evening routine.",
        price: 699,
        category: "Beauty",
        imageUrl: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=80",
        stock: 12,
    },
    {
        name: "Botanical Hand Cream",
        description: "A nourishing hand cream in a handy size for your desk or travel bag.",
        price: 249,
        category: "Beauty",
        imageUrl: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=900&q=80",
        stock: 26,
    },
    {
        name: "Natural Cork Yoga Mat",
        description: "A grippy exercise mat for stretching, yoga, and home workouts.",
        price: 1899,
        category: "Sports",
        imageUrl: "https://images.unsplash.com/photo-1599447421416-3414500d18a5?auto=format&fit=crop&w=900&q=80",
        stock: 9,
    },
    {
        name: "Resistance Band Set",
        description: "A compact set of resistance bands for strength and mobility sessions.",
        price: 499,
        category: "Sports",
        imageUrl: "https://images.unsplash.com/photo-1598289431512-b97b0917affc?auto=format&fit=crop&w=900&q=80",
        stock: 20,
    },
    {
        name: "Wooden Building Blocks",
        description: "A colorful set of wooden blocks for open-ended play and building.",
        price: 799,
        category: "Toys",
        imageUrl: "https://images.unsplash.com/photo-1599623560574-39d485900c95?auto=format&fit=crop&w=900&q=80",
        stock: 14,
    },
    {
        name: "Quick Weeknight Recipe Book",
        description: "A collection of approachable recipes for simple, satisfying dinners.",
        price: 599,
        category: "Books",
        imageUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=900&q=80",
        stock: 11,
    },
    {
        name: "Linen Cover Daily Journal",
        description: "A clean, undated notebook for lists, ideas, and everyday reflections.",
        price: 349,
        category: "Books",
        imageUrl: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=900&q=80",
        stock: 18,
    },
];

async function saveDemoUser(details) {
    let user = await User.findOne({ email: details.email });
    if (!user) user = new User({ email: details.email });

    Object.assign(user, details);
    user.refreshToken = undefined;
    await user.save();
    return user;
}

async function seedDemo() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Demo seeding is disabled in production.");
    }

    await connectMongoose();

    try {
        const seller = await saveDemoUser(demoSeller);
        await saveDemoUser(demoShopper);

        let addedProducts = 0;
        for (const product of demoProducts) {
            const existing = await CatalogProduct.findOne({ seller: seller._id, name: product.name });
            if (existing) {
                if (existing.imageUrl !== product.imageUrl) {
                    existing.imageUrl = product.imageUrl;
                    await existing.save();
                }
                continue;
            }

            await CatalogProduct.create({
                ...product,
                quantityForSale: product.stock,
                quantitySold: 0,
                seller: seller._id,
            });
            addedProducts += 1;
        }

        console.log(`Demo accounts are ready. Added ${addedProducts} new demo products.`);
        console.log(`Demo seller: ${demoSeller.email} / ${demoSeller.password}`);
        console.log(`Demo shopper: ${demoShopper.email} / ${demoShopper.password}`);
    } finally {
        await mongoose.disconnect();
    }
}

seedDemo().catch((error) => {
    console.error("Demo seed failed:", error.message);
    process.exitCode = 1;
});
