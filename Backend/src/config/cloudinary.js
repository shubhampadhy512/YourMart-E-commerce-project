// utils/cloudinary.js
const { v2: cloudinary } = require("cloudinary");

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// source = a remote https URL (Open Food Facts) OR a base64 data URL
async function uploadImage(source) {
    try {
        const result = await cloudinary.uploader.upload(source, {
            folder: "products",
            resource_type: "image",
            transformation: [
                { width: 400, height: 400, crop: "limit", quality: "auto", fetch_format: "auto" },
            ],
        });
        return { url: result.secure_url, publicId: result.public_id };
    } catch (err) {
        console.error("Cloudinary upload failed:", err.http_code, err.error?.message || err.message);
        return null;   // don't crash, the product can still be saved without an image
    }
}

function uploadImageBuffer(buffer) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "products",
                resource_type: "image",
                transformation: [
                    { width: 800, height: 800, crop: "limit", quality: "auto", fetch_format: "auto" },
                ],
            },
            (error, result) => {
                if (error || !result?.secure_url) {
                    const uploadError = new Error("Image upload failed.");
                    uploadError.statusCode = 502;
                    reject(uploadError);
                    return;
                }

                resolve({ url: result.secure_url, publicId: result.public_id });
            }
        );

        stream.end(buffer);
    });
}

async function deleteImage(publicId) {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (err) {
        console.error("Cloudinary delete failed:", err.message);
    }
}

// only accept real image sources
const isValidImageSource = (s) =>
    typeof s === "string" && (s.startsWith("https://") || s.startsWith("data:image/"));

const isCloudinaryUrl = (s) => typeof s === "string" && s.includes("res.cloudinary.com");

module.exports = {
    uploadImage,
    uploadImageBuffer,
    deleteImage,
    isValidImageSource,
    isCloudinaryUrl,
};