const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 60,
    },
    normalizedName: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
}, { timestamps: true });

categorySchema.pre("validate", function () {
    if (this.name) this.normalizedName = this.name.trim().toLocaleLowerCase("en");
});

module.exports = mongoose.model("Category", categorySchema);
