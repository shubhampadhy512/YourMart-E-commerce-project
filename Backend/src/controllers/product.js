const Product = require("../models/productSchema")
const asyncHandler = require("../utils/asyncHandler")
const {
    uploadImage, deleteImage, isValidImageSource, isCloudinaryUrl,
} = require("../config/cloudinary")

const UNITS = ["kg", "litre", "packet", "bag", "piece", "box"]

const getProductList = asyncHandler(async (req, res) => {
    const listofproduct = await Product.find({ storemanId: req.user._id })

    return res.status(200).json({
        message: "List of product",
        info: listofproduct,   // an empty array is fine, find() never returns null
    })
})

const AddProduct = asyncHandler(async (req, res) => {
    const { productname, category, unit, price, image } = req.body
    const barcode = String(req.body.barcode ?? "").trim()   // always a string
    const user_id = req.user._id

    const name = String(productname ?? "").trim()
    const priceNum = Number(price)

    if (!name || !(priceNum > 0)) {
        return res.status(400).json({ message: "Name and a valid price are required" })
    }
    if (!UNITS.includes(unit)) {
        return res.status(400).json({ message: "Invalid unit" })
    }

    const checkProduct = await Product.findOne({
        storemanId: user_id,
        ...(barcode ? { barcode } : { productname: name, price: priceNum }),
    })

    if (checkProduct) {
        return res.status(409).json({ message: "Product already exists" })
    }

    let imageUrl = ""
    let imagePublicId = ""
    if (isValidImageSource(image)) {
        const uploaded = await uploadImage(image)
        if (uploaded) {
            imageUrl = uploaded.url
            imagePublicId = uploaded.publicId
        }
    }

    try {
        await Product.create({
            storemanId: user_id,
            productname: name,
            category: category || "Other",
            unit,
            price: priceNum,
            barcode,
            image: imageUrl,
            imagePublicId,
        })
    } catch (err) {
        // two requests at once hit the unique barcode index
        if (err.code === 11000) {
            await deleteImage(imagePublicId)   // don't leave an orphan image
            return res.status(409).json({ message: "Product already exists" })
        }
        throw err
    }

    return res.status(200).json({ message: `Added ${name} to your list` })
})

const UpdateProduct = asyncHandler(async (req, res) => {
    const { id } = req.params
    const { productname, category, unit, price, image } = req.body

    const product = await Product.findOne({ _id: id, storemanId: req.user._id })
    if (!product) {
        return res.status(404).json({ message: "Product not found" })
    }

    // Use the old value for anything the client didn't send
    const update = {
        productname: productname !== undefined ? String(productname).trim() : product.productname,
        category: category || product.category,
        unit: unit || product.unit,
        price: price !== undefined ? Number(price) : product.price,
    }

    if (!update.productname || !(update.price > 0)) {
        return res.status(400).json({ message: "Name and a valid price are required" })
    }
    if (!UNITS.includes(update.unit)) {
        return res.status(400).json({ message: "Invalid unit" })
    }

    if (isValidImageSource(image) && !isCloudinaryUrl(image)) {
        const uploaded = await uploadImage(image)
        if (uploaded) {
            await deleteImage(product.imagePublicId)
            update.image = uploaded.url
            update.imagePublicId = uploaded.publicId
        }
    }

    const unchanged =
        product.productname === update.productname &&
        product.category === update.category &&
        product.unit === update.unit &&
        Number(product.price) === update.price &&
        !update.image

    if (unchanged) {
        return res.status(400).json({ message: "Nothing you have changed" })
    }

    await Product.findByIdAndUpdate(id, update)

    return res.status(200).json({ message: "Product updated successfully" })
})

const RemoveProduct = asyncHandler(async (req, res) => {
    const { id } = req.params

    const product = await Product.findOne({ _id: id, storemanId: req.user._id })
    if (!product) {
        return res.status(404).json({ message: "Product not found" })
    }

    await deleteImage(product.imagePublicId)   // remove the image from Cloudinary too
    await Product.findByIdAndDelete(id)

    return res.status(200).json({ message: "Product deleted successfully" })
})

module.exports = { getProductList, AddProduct, RemoveProduct, UpdateProduct }