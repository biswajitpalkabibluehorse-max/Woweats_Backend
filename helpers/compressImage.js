var models = require('../models');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const sharp = require('sharp');

const compressAndSaveImage = async (imageUrl) => {
    try {
        if (!imageUrl) {
            throw new Error('Image URL is required');
        }

        // Extract file name
        const originalFileName = path.basename(imageUrl);
        const outputFolder = path.join(__dirname, '../public/admin/compress');
        const outputFilePath = path.join(outputFolder, originalFileName);

        if (!fs.existsSync(outputFolder)) {
            console.log('Creating output folder...');
            fs.mkdirSync(outputFolder, { recursive: true });
        }

        const response = await axios({
            url: imageUrl,
            method: 'GET',
            responseType: 'arraybuffer',
        });

        const imageBuffer = Buffer.from(response.data);
        // Compress and save the image
        await sharp(imageBuffer)
            .resize(400)
            .jpeg({ quality: 50 })
            .toFile(outputFilePath);

        return originalFileName;
    } catch (error) {
        console.error('Error compressing image:', error.message);
        throw new Error('Image compression failed');
    }
};

module.exports = { compressAndSaveImage };
