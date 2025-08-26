const ImageKit = require('imagekit');
const fs = require("fs");
const path = require('path');
const AWS = require('aws-sdk');
const { log } = require('winston');
const axios = require('axios');
const sharp = require('sharp');

// Initialize the ImageKit instance with your ImageKit.io credentials
const imagekit = new ImageKit({
    publicKey: 'public_vVqwzKoJ/hQzDLdeOfYeSHfVf2s=',
    privateKey: 'private_D0mgr42FbYcNOuAdpyWqN8nsbJA=',
    urlEndpoint: 'https://ik.imagekit.io/g1si4i6ok',
});

module.exports = {
    uploadImage: async function (file, folder, height, width) {
        try {
            const base64String = file.toString('base64');
            const imageName = path.basename(file);

            const uploadResponse = imagekit.upload({
                file: base64String,
                fileName: imageName,
                folder: `/${folder}`,
                options: {
                    height,
                    width
                },
            });
            return uploadResponse;
        } catch (error) {
            console.error('Image upload failed:', error);
            throw error;
        }
    },

    uploadAdminImage: async function (file, folder, height, width) {
        try {
            const fileContent = fs.readFileSync(file.path);
            const base64String = fileContent.toString('base64');

            const uploadResponse = imagekit.upload({
                file: base64String,
                fileName: file.originalFilename,
                folder: `/${folder}`,
                options: {
                    height,
                    width,
                },
            });

            return uploadResponse;
        } catch (error) {
            console.error('Image upload failed:', error);
            throw error;
        }
    },

    awsImageUpload: async function (file, imageName) {
        AWS.config.update({
            accessKeyId: process.env.AWS_KeyId,
            secretAccessKey: process.env.AWS_secret,
            region: process.env.AWS_region
        });
        const s3 = new AWS.S3();
        const bucketName = 'woweats';
        const key = imageName;
        const filePath = file.path;

        try {
            const metadata = await sharp(filePath).metadata();
            const originalWidth = metadata.width;
            const originalHeight = metadata.height;

            // Calculate half dimensions
            const newWidth = Math.round(originalWidth / 2);
            const newHeight = Math.round(originalHeight / 2);
            // Compress the image using sharp
            const compressedImageBuffer = await sharp(filePath)
                .resize({ width: newWidth, height: newHeight }) // Adjust the width as needed for your application
                .toBuffer();

            // Upload the compressed image to S3
            const params = {
                Bucket: bucketName,
                Key: key,
                Body: compressedImageBuffer
            };

            const data = await s3.upload(params).promise();
            console.log('Image uploaded successfully:', data.Location);
            return true;
        } catch (err) {
            console.error('Error uploading image:', err);
            throw err; // Re-throw the error for handling elsewhere if needed
        }
    },

    getUrl: async function (imageName) {
        AWS.config.update({
            accessKeyId: process.env.AWS_KeyId,
            secretAccessKey: process.env.AWS_secret,
            region: process.env.AWS_region
        });
        const s3 = new AWS.S3();
        const params = {
            Bucket: 'woweats',
            Key: imageName,
            Expires: 3600 // Expiration time in seconds (e.g., 1 hour)
        };
        console.log(params);
        const signedUrl = s3.getSignedUrl('getObject', params);
        console.log('Pre-signed URL:', signedUrl);
        return signedUrl;
    }
}
